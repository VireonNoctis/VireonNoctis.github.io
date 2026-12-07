import { copyFile, cp, mkdir, rm } from "node:fs/promises";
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
  "vireon-mark.svg",
  "vireon-preview.svg",
  "media-config.json"
];

for (const file of rootFiles) {
  await copyFile(resolve(dist, file), resolve(root, file));
}
await mkdir(resolve(root, "brands"), { recursive: true });
await cp(resolve(dist, "brands"), resolve(root, "brands"), { recursive: true, force: true });
await Promise.all([
  rm(resolve(root, "lastfm-scraper.js"), { force: true }),
  rm(resolve(root, "spotify-client.js"), { force: true }),
  rm(resolve(root, "spotify-now-playing.json"), { force: true })
]);
console.log("Published the self-contained site to the repository root. Commit and push the generated files to update GitHub Pages.");