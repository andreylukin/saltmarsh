// Checks the token Cloudflare Access adds to every request it lets through (Cf-Access-Jwt-Assertion): signed with
// your team's key (RS256), issued by your team domain, meant for this application (its AUD tag), and in date.
const keys = new Map(); // "team kid" -> CryptoKey, kept per isolate; an unknown kid refetches (key rotation)

const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
const part = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));
const origin = (domain) => new URL(/^https?:\/\//.test(domain) ? domain : `https://${domain}`).origin;

async function key(team, kid, fetcher) {
  if (!keys.has(`${team} ${kid}`)) {
    const r = await fetcher(`${team}/cdn-cgi/access/certs`);
    if (!r.ok) return null;
    for (const k of (await r.json()).keys || []) {
      if (k.kty === "RSA" && k.kid) keys.set(`${team} ${k.kid}`, await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]));
    }
  }
  return keys.get(`${team} ${kid}`) || null;
}

/** The signed-in email (or "service" for a service token), or null if the token isn't valid for this app. */
export async function verifyAccess(token, env, now = Date.now(), fetcher = fetch) {
  try {
    const [h, p, s] = String(token || "").split(".");
    if (!s) return null;
    const header = part(h), claims = part(p), team = origin(env.TEAM_DOMAIN);
    if (header.alg !== "RS256") return null;
    const k = await key(team, header.kid, fetcher);
    if (!k || !(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, bytes(s), new TextEncoder().encode(`${h}.${p}`)))) return null;
    const t = now / 1000;
    if (claims.iss !== team || ![].concat(claims.aud || []).includes(env.POLICY_AUD) || !(claims.exp > t) || claims.nbf > t + 60) return null;
    return claims.email || "service";
  } catch {
    return null;
  }
}
