import { readFileSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";

const html = readFileSync("dist/index.html", "utf8");
const entry = html.match(/<script[^>]*src="\/(assets\/[^"]+\.js)"/)?.[1];
if (!entry) throw Error("Entrée Vite introuvable");
const js = readFileSync("dist/" + entry);
if (process.argv.includes("--check")) {
  const files = new Set([entry]);
  for (const [tag] of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*>/g)) {
    const file = tag.match(/href="\/(assets\/[^"]+\.js)"/)?.[1];
    if (!file) throw Error("Préchargement JS non reconnu");
    files.add(file);
  }
  const bytes = [...files].reduce(
    (total, file) => total + gzipSync(readFileSync("dist/" + file)).length,
    0,
  );
  if (bytes > 600000) throw Error("Budget JS initial dépassé : " + bytes);
}
const sizes = readdirSync("dist/assets").map((file) => ({
  file,
  bytes: statSync("dist/assets/" + file).size,
}));
console.log({
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  entry,
  entryBytes: js.length,
  entryGzipBytes: gzipSync(js).length,
  assetsBytes: sizes.reduce((sum, item) => sum + item.bytes, 0),
  largest: sizes.sort((a, b) => b.bytes - a.bytes).slice(0, 5),
});
