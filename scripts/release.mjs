import { verifyInstaller } from "./verify-signature.mjs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const run = (bin, ...args) =>
  execFileSync(bin, args, { encoding: "utf8" }).trim();
const git = (...args) => run("git", ...args);
const gh = (...args) => run("gh", "release", ...args);
const preview = process.argv.includes("--preview");
const repo = process.env.GITHUB_REPOSITORY;
const cfg = JSON.parse(readFileSync("src-tauri/tauri.conf.json"));
const prerelease = cfg.version.includes("-");
const tag = preview
  ? "v" + cfg.version
  : process.env.RELEASE_TAG || process.env.GITHUB_REF_NAME;
if (!repo || tag !== "v" + cfg.version) throw Error("Tag ou dépôt invalide");
const dir = "src-tauri/target/release/bundle/nsis";
const installers = readdirSync(dir).filter((name) => name.endsWith(".exe"));
if (installers.length !== 1)
  throw Error("Installateur NSIS introuvable ou ambigu");
const [name] = installers;
const exe = join(dir, name);
const signature = readFileSync(exe + ".sig", "utf8").trim();
verifyInstaller(exe, signature, cfg.plugins.updater.pubkey);
const previous = git(
  "tag",
  "--merged",
  "HEAD",
  "--sort=-version:refname",
  "--list",
  "v*",
)
  .split("\n")
  .find((t) => t && t !== tag && (prerelease || /^v\d+\.\d+\.\d+$/.test(t)));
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
if (preview) process.exit(0);
const packages = ["Mac-Intel.dmg", "Mac-Silicon.dmg", "Linux-amd64.deb"].map(
  (s) => "Roomify-" + s,
);
const files = packages.map((file) =>
  join("packages", file.split(".")[0], file),
);
if (!prerelease) {
  for (const file of files) {
    const checksum = readFileSync(join(file, "..", "SHA256.txt"), "utf8")
      .trim()
      .split(/\s+/)[0];
    if (
      createHash("sha256").update(readFileSync(file)).digest("hex") !== checksum
    )
      throw Error("SHA-256 incorrect " + file);
  }
}
writeFileSync("notes.md", notes);
if (prerelease) {
  gh(
    "create",
    tag,
    exe,
    exe + ".sig",
    "--verify-tag",
    "--prerelease",
    "--title",
    "Roomify " + tag,
    "--notes-file",
    "notes.md",
  );
} else {
  writeFileSync("latest.json", JSON.stringify(manifest, null, 2));
  gh(
    "create",
    tag,
    exe,
    exe + ".sig",
    "latest.json",
    ...files,
    "--verify-tag",
    "--draft",
    "--title",
    "Roomify " + tag,
    "--notes-file",
    "notes.md",
  );
}
function verifyAssets() {
  const assets = JSON.parse(gh("view", tag, "--json", "assets")).assets;
  for (const file of prerelease
    ? [name, name + ".sig"]
    : [name, name + ".sig", "latest.json", ...packages])
    if (!assets.some((a) => a.name === file && a.size > 0)) throw Error(file);
  if (prerelease && assets.some((a) => a.name === "latest.json"))
    throw Error("latest.json interdit en pré-release");
}
verifyAssets();
if (!prerelease) gh("edit", tag, "--draft=false");
verifyAssets();
