import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
  });
  await page.goto("http://127.0.0.1:4173");
  await page.getByText("Aucun projet ouvert").waitFor();
  const stats = await page.evaluate(async () => {
    const steps = [],
      start = performance.now();
    let then = start,
      present = 0,
      skyFrames = 0,
      dpr = 0;
    for (let i = 0; i < 130; i++) {
      await new Promise((done) => requestAnimationFrame(done));
      const sky = document.querySelector(".sky svg");
      if (
        sky?.clientWidth &&
        sky.getAnimations().some((a) => a.playState === "running")
      )
        skyFrames++;
      const el = document.querySelector(".crystal canvas");
      if (el) {
        present++;
        dpr = Math.max(dpr, el.width / el.clientWidth);
      }
      const now = performance.now();
      if (i > 19) steps.push(now - then);
      then = now;
    }
    return {
      canvasFrames: present,
      skyFrames,
      dpr,
      fps: Math.round((1000 * steps.length) / steps.reduce((a, b) => a + b)),
      p95: Math.round(steps.sort((a, b) => a - b)[104]),
    };
  });
  console.log("Cadence rAF Chromium, canevas observé", stats);
  assert(stats.dpr <= 1.51);
  assert(stats.skyFrames > 100, "ciel en mouvement");
  assert(stats.p95 < 50, "budget de fluidité du poste Chromium");
  await page.getByText("Paramètres", { exact: true }).click();
  for (const theme of ["Nuit", "Ciel", "Windows"]) {
    await page.getByRole("button", { name: theme, exact: true }).click();
    for (const accent of [
      "Glacier",
      "Jade",
      "Lavande",
      "Rose",
      "Ambre",
      "Lagune",
    ]) {
      await page.getByRole("button", { name: accent, exact: true }).click();
      const min = await page.evaluate(() => {
        const el = document.querySelector(".app");
        const styles = getComputedStyle(el);
        const probe = document.createElement("span");
        el.append(probe);
        const l = (key) => {
          probe.style.color = "var(--" + key + ")";
          return getComputedStyle(probe)
            .color.match(/[\d.]+/g)
            .slice(0, 3)
            .reduce((sum, n, i) => {
              const c = n / 255;
              return (
                sum +
                [0.2126, 0.7152, 0.0722][i] *
                  (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
              );
            }, 0.05);
        };
        const results = [];
        for (const text of ["fg", "muted", "good", "warn", "bad", "accent"])
          for (const bg of ["raised", "base", "rail", "hover"]) {
            if (!styles.getPropertyValue("--" + bg)) throw Error(bg);
            const a = l(text),
              b = l(bg);
            results.push(Math.max(a, b) / Math.min(a, b));
          }
        probe.remove();
        return Math.min(...results);
      });
      console.log(theme, accent, min.toFixed(2));
      assert(min >= 4.5);
    }
  }
} finally {
  await browser.close();
}
