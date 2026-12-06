# Vireon — Portfolio

A motion-led portfolio for software systems, product work and personal interests.

[Live site](https://vireonnoctis.github.io/) · [Repository](https://github.com/VireonNoctis/VireonNoctis.github.io)

## Experience

- **Built to connect** — an abstract, scroll-driven system-formation story rendered with raw WebGL2
- **Assistant** — question-led answers for the portfolio, language stack, project metrics and contact
- **Stack detail** — language, framework and rendering metrics inside the assistant
- **Project footprint** — combined totals and stack detail
- **Interests** — live listening data, AniList collections and favourites

## Architecture

![Vireon portfolio architecture](docs/architecture.svg)

The application is a Vue 3 + TypeScript + Vite single-page app. Composables load the GitHub code snapshot and connected media data; typed page context feeds the presentation components. The opening story uses a dedicated WebGL2 point renderer to transform particles from an idea into an abstract system. The portfolio assistant surfaces portfolio context and connected project totals.

The publication path builds the Vue app with Vite, inlines its CSS and JavaScript with `scripts/inline-pages.mjs`, and deploys the `dist/` artifact through GitHub Pages. Generated HTML is never committed back into the source branch.

## Development

Requires Node.js 24+ and npm.

\`\`\`sh
npm install
npm run dev
npm run typecheck
npm run build
\`\`\`

The Vite source entry is `src/index.html`. Edit `src/` and `public/`; built HTML and bundled assets live in `dist/` and are uploaded as a Pages artifact.

The Pages workflow builds and uploads the deployment artifact without writing generated HTML or assets back to `main`. Type-checking remains available as the manual `npm run typecheck` command.

## Spotify utilities

Optional Rust utilities are under \`backend/\`. See [backend/README.md](backend/README.md) for OAuth setup and playback snapshot refresh instructions.
