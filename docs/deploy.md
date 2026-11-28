# Deploy on Cloudflare, behind Google sign-in

One Worker serves the game, today at **https://saltmarsh.andreylukin.workers.dev** and at **https://saltmarsh.app** once
that domain is on Cloudflare. `worker/index.js` serves the files in `prototype/` (bundled by `scripts/site.mjs`) and answers `POST /api/sample`, the game's Claude calls, with the Anthropic API key kept on the server.
Cloudflare Access sits in front of everything and lets in only the Google accounts you list. The Worker also checks
Access's signed token before it spends the key.

Cost: Zero Trust is free up to 50 users. Claude is billed to your Anthropic key (Opus 5.5 at low effort by default;
set `MODEL` in `wrangler.jsonc` to `claude-haiku-5-5` to pay about a fortieth as much).

## Once

1. **Zero Trust.** In the Cloudflare dashboard open Zero Trust and pick a team name (free plan). Your team domain is
   `https://<team>.cloudflareaccess.com` (Zero Trust > Settings).
2. **Google as the login method.** In Google Cloud console: a project, an External consent screen, then an OAuth
   client of type *Web application* with
   - Authorized JavaScript origin: `https://<team>.cloudflareaccess.com`
   - Authorized redirect URI: `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback`

   Then Zero Trust > Integrations > Identity providers > Add new > Google: paste the client ID and secret, turn on
   PKCE, Save, and press Test.
3. **Deploy.** `saltmarsh.app` must be a zone on this Cloudflare account (it is if you bought it through Cloudflare).
   ```sh
   npm install
   npx wrangler@4.169.0 login
   npm run deploy
   ```
   This creates the Worker `saltmarsh`. For saltmarsh.app, uncomment `routes` in `wrangler.jsonc` and set
   `workers_dev` to false. A first deploy should have no address until step 4 is done (deploy with `workers_dev`
   false, then turn it on).
4. **Lock it.** Workers & Pages > saltmarsh > Access > Protect this Worker behind Access > All traffic. That covers
   every address the Worker has. Then in Zero Trust > Access > Applications, edit the new application:
   - Policy: Allow, Include, Emails: your Google address (and anyone else's you want to let in).
   - Login methods: Google only (turn on Instant Auth to skip the chooser).
   - Copy its Application Audience (AUD) tag.
5. **Secrets.**
   ```sh
   npx wrangler@4.169.0 secret put ANTHROPIC_API_KEY   # a key from a Console workspace with a monthly spend limit
   npx wrangler@4.169.0 secret put TEAM_DOMAIN          # https://<team>.cloudflareaccess.com
   npx wrangler@4.169.0 secret put POLICY_AUD           # the AUD tag from step 4
   ```
   Until all three are set, `/api/sample` answers 503 and the game uses its written lines.

Check: a private window on https://saltmarsh.app should land on a Google sign-in page, and `curl -i
https://saltmarsh.app/api/sample -X POST` should get a redirect to `cloudflareaccess.com`, not a reply.

## Every change

`npm run smoke && npm run test:worker`, then `npm run deploy`.
