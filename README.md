# Vireon — Portfolio

A motion-led portfolio for software systems, product work and personal interests.

[Live site](https://vireonnoctis.github.io/) · [Repository](https://github.com/VireonNoctis/VireonNoctis.github.io)

## Experience

- **Built to connect** — an abstract, scroll-driven system-formation story rendered with raw WebGL2
- **Assistant** — question-led answers for the portfolio, language stack, project metrics and contact
- **Stack detail** — language, framework and rendering metrics inside the assistant
- **Project footprint** — combined totals and stack detail
- **Interests** — Last.fm lifetime listening statistics, Rust media service, Spotify now playing and AniList collections

## Architecture

![Vireon portfolio architecture](docs/architecture.svg)

The application is a Vue 3 + TypeScript + Vite single-page app. Composables load the GitHub code snapshot and the Rust media API; typed page context feeds the presentation components. The opening story uses a dedicated WebGL2 point renderer. The portfolio assistant surfaces portfolio context and connected project totals.

Last.fm remains the only source for lifetime listening totals. A Rust Cloudflare Worker reads the public Last.fm profile, all-time album and track library HTML, and recent-track RSS. The same Worker refreshes Spotify playback using server-side OAuth credentials and a private refresh token. The Vue page consumes its JSON API; it never receives the Spotify client secret or refresh token. See `backend/README.md` for manual setup.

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
