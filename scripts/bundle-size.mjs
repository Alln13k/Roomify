import { readFileSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";

const html = readFileSync("dist/index.html", "utf8");
const entry = html.match(/<script[^>]*src="\/(assets\/[^"]+\.js)"/)?.[1];
if (!entry) throw Error("Entrée Vite introuvable");
const js = readFileSync("dist/" + entry);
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
