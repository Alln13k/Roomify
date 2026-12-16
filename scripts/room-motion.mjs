import { fixture } from "./fixture.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import assert from "node:assert/strict";
const dir = "docs/ui-v1.5/motion";
await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const p = await browser.newPage({
    viewport: { width: 2000, height: 1400 },
    reducedMotion: "no-preference",
  });
  p.setDefaultTimeout(12000);
  function testChannel() {
    localStorage.setItem(
      "roomify.display.v1",
      JSON.stringify({ state: { level: "Élevée", reduce: false }, version: 0 }),
    );
    const api = window.__TAURI_INTERNALS__,
      base = api.invoke;
    api.transformCallback = () => 1;
    api.invoke = async (cmd, args) => {
      if (cmd === "start_room") {
        window.deliver = args.events.onmessage;
        return new Promise(() => {});
      }
      const data = await base(cmd, args);
      if (cmd === "list_providers") data[0].capabilities.teamPlan = true;
      return data;
    };
  }
  await p.addInitScript({
    content:
      "(" +
      fixture.toString() +
      ')({theme:"Black",count:5});(' +
      testChannel.toString() +
      ")()",
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator('.app[data-level="Élevée"][data-still="false"]').waitFor();
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  for (const name of ["Compris", "Roomify", "Petite équipe"]) await click(name);
  await p.getByLabel("Objectif commun").fill("Revue de test sans connexion");
  for (let i = 3; i < 8; i++) await click("Ajouter");
  await click("Lancer");
  await p.waitForFunction(() => window.deliver !== undefined);
  await p.locator(".teamWheel").scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  const c = await p.context().newCDPSession(p);
  const stats = { Paint: 0, Layout: 0 };
  c.on("Tracing.dataCollected", ({ value }) => {
    for (const e of value)
      if (e.ph === "X" && Object.hasOwn(stats, e.name)) stats[e.name]++;
  });
  await c.send("Tracing.start", {
    categories: "devtools.timeline",
    transferMode: "ReportEvents",
  });
  const times = await p.evaluate(async () => {
    window.pulses = [];
    const active = new Map();
    function record(e) {
      if (e.animationName !== "teamDelivery") return;
      active.set(e.target, e.target.getAnimations()[0]);
      if (active.size === 6) {
        window.pulses = [...active.values()];
        document.removeEventListener("animationstart", record);
      }
    }
    document.addEventListener("animationstart", record);
    const frames = [];
    let last;
    await new Promise((resolve) => {
      function tick(t) {
        if (last) frames.push(+(t - last).toFixed(2));
        else {
          window.deliver({
            phase: "done",
            index: 0,
            slot: 0,
            text: "Plan de test",
          });
          for (let i = 1; i <= 6; i++)
            window.deliver({
              phase: "running",
              index: i,
              slot: i,
              from: [0],
              prompt: "Test de charge visuelle",
            });
        }
        last = t;
        if (frames.reduce((a, b) => a + b, 0) < 600)
          requestAnimationFrame(tick);
        else resolve();
      }
      requestAnimationFrame(tick);
    });
    return frames;
  });
  const complete = once(c, "Tracing.tracingComplete");
  await c.send("Tracing.end");
  await complete;
  assert.equal(await p.locator(".teamNode").count(), 8);
  assert.equal(await p.locator(".teamPulse").count(), 6);
  await p.waitForFunction(() => window.pulses.length === 6);
  const frames = [];
  for (let ms = 0; ms <= 400; ms += 16) {
    await p.evaluate((t) => {
      if (window.pulses.length !== 6)
        throw Error("Six animations CSS attendues");
      for (const effect of window.pulses) {
        effect.effect.updateTiming({ fill: "both" });
        effect.pause();
        effect.currentTime = t;
      }
    }, ms);
    frames.push(
      (await p.locator(".teamWheel").screenshot()).toString("base64"),
    );
  }
  const png = await p.evaluate(async (images) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1500;
    canvas.height = 1740;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, 1500, 1740);
    ctx.fillStyle = "white";
    ctx.font = "14px sans-serif";
    for (const [i, src] of images.entries()) {
      const im = new Image();
      im.src = "data:image/png;base64," + src;
      await im.decode();
      const x = (i % 5) * 300,
        y = Math.floor(i / 5) * 290;
      ctx.drawImage(im, x, y, 298, 265);
      ctx.fillText(i * 16 + " ms", x + 6, y + 282);
    }
    return canvas.toDataURL().split(",")[1];
  }, frames);
  await writeFile(dir + "/room.png", Buffer.from(png, "base64"));
  const report = {
    chromium: browser.version(),
    profile: "Élevée",
    fixture: "8 agents, 6 transmissions simulées, 2000 × 1400, Black",
    ...stats,
    times,
    fps: (1000 * times.length) / times.reduce((a, b) => a + b, 0),
    over: times.filter((t) => t > 16.7).length,
  };
  console.log(report);
  await writeFile(dir + "/room.json", JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser.close();
  await server.close();
}
