import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { verifyInstaller } from "./verify-signature.mjs";

// Only these files from the native jobs may be signed.
const assets = [
  ["Mac-Intel", ".dmg"],
  ["Mac-Silicon", ".dmg"],
  ["Mac-Intel", ".app.tar.gz", "darwin-x86_64"],
  ["Mac-Silicon", ".app.tar.gz", "darwin-aarch64"],
  ["Linux-amd64", ".deb", "linux-x86_64-deb"],
  ["Linux-amd64", ".AppImage", "linux-x86_64-appimage"],
];
function verifiedPackages() {
  return assets.map(([label, extension, target]) => {
    const stem = "Roomify-" + label;
    const name = stem + extension;
    const dir = join("packages", stem);
    const path = join(dir, name);
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    if (
      !readFileSync(join(dir, "SHA256.txt"), "utf8")
        .split(/\r?\n/)
        .includes(hash + "  " + name)
    )
      throw Error("SHA-256 incorrect " + name);
    return { name, path, target };
  });
}
if (process.argv[2] === "--sign") {
  const { version } = JSON.parse(readFileSync("src-tauri/tauri.conf.json"));
  for (const { path, target } of verifiedPackages()) {
    if (target)
      execFileSync(
        process.execPath,
        [
          "node_modules/@tauri-apps/cli/tauri.js",
          "signer",
          "sign",
          "--app-version",
          version,
          path,
        ],
        { stdio: "inherit" },
      );
  }
}
export function desktopUpdates(manifest, key) {
  const files = [];
  for (const { name, path, target } of verifiedPackages()) {
    files.push(path);
    if (!target) continue;
    const signature = readFileSync(path + ".sig", "utf8").trim();
    verifyInstaller(path, signature, key);
    const url = new URL(name, manifest.platforms["windows-x86_64"].url).href;
    manifest.platforms[target] = { url, signature };
    files.push(path + ".sig");
  }
  return files;
}
