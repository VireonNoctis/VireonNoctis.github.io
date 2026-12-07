# Media integration

The portfolio uses two independent music sources:

- **Last.fm** provides all lifetime statistics and recent listening data.
- **Spotify** provides optional currently-playing information only. It is never used for listening totals.

## Last.fm scraper

The live site includes a browser-side scraper in `public/lastfm-scraper.js`. The music section refreshes the public Last.fm profile, all-time album and track library totals, recent RSS feed and all-time chart feeds. It updates the active page without a GitHub workflow or a scheduled commit. Public Last.fm HTML is retrieved through the AllOrigins CORS relay because browser security prevents direct cross-origin HTML reads.

For a complete local snapshot, the Rust scraper remains available:

```sh
cargo run --manifest-path backend/Cargo.toml --release --bin refresh-lastfm
```

It writes `public/lastfm-profile.json`. Missing counts remain unavailable; values are never inferred from recent tracks or Spotify.

## Spotify connection

The site uses Spotify Authorization Code with PKCE in `public/spotify-client.js`. It needs a Spotify **Client ID** only; a client secret is not safe in a static website and must never be placed in browser code. GitHub repository secrets are not readable by GitHub Pages when no server or workflow is present.

Create a Spotify app and add the exact redirect URI shown by the site's Connect Spotify dialog (normally `https://vireonnoctis.github.io/`). Enter the app's Client ID once in the music section. Spotify authorization and the currently-playing API run in the visitor's browser. The Client ID and refresh token remain in that browser's local storage; they are not committed to the repository.

The only requested Spotify permission is `user-read-currently-playing`. Spotify never supplies total scrobbles, artists, albums or tracks.

## Manual publishing

There are no GitHub Actions workflows. Configure Pages to publish `main` from the repository root. Run:

```sh
npm run publish
```

Then commit and push the generated root entrypoint and public assets. To refresh the committed Last.fm fallback snapshot separately, run the Rust command above and commit the changed `public/lastfm-profile.json`.
