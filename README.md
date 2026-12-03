# Vireon — Portfolio

A motion-led portfolio for software systems, product work and personal interests.

[Live site](https://vireonnoctis.github.io/) · [Repository](https://github.com/VireonNoctis/VireonNoctis.github.io)

## Experience

- **From dust** — scroll-driven planetary formation rendered with raw WebGL2
- **Selected work** — expandable project studies and a scripted, source-linked chat demo
- **Technology** — language, framework and rendering-stack metrics
- **Interests** — live listening data, AniList collections and favourites
- **Open source** — one combined GitHub and LunarX project-footprint view

## Architecture

![Vireon portfolio architecture](docs/architecture.svg)

The application is a Vue 3 + TypeScript + Vite single-page app. Composables load the GitHub code snapshot and connected media data; typed page context feeds the presentation components. The planetary story uses a dedicated WebGL2 point renderer rather than a scene-graph library. The chat demo is scripted locally and makes no network requests.

The publication path builds the Vue app with Vite, inlines its CSS and JavaScript with \`scripts/inline-pages.mjs\`, and publishes the generated root \`index.html\` through GitHub Pages.

## Open-source metric basis

GitHub's repository snapshot was generated on **2 December 2026**. The LunarX figures below are project-level estimates supplied for this portfolio; they are intentionally combined with the GitHub scan and are not represented as a source-code scan or individual-authorship attribution.

| Metric | GitHub scan | LunarX | Combined |
|---|---:|---:|---:|
| Lines | 832,657 | 864,000 | **1,696,657** |
| Files | 3,854 | 1,026 | **4,880** |
| Characters | 36,741,828 | ≈69,000,000 | **≈105,741,828** |
| Words | 3,827,030 | ≈4,000,000 | **≈7,827,030** |
| Repositories | 22 | 1 | **23** |

LunarX line breakdown:

| Stack | Lines |
|---|---:|
| Rust | 350,000 |
| Next.js | 250,000 |
| TypeScript | 100,000 |
| React | 100,000 |
| Three.js | 30,000 |
| Python | 14,000 |
| WebGL | 10,000 |
| PyTorch | 10,000 |
| **Total** | **864,000** |

Characters and words are approximate. Blank and nonblank line totals remain scan-only because the LunarX figures do not provide that split.

## Development

Requires Node.js 24+ and npm.

\`\`\`sh
npm install
npm run dev
npm run typecheck
npm run build
\`\`\`

The Vite source entry is \`src/index.html\`. Edit \`src/\` and \`public/\`; root \`index.html\` and copied \`brands/\` are generated publication output.

The Pages workflow is deployment-only: it builds, inlines and publishes the site. Type-checking remains available as the manual \`npm run typecheck\` command.

## Spotify utilities

Optional Rust utilities are under \`backend/\`. See [backend/README.md](backend/README.md) for OAuth setup and playback snapshot refresh instructions.
