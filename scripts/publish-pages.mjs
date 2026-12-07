import { copyFile, cp, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
const rootFiles = [
  ".nojekyll",
  "index.html",
  "404.html",
  "robots.txt",
  "sitemap.xml",
  "lastfm-profile.json",
  "spotify-now-playing.json",
  "vireon-mark.svg",
  "vireon-preview.svg",
  "lastfm-scraper.js",
  "spotify-client.js"
];

for (const file of rootFiles) {
  await copyFile(resolve(dist, file), resolve(root, file));
}
await mkdir(resolve(root, "brands"), { recursive: true });
await cp(resolve(dist, "brands"), resolve(root, "brands"), { recursive: true, force: true });
console.log("Published the self-contained site to the repository root. Commit and push the generated files to update GitHub Pages.");