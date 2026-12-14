import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import assert from "node:assert/strict";
const root = join(
  process.env.RUNNER_TEMP,
  "roomify-codex",
  "node_modules",
  "@openai",
);
function locate(path) {
  for (const e of readdirSync(path, { withFileTypes: true })) {
    const p = join(path, e.name);
    if (e.isDirectory()) {
      const r = locate(p);
      if (r) return r;
    } else if (e.name === "codex.exe") return p;
  }
}
const exe = locate(root);
assert(exe);
assert.equal(
  execFileSync(exe, ["--version"], { encoding: "utf8" })
    .trim()
    .split(" ")
    .at(-1),
  process.env.CODEX_EXPECTED,
);
const temp = mkdtempSync(join(tmpdir(), "roomify protocol "));
const project = join(temp, "Projet Test");
const home = join(temp, "codex");
mkdirSync(project);
mkdirSync(home);
if (process.env.ROOMIFY_PROBE_MXC)
  writeFileSync(join(home, "config.toml"), '[windows]\nsandbox = "mxc"\n');
const processChild = spawn(exe, ["app-server"], {
  env: { ...process.env, CODEX_HOME: home },
  stdio: ["pipe", "pipe", "ignore"],
});
const lines = createInterface({ input: processChild.stdout });
const pending = new Map();
lines.on("line", (line) => {
  const msg = JSON.parse(line);
  if (pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
function send(value) {
  processChild.stdin.write(JSON.stringify(value) + "\n");
}
function call(value) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("timeout")), 30000);
    pending.set(value.id, (msg) => {
      clearTimeout(timer);
      resolve(msg);
    });
    send(value);
  });
}
try {
  const init = await call({
    id: 1,
    method: "initialize",
    params: {
      clientInfo: { name: "roomify", version: "0.4.0-rc.5" },
      capabilities: { experimentalApi: true },
    },
  });
  assert(init.result);
  send({ method: "initialized", params: {} });
  for (const [i, mode] of ["read-only", "workspace-write"].entries()) {
    const response = await call({
      id: i + 2,
      method: "thread/start",
      params: {
        cwd: project,
        developerInstructions: "",
        approvalPolicy: "untrusted",
        approvalsReviewer: "user",
        sandbox: mode,
      },
    });
    assert(response.result, "thread/start failed");
    const r = response.result;
    console.log(
      JSON.stringify({
        mode,
        policyOK: r.approvalPolicy === "untrusted",
        reviewerOK: r.approvalsReviewer === "user",
        sandboxType: r.sandbox?.type,
        networkDisabled: r.sandbox?.networkAccess === false,
        rootsEmpty: r.sandbox?.writableRoots?.length ?? 0,
        cwdExact: r.cwd === project,
        threadUUID: /^[0-9a-f-]{36}$/i.test(r.thread?.id ?? ""),
        hasModel: typeof r.model === "string",
      }),
    );
  }
} finally {
  processChild.kill();
  lines.close();
}
