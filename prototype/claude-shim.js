// Outside claude.ai, Claude's lines come from this game's own server (worker/index.js, POST /api/sample).
// Inside claude.ai the artifact runtime provides window.claude and this does nothing; opened from disk, neither.
(function () {
  if (window.claude || !/^https?:$/.test(location.protocol)) return;
  async function ask(input) {
    const messages = typeof input === "string" ? [{ role: "user", content: input }] : input;
    const r = await fetch("/api/sample", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages }) });
    const body = await r.json().catch(() => ({}));
    if (!r.ok || typeof body.text !== "string") throw new Error(body.error || "Claude didn't answer.");
    return body.text;
  }
  const sample = async (input, opts) => {
    const text = await ask(input);
    if (opts && opts.onText) opts.onText({ text });
    return { text };
  };
  sample.json = async (input) => {
    const m = (await ask(input)).match(/\{[\s\S]*\}/);
    if (!m) throw new Error("No JSON in the reply.");
    return JSON.parse(m[0]);
  };
  window.claude = { use: async (name) => (name === "sample" ? sample : null) };
})();
