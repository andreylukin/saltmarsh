// The Cloudflare Worker, offline: Access tokens signed by a test key, Claude faked at the fetch layer.
// Then the game in a browser against a local server that runs the Worker, to check the page's Claude calls reach it.
// Usage: node tests/worker.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import worker from "../worker/index.js";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../prototype");
const TEAM = "https://test-team.cloudflareaccess.com", AUD = "test-aud";
const env = { ANTHROPIC_API_KEY: "test-key", TEAM_DOMAIN: TEAM, POLICY_AUD: AUD, MODEL: "claude-opus-5-5" };
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failed++; };

// A signing key standing in for the team's, served at the team's certs URL.
const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const other = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1", alg: "RS256" };
const b64 = (x) => Buffer.from(typeof x === "string" ? x : new Uint8Array(x)).toString("base64url");
async function token(claims = {}, key = pair.privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64(JSON.stringify({ alg: "RS256", kid: "k1" }))}.${b64(JSON.stringify({ iss: TEAM, aud: [AUD], email: "player@example.com", nbf: now - 5, exp: now + 600, ...claims }))}`;
  return `${body}.${b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(body)))}`;
}

// Fake network: the certs URL and Claude's Messages API. `reply` decides what Claude says.
const sent = [];
let reply = () => ({ status: 200, body: { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", content: [{ type: "text", text: "Fake line." }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } });
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const req = new Request(input, init), url = new URL(req.url);
  if (url.href === `${TEAM}/cdn-cgi/access/certs`) return Response.json({ keys: [jwk] });
  if (url.hostname === "api.anthropic.com" && url.pathname === "/v1/messages") {
    const body = await req.json(); sent.push({ body, headers: Object.fromEntries(req.headers) });
    const r = reply(body); return Response.json(r.body, { status: r.status, headers: { "request-id": "req_test" } });
  }
  throw new Error(`unexpected fetch ${url.href}`);
};

const call = async (opts = {}) => {
  const headers = { "content-type": "application/json", ...(opts.token !== undefined ? (opts.token ? { "cf-access-jwt-assertion": opts.token } : {}) : { "cf-access-jwt-assertion": await token() }), ...opts.headers };
  const req = new Request(`https://saltmarsh.app${opts.path || "/api/sample"}`, { method: opts.method || "POST", headers, body: opts.method === "GET" ? undefined : JSON.stringify(opts.body || { messages: [{ role: "user", content: "Hello" }] }) });
  const res = await worker.fetch(req, opts.env || env);
  return { status: res.status, body: await res.json().catch(() => null) };
};

// The route.
let r = await call();
check(r.status === 200 && r.body.text === "Fake line.", "a signed-in request gets Claude's line");
const s = sent.at(-1);
check(s.body.model === "claude-opus-5-5" && s.body.output_config?.effort === "low" && s.body.fallbacks === "default", "Opus 5.5, low effort, refusal fallbacks on");
check(String(s.headers["anthropic-beta"]).includes("server-side-fallback-2026-07-01"), "fallback beta header sent");
check(!("temperature" in s.body) && s.body.messages.length === 1, "no sampling params; messages passed through");
r = await call({ env: { ...env, MODEL: "claude-haiku-5-5" } });
check(r.status === 200 && sent.at(-1).body.model === "claude-haiku-5-5" && !("fallbacks" in sent.at(-1).body), "MODEL var switches model; no fallbacks where unsupported");
check((await call({ token: null })).status === 401, "no Access token: 401");
check((await call({ token: await token({}, other.privateKey) })).status === 401, "token signed by another key: 401");
check((await call({ token: await token({ aud: ["someone-else"] }) })).status === 401, "token for another app: 401");
check((await call({ token: await token({ exp: Math.floor(Date.now() / 1000) - 1 }) })).status === 401, "expired token: 401");
check((await call({ token: await token({ iss: "https://evil.cloudflareaccess.com" }) })).status === 401, "token from another team: 401");
check((await call({ env: { ...env, ANTHROPIC_API_KEY: "" } })).status === 503, "no API key set: 503");
check((await call({ headers: { "content-type": "text/plain" } })).status === 415, "non-JSON body: 415");
check((await call({ body: { messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] } })).status === 400, "ending on an assistant turn (prefill): 400");
check((await call({ body: { messages: [{ role: "user", content: "x".repeat(16001) }] } })).status === 400, "too long: 400");
check((await call({ body: { messages: [{ role: "system", content: "x" }] } })).status === 400, "other roles: 400");
check((await call({ method: "GET" })).status === 405, "GET: 405");
check((await call({ path: "/elsewhere" })).status === 404, "other paths: 404");
reply = () => ({ status: 200, body: { id: "m", type: "message", role: "assistant", model: "x", content: [], stop_reason: "refusal", usage: { input_tokens: 1, output_tokens: 0 } } });
check((await call()).status === 502, "refusal: 502, the game uses its own line");
reply = () => ({ status: 400, body: { type: "error", error: { type: "invalid_request_error", message: "bad" } } });
check((await call()).status === 502, "API error: 502");

// The game in a browser, served the way Cloudflare would: files from prototype/, /api/sample through the Worker,
// with the Access token added as Access would.
reply = (body) => {
  const prompt = JSON.stringify(body.messages);
  const text = prompt.includes("Saltmarsh Gazette") ? '{"headline": "FAKE TIDE SHOCK", "body": "Fake story. Fake gossip."}' : "Fake Marge says hello.";
  return { status: 200, body: { id: "m", type: "message", role: "assistant", model: "x", content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } };
};
const server = http.createServer(async (q, res) => {
  const url = new URL(q.url, "http://local");
  if (url.pathname === "/api/sample") {
    const chunks = []; for await (const c of q) chunks.push(c);
    const out = await worker.fetch(new Request(`https://saltmarsh.app${url.pathname}`, { method: q.method, headers: { ...q.headers, "cf-access-jwt-assertion": await token() }, body: Buffer.concat(chunks) }), env);
    res.writeHead(out.status, { "content-type": "application/json" }); return res.end(await out.text());
  }
  const file = path.join(root, url.pathname === "/" ? "index.html" : url.pathname);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": file.endsWith(".js") ? "text/javascript" : "text/html" }); res.end(fs.readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch(), pg = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = []; pg.on("pageerror", (e) => errors.push(e.message));
await pg.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: "text/css", body: "" }));
try {
  await pg.goto(`http://127.0.0.1:${server.address().port}/`);
  await pg.click('button:has-text("Register the company")');
  await pg.waitForSelector(".gazette", { timeout: 10000 });
  check((await pg.textContent(".gazette")).includes("FAKE TIDE SHOCK"), "browser: the Gazette is written through the Worker");
  await pg.click('button:has-text("Out into the square")');
  const box = await pg.locator("#town").boundingBox();
  await pg.mouse.click(box.x + (122 / 480) * box.width, box.y + (114 / 320) * box.height);
  await pg.waitForSelector("#modal .chip", { timeout: 10000 });
  await pg.click("#modal .chip");
  await pg.waitForFunction(() => [...document.querySelectorAll("#modal .say")].some((s) => s.textContent.includes("Fake Marge")), null, { timeout: 10000 });
  check(true, "browser: Marge talks through the Worker");
  check(!errors.length, `browser: no page errors ${errors.join("; ")}`);
} catch (e) { check(false, `browser: ${e.message.split("\n")[0]}`); }
await browser.close(); server.close(); globalThis.fetch = realFetch;
console.log(failed ? `worker: ${failed} FAILED` : "worker: ok");
process.exit(failed ? 1 : 0);
