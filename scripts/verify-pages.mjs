import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const exists = (path) => existsSync(path) && statSync(path).isFile();
const read = (path) => readFileSync(path, "utf8");
const includes = (path, value) => exists(path) && read(path).includes(value);
const checks = new Map([
  ["dist/index.html exists", exists("dist/index.html") && statSync("dist/index.html").size > 0],
  ["Pages 404 fallback exists", exists("dist/404.html") && statSync("dist/404.html").size > 0],
  ["nojekyll marker exists", exists("dist/.nojekyll")],
  ["robots and sitemap are published", exists("dist/robots.txt") && exists("dist/sitemap.xml")],
  ["Last.fm and Spotify snapshots are published", exists("dist/lastfm-profile.json") && exists("dist/spotify-now-playing.json")],
  ["brand assets are published", existsSync("dist/brands")],
  ["generated HTML has no external Vite bundles", !/<script[^>]+src="\/assets\/|<link[^>]+href="\/assets\//.test(read("dist/index.html"))],
  ["generated deployment does not leak root copies", ["index.html", "brands", "config/icons", ".nojekyll", "lastfm-profile.json", "spotify-now-playing.json", "robots.txt", "sitemap.xml", "vireon-mark.svg", "vireon-preview.svg"].every((path) => !existsSync(path))],
  ["Last.fm scraper is Rust", exists("backend/src/bin/refresh_lastfm.rs") && !exists("scripts/refresh-lastfm.py") && !exists("tests/test_refresh_lastfm.py")],
  ["Last.fm uses only the Rust public-HTML scraper, without API/RSS proxies", includes("backend/Cargo.toml", 'scraper = "0.22"') && !includes("backend/Cargo.toml", "roxmltree") && !includes("backend/src/lib.rs", "lfm.xiffy.nl") && !includes("backend/src/lib.rs", "?date_preset=ALL") && !includes("backend/src/bin/refresh_lastfm.rs", "lfm.xiffy.nl") && !includes("backend/src/bin/refresh_lastfm.rs", "?date_preset=ALL")],
  ["Last.fm aggregate counts are stored separately", includes("src/types.ts", "lastFmAlbums?: number;") && includes("src/types.ts", "lastFmTracks?: number;")],
  ["Last.fm totals are rendered in the music panel", includes("src/components/portfolio/ArchiveSection.vue", "TOTAL SCROBBLES") && includes("src/components/portfolio/ArchiveSection.vue", "lastFmAlbums") && includes("src/components/portfolio/ArchiveSection.vue", "lastFmTracks")],
  ["Last.fm totals use four responsive stat cards", includes("src/components/portfolio/ArchiveSection.vue", "lastfm-total-stats") && includes("src/components/portfolio/ArchiveSection.vue", "lastfm-total-stat") && includes("src/styles/portfolio-overrides.css", "grid-template-columns: repeat(4, minmax(0, 1fr))") && includes("src/styles/portfolio-overrides.css", "grid-template-columns: repeat(2, minmax(0, 1fr))")],
  ["public Last.fm fallback has every lifetime total", (() => { try { const profile = JSON.parse(read("public/lastfm-profile.json")).profile; return ["scrobbles", "artists", "albums", "tracks"].every((key) => Number.isSafeInteger(profile?.[key]) && profile[key] >= 0); } catch { return false; } })()],
  ["Spotify playback is surfaced separately", includes("src/composables/usePortfolioPage.ts", "spotifyIsPlaying") && includes("src/components/portfolio/ArchiveSection.vue", "Open in Spotify")],
  ["Last.fm parser recognizes current scrobble rows and public library totals", includes("backend/src/lib.rs", "chartlist-row--now-scrobbling") && includes("backend/src/bin/refresh_lastfm.rs", "albums scrobbled") && includes("backend/src/bin/refresh_lastfm.rs", "tracks scrobbled")],
  ["Spotify playback uses the playback-state scope and endpoint", includes("backend/src/lib.rs", "/v1/me/player") && includes("backend/src/lib.rs", "user-read-playback-state")],
  ["Ocean source document is retained", includes("src/components/portfolio/ocean-theme.html", 'id="sea"')],
  ["Ocean iframe stays mounted across theme switches", includes("src/components/portfolio/OceanTheme.vue", ':srcdoc="oceanDocument"') && !read("src/components/portfolio/OceanTheme.vue").split("<iframe", 2)[1]?.split("/>", 1)[0]?.includes("v-if") && !exists("dist/ocean.html")],
  ["Space WebGL activates only for its active theme", includes("src/components/portfolio/ParticleStory.vue", "activateSpaceExperience") && includes("src/components/portfolio/ParticleStory.vue", 'dataset.theme === "ocean"') && includes("src/components/portfolio/particle-morph.html", "new ResizeObserver(layout)")],
  ["obsolete space and ocean controls stay removed", !includes("src/components/portfolio/particle-morph.html", 'class="liquid-controls"') && !includes("src/components/portfolio/particle-morph.html", "liquid-light") && !includes("src/components/portfolio/ocean-theme.html", 'id="swell"')],
  ["Ocean swell remains fixed at five metres", includes("src/components/portfolio/ocean-theme.html", "const swellMeters = 5;") && includes("src/components/portfolio/ocean-theme.html", "swellIntensity = swellMeters / 2.5")],
  ["theme changes reset scroll to the top", includes("src/components/portfolio/ThemeSwitcher.vue", "function resetScrollPosition()") && includes("src/components/portfolio/ThemeSwitcher.vue", "window.scrollTo(0, 0);") && includes("src/main.ts", 'window.history.scrollRestoration = "manual";')],
  ["assistant does not expose repository counts", !/GitHub|GITHUB REPOS|repositories|repository|repo count/i.test(read("src/components/portfolio/PortfolioAssistant.vue"))],
  ["ThinkingOrb dependency versions remain compatible", (() => { const pkg = JSON.parse(read("package.json")); return pkg.dependencies["thinking-orbs"] === "0.3.2" && pkg.dependencies.react === "19.3.1" && pkg.dependencies["react-dom"] === "19.3.1"; })()],
  ["assistant mounts ThinkingOrb inside its reply region", includes("src/components/portfolio/ThinkingOrb.vue", 'import("thinking-orbs")') && includes("src/components/portfolio/ThinkingOrb.vue", 'import("react-dom/client")') && includes("src/components/portfolio/PortfolioAssistant.vue", 'class="assistant-thinking-state"')],
  ["assistant retains delayed typewriter output", includes("src/components/portfolio/PortfolioAssistant.vue", "1000 + Math.floor(Math.random() * 4001)") && includes("src/components/portfolio/PortfolioAssistant.vue", "typedAnswer.value = source.slice(0, characterCount)")],
]);

let failed = false;
for (const [name, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}`);
  if (!passed) failed = true;
}
assert.equal(failed, false, "One or more Pages artifact checks failed.");
