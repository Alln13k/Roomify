import { spawn, execFileSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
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
mkdirSync(join(project, ".codex"));
mkdirSync(home);
if (process.env.ROOMIFY_PROBE_TRUST)
  writeFileSync(
    join(home, "config.toml"),
    "[projects." + JSON.stringify(project) + ']\ntrust_level = "trusted"\n',
  );
const configFile = join(home, "config.toml");
const fixture = () =>
  existsSync(configFile) ? readFileSync(configFile, "utf8") : null;
const initial = fixture();
const processChild = spawn(
  exe,
  [
    "-c",
    'cli_auth_credentials_store="keyring"',
    "app-server",
    ...(process.env.ROOMIFY_PROBE_MXC ? ["-c", 'windows.sandbox="mxc"'] : []),
  ],
  {
    cwd: project,
    env: { ...process.env, CODEX_HOME: home },
    stdio: ["pipe", "pipe", "ignore"],
  },
);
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
      clientInfo: { name: "roomify", version: "0.4.0-validation.2" },
      capabilities: { experimentalApi: true },
    },
  });
  assert(init.result);
  send({ method: "initialized", params: {} });
  const readiness = await call({
    id: 9,
    method: "windowsSandbox/readiness",
    params: {},
  });
  console.log(
    "readiness",
    [
      "ready",
      "notConfigured",
      "updateRequired",
      "notReady",
      "unsupported",
    ].find((v) => v === readiness.result?.status) ?? "unknown",
  );
  for (const [i, mode] of ["read-only", "workspace-write"].entries()) {
    const policy =
      process.env.ROOMIFY_PROBE_FULL && i === 1 ? "never" : "untrusted";
    const response = await call({
      id: i + 2,
      method: "thread/start",
      params: {
        // No cwd override. Codex may auto-trust a project when it is supplied.
        ephemeral: i === 0,
        developerInstructions: "",
        approvalPolicy: policy,
        approvalsReviewer: "user",
        sandbox: mode,
      },
    });
    assert(response.result, "thread/start failed");
    const r = response.result;
    assert.equal(r.cwd, project, "unexpected cwd");
    assert.ok(initial === fixture(), "profile changed without consent");
    console.log("isolated config unchanged");
    assert.equal(r.approvalPolicy, policy);
    assert.equal(r.approvalsReviewer, "user");
    assert.equal(r.sandbox.networkAccess, false);
    if (i === 0) assert.equal(r.sandbox.type, "readOnly");
    if (i === 1 && process.env.ROOMIFY_PROBE_MXC)
      assert.equal(r.sandbox.type, "workspaceWrite");
    console.log(
      JSON.stringify({
        mode,
        policyOK: r.approvalPolicy === policy,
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
