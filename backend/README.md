# Vireon media service

The media integration runs in Rust as a Cloudflare Worker. GitHub Pages remains the static frontend and does not execute native processes or expose repository secrets.

## Responsibilities

- Scrape the public Last.fm profile and the all-time album and track library pages as HTML.
- Read the recent-track RSS feed for the current Last.fm track and artwork.
- Use Last.fm HTML as the only authority for lifetime scrobbles, artists, albums and tracks. Missing values remain unavailable; they are never estimated.
- Read Spotify's currently-playing endpoint and refresh the account token server-side.
- Store short-lived cache entries, Spotify tokens and OAuth state in the private Workers KV binding.
- Protect the one-time Spotify account connection with a setup code so public visitors cannot replace the portfolio owner's connection.

## Configure and deploy manually

No GitHub Actions or workflow files are used.

1. Install Rust, add the WebAssembly target, install Wrangler and authenticate with Cloudflare:

   ```sh
   rustup target add wasm32-unknown-unknown
   cargo install worker-build
   npm install --global wrangler
   npx wrangler login
   ```

2. Create the private state namespace from this directory:

   ```sh
   cd backend
   npx wrangler kv namespace create MEDIA_STATE
   ```

   Copy the returned namespace ID into `wrangler.toml`, replacing `REPLACE_WITH_KV_NAMESPACE_ID`.

3. Create a Spotify app. Once the Worker is deployed, add this exact redirect URI to the Spotify app:

   ```
   https://vireon-media.<your-workers-subdomain>.workers.dev/auth/spotify/callback
   ```

4. Add the Spotify credentials and a private one-time setup code as Cloudflare Worker secrets. Keep all three out of the repository and GitHub Pages:

   ```sh
   openssl rand -hex 32
   npx wrangler secret put SPOTIFY_CLIENT_ID
   npx wrangler secret put SPOTIFY_CLIENT_SECRET
   npx wrangler secret put SPOTIFY_CONNECT_CODE
   ```

   Run the first command locally and use its output as the setup code when prompted. Store that value as `SPOTIFY_CONNECT_CODE` and keep it private; do not paste it into the repository. The Worker accepts only one successful owner connection. The setup code is separate from the Spotify client secret.

5. Deploy the Worker:

   ```sh
   npx wrangler deploy
   ```

6. Set `public/media-config.json` to the deployed Worker origin:

   ```json
   {
     "apiBaseUrl": "https://vireon-media.<your-workers-subdomain>.workers.dev"
   }
   ```

7. From the repository root, build and publish the site using the existing command:

   ```sh
   npm run publish
   ```

   Commit the generated root `index.html` and copied assets through the normal repository workflow. No workflow files are required. The existing publish script removes the retired browser scripts and Spotify snapshot from the generated root after the rebuilt site is copied.

8. In the Interests section, choose **CONNECT SPOTIFY** and enter the private setup code. Spotify redirects to the Worker callback; the Worker stores the refresh token in KV. Future visitors see the portfolio owner's currently-playing track and do not need their own Spotify account.

## API

- `GET /health` — Worker health.
- `GET /api/media` — Last.fm profile and Spotify playback.
- `GET /api/media?refresh=1` — manual refresh, with a short server-side cooldown.
- `POST /auth/spotify/start` — validates the one-time setup code and begins Spotify authorization.
- `GET /auth/spotify/callback` — validates OAuth state and stores the owner refresh token.

The Worker returns CORS headers for `https://vireonnoctis.github.io`. Lifetime totals are read from Last.fm's public profile and all-time library HTML; any count Last.fm does not expose remains unavailable.
