# Vireon media service

The integration runs in a Rust Cloudflare Worker. GitHub Pages remains a static frontend and cannot read repository secrets at runtime.

## Data sources

- Last.fm totals and recent listening come only from public profile and all-time library HTML.
- The scraper reads the public Recent Tracks table, preferring Last.fm's now-scrobbling row and otherwise selecting the newest timestamp.
- Request public album, track and artist library pages without \`date_preset\`. The unfiltered default pages are public; explicit date-filter variants currently return a login page.
- No Last.fm API key, API endpoint, RSS API proxy or private session is used. Missing values remain unavailable rather than being estimated.
- Spotify playback is fetched separately and never supplies Last.fm totals.
- Worker snapshots, OAuth state and Spotify tokens are stored in private Workers KV.

## Configure and deploy manually

No GitHub Actions workflows are used.

1. Install Rust, add the WebAssembly target, install Wrangler and authenticate:

   \`\`\`sh
   rustup target add wasm32-unknown-unknown
   cargo install worker-build
   npm install --global wrangler
   npx wrangler login
   \`\`\`

2. Create the private KV namespace:

   \`\`\`sh
   cd backend
   npx wrangler kv namespace create MEDIA_STATE
   \`\`\`

   Copy the returned namespace ID into \`wrangler.toml\`, replacing \`REPLACE_WITH_KV_NAMESPACE_ID\`. This ID is configuration, not a secret.

3. Create a Spotify app. After deploying the Worker, add this exact redirect URI to the Spotify app:

   \`\`\`
   https://vireon-media.<your-workers-subdomain>.workers.dev/auth/spotify/callback
   \`\`\`

4. Add these values as **Cloudflare Worker secrets**, not GitHub repository secrets:

   \`\`\`sh
   npx wrangler secret put SPOTIFY_CLIENT_ID
   npx wrangler secret put SPOTIFY_CLIENT_SECRET
   npx wrangler secret put SPOTIFY_CONNECT_CODE
   \`\`\`

   Generate the private one-time setup code locally with \`openssl rand -hex 32\`; enter it when Wrangler prompts for \`SPOTIFY_CONNECT_CODE\`. Do not commit it or put it in the public site. There is no \`LASTFM_API_KEY\`.

5. Deploy the Worker:

   \`\`\`sh
   npx wrangler deploy
   \`\`\`

6. Set \`apiBaseUrl\` in \`public/media-config.json\` to the deployed Worker origin:

   \`\`\`json
   {
     "apiBaseUrl": "https://vireon-media.<your-workers-subdomain>.workers.dev"
   }
   \`\`\`

   This URL is public configuration, not a secret.

7. From the repository root, run \`npm run publish\`. Commit the generated root site entrypoint, 404 page, config, Last.fm fallback snapshot and copied assets. No workflow is required.

8. In the Interests section, select **CONNECT SPOTIFY** and enter the private setup code. The Worker completes OAuth and stores the refresh token in KV; the portfolio receives public playback data without seeing the Spotify client secret or refresh token.

## Worker routes

- \`GET /health\`
- \`GET /api/media\`
- \`GET /api/media?refresh=1\`
- \`POST /auth/spotify/start\`
- \`GET /auth/spotify/callback\`

GitHub repository secrets are not used: a static GitHub Pages site cannot access them. Spotify credentials belong in Cloudflare Worker secrets. Last.fm uses public HTML only.
