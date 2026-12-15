// Confirm what an empty store returns. Discard both streams at the OS boundary.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const exe = resolve(process.argv[2]);
for (let i = 0; i < 3; i++) {
  const cwd = mkdtempSync(join(tmpdir(), "roomify-empty-opencode-"));
  const env = {};
  for (const key of ["SystemRoot", "WINDIR", "ComSpec", "PATH", "PATHEXT"])
    if (process.env[key]) env[key] = process.env[key];
  for (const key of [
    "HOME",
    "USERPROFILE",
    "APPDATA",
    "LOCALAPPDATA",
    "TEMP",
    "TMP",
    "XDG_CONFIG_HOME",
    "XDG_DATA_HOME",
    "XDG_CACHE_HOME",
    "XDG_STATE_HOME",
    "OPENCODE_CONFIG_DIR",
  ])
    env[key] = cwd;
  const result = spawnSync(exe, ["auth", "list"], {
    env,
    cwd,
    timeout: 30000,
    stdio: "ignore",
    windowsHide: true,
  });
  assert.equal(result.status, 0);
  console.log(
    "Empty OpenCode profile",
    i + 1,
    "auth list returned 0 without login",
  );
}
