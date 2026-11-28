// Low Tide Holdings on Cloudflare. This Worker serves the game's files (prototype/, bundled into site.js by
// scripts/site.mjs) and one more route, POST /api/sample: lines for Claude to voice, with the API key kept here. Cloudflare Access (Google
// sign-in) stands in front of everything; this route also checks Access's signed token, so the key can't be spent
// if Access is ever switched off. Setup: docs/deploy.md.
import Anthropic from "@anthropic-ai/sdk";
import { verifyAccess } from "./access.js";
import site from "./site.js";

const MAX_TURNS = 24, MAX_CHARS = 16000;
const FALLBACKS = /^claude-(fable-5-[12]|opus-5|opus-5-5|sonnet-5-5)$/; // models that take server-side refusal fallbacks
const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Only plain-text user/assistant turns, starting and ending with the player (the model takes no prefill).
function clean(list) {
  if (!Array.isArray(list) || !list.length || list.length > MAX_TURNS) return null;
  let chars = 0;
  for (const m of list) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) return null;
    chars += m.content.length;
  }
  if (chars > MAX_CHARS || list[0].role !== "user" || list[list.length - 1].role !== "user") return null;
  return list.map((m) => ({ role: m.role, content: m.content }));
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path !== "/api/sample") {
      const file = site[path === "/index.html" ? "/" : path];
      if (!file || (request.method !== "GET" && request.method !== "HEAD")) return new Response("Not found", { status: 404 });
      return new Response(request.method === "HEAD" ? null : file.body, { headers: { "content-type": file.type, "cache-control": "no-cache" } });
    }
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
    if (!env.ANTHROPIC_API_KEY || !env.TEAM_DOMAIN || !env.POLICY_AUD) return json({ error: "Claude isn't set up here." }, 503);
    if (!(await verifyAccess(request.headers.get("cf-access-jwt-assertion"), env))) return json({ error: "Not signed in." }, 401);
    if (!(request.headers.get("content-type") || "").startsWith("application/json")) return json({ error: "Send JSON." }, 415);
    const messages = clean((await request.json().catch(() => null))?.messages);
    if (!messages) return json({ error: "Bad request." }, 400);

    const model = env.MODEL || "claude-opus-5-5";
    const params = { model, max_tokens: 2048, output_config: { effort: "low" }, messages };
    if (FALLBACKS.test(model)) Object.assign(params, { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
    try {
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 20_000, maxRetries: 1 });
      const r = await client.beta.messages.create(params);
      const text = r.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
      if (r.stop_reason !== "end_turn" || !text) return json({ error: `No reply (${r.stop_reason}).` }, 502);
      return json({ text });
    } catch (e) {
      console.error("claude:", e?.constructor?.name, e?.status ?? "");
      return json({ error: "Claude didn't answer." }, e instanceof Anthropic.RateLimitError ? 429 : 502);
    }
  },
};
