import { preview } from "vite";
import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";
import { mkdir, writeFile, mkdtemp, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const docs = "docs/ui-v1.5";
await mkdir(docs + "/motion", { recursive: true });
await mkdir("ui-results", { recursive: true });
const root = await mkdtemp("ui-results/verification-");
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const url = server.resolvedUrls.local[0];
async function suite(file) {
  const child = spawn(process.execPath, ["scripts/" + file + ".mjs"], {
    stdio: "inherit",
    env: { ...process.env, CAPTURES: root + "/" + file, STUDIO_URL: url },
  });
  const [code] = await once(child, "exit");
  assert.equal(code, 0, file);
  return (await readdir(root + "/" + file)).filter((x) => x.endsWith(".png"))
    .length;
}
async function motion(browser) {
  const page = await browser.newPage({
    viewport: { width: 1220, height: 900 },
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(8000);
  await page.addInitScript(fixture, { count: 5, theme: "Nuit" });
  const client = await page.context().newCDPSession(page);
  const counts = { Layout: 0, Paint: 0 };
  client.on("Tracing.dataCollected", ({ value }) => {
    for (const e of value)
      if (Object.hasOwn(counts, e.name) && e.ph === "X") counts[e.name]++;
  });
  async function reset() {
    await page.goto(url);
    await page.getByRole("button", { name: "Compris", exact: true }).click();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
  }
  await reset();
  await client.send("Tracing.start", {
    categories: "devtools.timeline",
    transferMode: "ReportEvents",
  });
  await page.evaluate(() => {
    window.samples = [];
    let last;
    function sample(t) {
      if (last) window.samples.push(t - last);
      last = t;
      window.frame = requestAnimationFrame(sample);
    }
    window.frame = requestAnimationFrame(sample);
  });
  await page.keyboard.press("Control+1");
  await page.locator(".account").first().waitFor();
  await page.waitForTimeout(500);
  const times = await page.evaluate(() => {
    cancelAnimationFrame(window.frame);
    return window.samples.map((x) => +x.toFixed(2));
  });
  const finished = once(client, "Tracing.tracingComplete");
  await client.send("Tracing.end");
  await finished;
  assert.ok(times.length > 1);
  await page.evaluate(() => localStorage.removeItem("roomify.terms"));
  await reset();
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector(".account")) return;
      window.effects = document
        .getAnimations()
        .filter((a) => a.animationName === "enterSurface");
      for (const a of window.effects) {
        a.pause();
        a.currentTime = 0;
      }
      if (window.effects.length) observer.disconnect();
    });
    observer.observe(document.body, { subtree: true, childList: true });
  });
  await page.keyboard.press("Control+1");
  await page.waitForFunction(() => window.effects?.length);
  const frames = [];
  for (let t = 0; t <= 256; t += 16) {
    await page.evaluate((ms) => {
      for (const a of window.effects) a.currentTime = ms;
    }, t);
    const bytes = await page.screenshot({
      path: root + "/frame-" + t + ".png",
    });
    frames.push(bytes.toString("base64"));
  }
  const sheet = await page.evaluate(async (list) => {
    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 1300;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "white";
    ctx.font = "14px sans-serif";
    for (const [i, src] of list.entries()) {
      const img = new Image();
      img.src = "data:image/png;base64," + src;
      await img.decode();
      const x = (i % 4) * 320,
        y = Math.floor(i / 4) * 260;
      ctx.drawImage(img, x, y, 318, 235);
      ctx.fillText(i * 16 + " ms", x + 8, y + 252);
    }
    return c.toDataURL().split(",")[1];
  }, frames);
  await writeFile(docs + "/motion/comptes.png", Buffer.from(sheet, "base64"));
  return [
    "Chromium " + browser.version() + " · 1220 × 900 · Nuit · IPC de test.",
    "Entrée Comptes au clavier. Trace Chromium sur la fenêtre de transition et 500 ms de stabilisation. Les événements Paint et Layout incluent le montage.",
    "Intervalles rAF (ms) : " + times.join(", ") + ".",
    times.filter((t) => t > 16.7).length +
      " sur " +
      times.length +
      " au-dessus de 16,7 ms. " +
      counts.Layout +
      " Layout et " +
      counts.Paint +
      " Paint.",
    "![Temps contrôlé par Web Animations, passage séparé](motion/comptes.png)",
    "Ces images ne mesurent pas la fluidité native. Sur Windows, comparer le même parcours dans WebView2 avec et sans réduction des animations, enregistrer la trace Performance, relever GPU, fréquence, échelle et profil. À valider par Allan.",
  ];
}
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  const lines = await motion(browser).finally(() => browser.close());
  if (process.argv.includes("--motion")) console.log(lines);
  else {
    const a = await suite("studio"),
      b = await suite("test-room");
    assert.equal(a, 195);
    assert.equal(b, 120);
    await writeFile(
      docs + "/verification.md",
      [
        "# Référence v1 · données de test",
        a +
          " vues Studio et " +
          b +
          " vues Room. 840, 1220 et 2000 px. Nuit, Black, Ciel, Personnalisé et Windows. Fichiers dans " +
          root +
          ".",
        ...lines,
      ].join("\n\n") + "\n",
    );
  }
} finally {
  await server.close();
}
