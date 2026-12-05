# Vireon — Portfolio

A motion-led portfolio for software systems, product work and personal interests.

[Live site](https://vireonnoctis.github.io/) · [Repository](https://github.com/VireonNoctis/VireonNoctis.github.io)

## Experience

- **Built to connect** — an abstract, scroll-driven system-formation story rendered with raw WebGL2
- **Assistant** — question-led answers for the portfolio, language stack, project metrics and contact
- **Stack detail** — language, framework and rendering metrics inside the assistant
- **Project footprint** — visible GitHub and LunarX totals, with source distinctions
- **Interests** — live listening data, AniList collections and favourites

## Architecture

![Vireon portfolio architecture](docs/architecture.svg)

The application is a Vue 3 + TypeScript + Vite single-page app. Composables load the GitHub code snapshot and connected media data; typed page context feeds the presentation components. The opening story uses a dedicated WebGL2 point renderer to transform particles from an idea into an abstract system. The portfolio assistant surfaces portfolio context and connected project totals.

The publication path builds the Vue app with Vite, inlines its CSS and JavaScript with `scripts/inline-pages.mjs`, and deploys the `dist/` artifact through GitHub Pages. Generated HTML is never committed back into the source branch.

## Open-source metric basis

GitHub's repository snapshot was generated on **5 December 2026**. The LunarX figures below are project-level estimates supplied for this portfolio; they are intentionally combined with the GitHub scan and are not represented as a source-code scan or individual-authorship attribution.

| Metric | GitHub scan | LunarX | Combined |
|---|---:|---:|---:|
| Lines | 819,274 | 864,000 | **1,683,274** |
| Files | 3,779 | 1,026 | **4,805** |
| Characters | 36,420,366 | ≈69,000,000 | **≈105,420,366** |
| Words | 3,787,011 | ≈4,000,000 | **≈7,787,011** |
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

The Vite source entry is `src/index.html`. Edit `src/` and `public/`; built HTML and bundled assets live in `dist/` and are uploaded as a Pages artifact.

The Pages workflow builds and uploads the deployment artifact without writing generated HTML or assets back to `main`. Type-checking remains available as the manual `npm run typecheck` command.

## Spotify utilities

Optional Rust utilities are under \`backend/\`. See [backend/README.md](backend/README.md) for OAuth setup and playback snapshot refresh instructions.
