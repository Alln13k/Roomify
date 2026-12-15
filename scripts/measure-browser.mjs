import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  console.log(browser.version(), process.platform, process.arch);
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage({
      viewport: { width: 1220, height: 900 },
      reducedMotion: "no-preference",
    });
    await page.addInitScript(fixture, { theme: "Black", count: 5 });
    await page.goto(process.env.STUDIO_URL ?? "http://127.0.0.1:4174");
    await page.getByText("Compris", { exact: true }).click();
    await page.getByText("Aucun projet ouvert").waitFor();
    await page.locator(".glassOrb").first().waitFor();
    const metrics = await page.evaluate(async () => {
      const fcp = performance.getEntriesByName("first-contentful-paint")[0]
        ?.startTime;
      const frames = [];
      let last = await new Promise((r) => requestAnimationFrame(r));
      for (let k = 0; k < 120; k++) {
        const now = await new Promise((r) => requestAnimationFrame(r));
        frames.push(now - last);
        last = now;
      }
      frames.sort((a, b) => a - b);
      return { fcp, p50: frames[59], p95: frames[113] };
    });
    const cdp = await page.context().newCDPSession(page);
    const { usedSize } = await cdp.send("Runtime.getHeapUsage");
    console.log(JSON.stringify({ ...metrics, usedSize }));
    await page.close();
  }
} finally {
  await browser.close();
}
