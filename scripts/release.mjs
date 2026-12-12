import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const run = (bin, ...args) =>
  execFileSync(bin, args, { encoding: "utf8" }).trim();
const git = (...args) => run("git", ...args);
const gh = (...args) => run("gh", "release", ...args);
const { GITHUB_REF_NAME: tag, GITHUB_REPOSITORY: repo } = process.env;
const cfg = JSON.parse(readFileSync("src-tauri/tauri.conf.json"));
if (!repo || tag !== "v" + cfg.version) throw Error("Tag ou dépôt invalide");
const dir = "src-tauri/target/release/bundle/nsis";
const installers = readdirSync(dir).filter((name) => name.endsWith(".exe"));
if (installers.length !== 1)
  throw Error("Installateur NSIS introuvable ou ambigu");
const [name] = installers;
const exe = join(dir, name);
const signature = readFileSync(exe + ".sig", "utf8").trim();
// Minisign embeds an 8-byte key ID after the algorithm identifier.
function keyId(value) {
  const line = Buffer.from(value, "base64").toString().split(/\r?\n/)[1];
  if (!line) throw Error("Format minisign invalide");
  return Buffer.from(line, "base64").subarray(2, 10).toString("hex");
}
const id = keyId(signature);
if (id.length !== 16 || id !== keyId(cfg.plugins.updater.pubkey))
  throw Error("Clé de signature incohérente");
const previous = git(
  "tag",
  "--merged",
  "HEAD",
  "--sort=-version:refname",
  "--list",
  "v*",
)
  .split("\n")
  .find((t) => t && t !== tag);
const notes = git(
  "log",
  "--format=- %s (%h)",
  previous ? previous + "..HEAD" : "HEAD",
);
const url =
  "https://github.com/" +
  repo +
  "/releases/download/" +
  tag +
  "/" +
  encodeURIComponent(name);
const manifest = {
  version: cfg.version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: { "windows-x86_64": { signature, url } },
};
writeFileSync("latest.json", JSON.stringify(manifest, null, 2));
writeFileSync("notes.md", notes);
gh(
  "create",
  tag,
  exe,
  exe + ".sig",
  "latest.json",
  "--verify-tag",
  "--draft",
  "--title",
  "Roomify " + tag,
  "--notes-file",
  "notes.md",
);
function verifyAssets() {
  const assets = JSON.parse(gh("view", tag, "--json", "assets")).assets;
  for (const file of [name, name + ".sig", "latest.json"])
    if (!assets.some((a) => a.name === file && a.size > 0)) throw Error(file);
}
verifyAssets();
gh("edit", tag, "--draft=false");
verifyAssets();
