# Vireon — Portfolio

A motion-led portfolio for software systems, product work and personal interests.

[Live site](https://vireonnoctis.github.io/) · [Repository](https://github.com/VireonNoctis/VireonNoctis.github.io)

## Experience

- **Built to connect** — an abstract, scroll-driven system-formation story rendered with raw WebGL2
- **Assistant** — question-led answers for the portfolio, language stack, project metrics and contact
- **Stack detail** — language, framework and rendering metrics inside the assistant
- **Project footprint** — combined totals and stack detail
- **Interests** — Last.fm lifetime listening statistics, in-page refresh, Spotify now playing and AniList collections

## Architecture

![Vireon portfolio architecture](docs/architecture.svg)

The application is a Vue 3 + TypeScript + Vite single-page app. Composables load the GitHub code snapshot and connected media data; typed page context feeds the presentation components. The opening story uses a dedicated WebGL2 point renderer. The portfolio assistant surfaces portfolio context and connected project totals.

Last.fm remains the only source for lifetime listening totals. The browser-side scraper refreshes the public Last.fm profile, library pages and RSS feeds from the music section; the Rust CLI in `backend/src/bin/refresh_lastfm.rs` remains available for a full local snapshot refresh. Spotify is an optional browser-side PKCE connection for currently playing track information only.

## Publishing without workflows

GitHub Pages must be set to **Deploy from a branch → main → /(root)** under **Settings → Pages**. There are no GitHub Actions workflows in this repository.

Requires Node.js 22+ and npm:

```sh
npm install
npm run dev
npm run typecheck
npm run publish
```

`npm run publish` builds Vue, inlines the generated CSS and JavaScript, and copies the finished site and required public assets to the repository root. Commit the generated root `index.html`, `404.html`, `brands/` and public data files to publish the updated site.
