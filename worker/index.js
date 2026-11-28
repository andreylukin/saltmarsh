// Low Tide Holdings on Cloudflare. This Worker serves the game's files (prototype/, bundled into site.js by
// scripts/site.mjs) and one more route, POST /api/sample: lines for Claude to voice, with the API key kept here. Cloudflare Access (Google
// sign-in) stands in front of everything; this route also checks Access's signed token, so the key can't be spent
// if Access is ever switched off. Setup: docs/deploy.md.
import { verifyAccess } from "./access.js";
import site from "./site.js";

const MAX_TURNS = 24, MAX_CHARS = 16000;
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
    if (!env.OPENROUTER_API_KEY || !env.TEAM_DOMAIN || !env.POLICY_AUD) return json({ error: "Claude isn't set up here." }, 503);
    if (!(await verifyAccess(request.headers.get("cf-access-jwt-assertion"), env))) return json({ error: "Not signed in." }, 401);
    if (!(request.headers.get("content-type") || "").startsWith("application/json")) return json({ error: "Send JSON." }, 415);
    const messages = clean((await request.json().catch(() => null))?.messages);
    if (!messages) return json({ error: "Bad request." }, 400);

    const model = env.MODEL || "anthropic/claude-opus-5.5";
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "content-type": "application/json", "x-title": "Low Tide Holdings" },
        body: JSON.stringify({ model, max_tokens: 2048, messages }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) { console.error("openrouter:", res.status); return json({ error: "Claude didn't answer." }, res.status === 429 ? 429 : 502); }
      const choice = (await res.json()).choices?.[0];
      const text = (choice?.message?.content || "").trim();
      if (choice?.finish_reason !== "stop" || !text) return json({ error: `No reply (${choice?.finish_reason}).` }, 502);
      return json({ text });
    } catch (e) {
      console.error("openrouter:", e?.name);
      return json({ error: "Claude didn't answer." }, 502);
    }
  },
};
