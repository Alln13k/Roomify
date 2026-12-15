// Only initialize ACP. Never send an authentication, session or model request.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
const entry = resolve(process.argv[2]);
for (let i = 0; i < 3; i++) {
  const cwd = mkdtempSync(join(tmpdir(), "roomify-gemini-"));
  const env = {
    HOME: cwd,
    USERPROFILE: cwd,
    APPDATA: cwd,
    LOCALAPPDATA: cwd,
    TMP: cwd,
    TEMP: cwd,
    GEMINI_CLI_HOME: cwd,
    GEMINI_FORCE_FILE_STORAGE: "true",
    GEMINI_FORCE_ENCRYPTED_FILE_STORAGE: "true",
  };
  for (const k of ["SystemRoot", "WINDIR", "ComSpec", "PATH", "PATHEXT"])
    if (process.env[k]) env[k] = process.env[k];
  const child = spawn(process.execPath, [entry, "--acp"], {
    env,
    cwd,
    stdio: ["pipe", "pipe", "ignore"],
    windowsHide: true,
  });
  const closed = new Promise((resolve) => child.once("close", resolve));
  const timer = setTimeout(() => child.kill(), 40000);
  try {
    child.stdin.on("error", () => {});
    child.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: 1, clientCapabilities: {} },
      }) + "\n",
    );
    let bytes = "";
    for await (const chunk of child.stdout) {
      bytes += chunk.toString();
      if (bytes.length > 65536) throw Error("Oversized handshake");
      if (bytes.includes("\n")) break;
    }
    let frame;
    try {
      frame = JSON.parse(bytes.split("\n")[0]);
    } catch {
      throw Error("Invalid or missing ACP response");
    }
    assert.ok(frame.id === 1 && frame.result?.protocolVersion === 1);
    const result = frame.result;
    assert.ok(
      result.agentInfo?.name === "gemini-cli" &&
        result.agentInfo.version === "0.73.0",
    );
    assert.ok(result.authMethods.some((m) => m.id === "oauth-personal"));
    assert.ok(result.agentCapabilities.loadSession);
    console.log(
      "Gemini 0.73.0 ACP v1, Google login advertised, session loading available, profile",
      i + 1,
    );
  } finally {
    child.stdin.end();
    await closed;
    clearTimeout(timer);
  }
}
