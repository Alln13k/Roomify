import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
const read = (file) => readFileSync(file, "utf8");
const [pkg, lock, conf] = [
  "package.json",
  "package-lock.json",
  "src-tauri/tauri.conf.json",
];
const files = new Map(
  [pkg, lock, conf].map((file) => [file, JSON.parse(read(file))]),
);
const check = process.argv[2] === "--check";
const version = check ? files.get(pkg).version : process.argv[2];
if (
  !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-(?:rc|validation)\.(0|[1-9]\d*))?$/.test(
    version,
  )
)
  throw Error("Version attendue au format X.Y.Z");
if (
  check &&
  process.env.GITHUB_REF_TYPE === "tag" &&
  process.env.GITHUB_REF_NAME !== "v" + version
)
  throw Error("Tag incohérent");
for (const data of [...files.values(), files.get(lock).packages[""]]) {
  if (check && data.version !== version)
    throw Error("Versions JSON incohérentes");
  data.version = version;
}
const output = new Map();
for (const file of ["src-tauri/Cargo.toml", "src-tauri/Cargo.lock"]) {
  const content = read(file);
  const pattern = /(^name = "roomify"\r?\nversion = ")([^"]+)"/m;
  const current = content.match(pattern)?.[2];
  if (!current || (check && current !== version)) throw Error(file);
  output.set(
    file,
    content.replace(pattern, (_, prefix) => prefix + version + '"'),
  );
}
if (!check) {
  for (const [file, data] of files)
    output.set(
      file,
      file === lock
        ? JSON.stringify(data, null, 2) + "\n"
        : await format(JSON.stringify(data), { filepath: file }),
    );
  for (const [file, data] of output) writeFileSync(file, data);
}
console.log("Roomify " + version);
