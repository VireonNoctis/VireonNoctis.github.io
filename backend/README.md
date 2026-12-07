# Media snapshot utilities

The portfolio has two independent media sources:

- **Last.fm** supplies every listening statistic and its recent-track feed.
- **Spotify** supplies optional currently-playing track information only. It never supplies the lifetime statistics displayed in the portfolio.

All scheduled scrapers and snapshot utilities are Rust binaries under `backend/src/bin/`.

Before the first deployment, set the repository's Pages source to **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. This repository-level setting must be changed by an admin; the workflow token cannot change it.

## Last.fm profile and library snapshot

Run the scraper locally:

```sh
cargo run --manifest-path backend/Cargo.toml --release --bin refresh-lastfm
```

It reads the public Last.fm profile and library pages plus the public RSS mirror. It writes `public/lastfm-profile.json` with the available lifetime totals:

- Total scrobbles
- Artists
- Albums
- Tracks

It also resolves the current item's all-time artist, album and track play counts from the relevant Last.fm charts. Missing Last.fm totals remain unavailable; values are never inferred from recent tracks or Spotify.

## Spotify OAuth setup

Create a Spotify application and add this exact redirect URI to its settings:

```text
http://127.0.0.1:8888/callback
```

Set your application credentials in the local shell, then run the callback utility:

```sh
export SPOTIFY_CLIENT_ID="..."
export SPOTIFY_CLIENT_SECRET="..."
cargo run --manifest-path backend/Cargo.toml --bin spotify-auth
```

Open the printed authorization URL and copy the refresh token printed by the local process. Add all three values as repository Actions secrets under **Settings → Secrets and variables → Actions**:

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REFRESH_TOKEN`

Do not place credentials in source files or public JSON.

## Spotify playback snapshot

The scheduled workflow runs this utility when all three secrets are configured:

```sh
cargo run --manifest-path backend/Cargo.toml --release --bin spotify-now-playing
```

It refreshes the access token and writes `public/spotify-now-playing.json`. Spotify playback is used only for the current-track presentation; all aggregate and per-item listening statistics remain Last.fm data.

## Tests and build

Requires the stable Rust toolchain:

```sh
cargo test --manifest-path backend/Cargo.toml --all-targets
cargo check --manifest-path backend/Cargo.toml --all-targets
```

The five-minute GitHub Actions media workflow runs the Rust tests, updates both snapshots when their sources are available, and requests a Pages deployment only when the committed snapshot changes.
