import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";
import { readdir, stat } from "node:fs/promises";
const sizes = await Promise.all(
  (await readdir("dist/assets")).map((f) => stat("dist/assets/" + f)),
);
console.log(
  "assets",
  sizes.reduce((n, f) => n + f.size, 0),
);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  console.log(browser.version());
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage({
      viewport: { width: 1220, height: 900 },
      reducedMotion: "reduce",
    });
    function history() {
      const api = window.__TAURI_INTERNALS__,
        base = api.invoke;
      api.invoke = async (cmd, args) => {
        if (cmd === "workspace" && args.action.kind === "history") {
          const data = Array.from({ length: 200 }, (_, i) => ({
            role: i % 2 ? "assistant" : "user",
            account: "Atelier",
            provider: "Codex",
            created: "2026-12-10 15:04:00",
            body: "Message **" + i + "** · navigation et projet.",
          }));
          window.start = performance.now();
          return data;
        }
        return base(cmd, args);
      };
      const observer = new MutationObserver(() => {
        if (
          window.start &&
          document.querySelectorAll(".messages article").length === 200
        ) {
          observer.disconnect();
          requestAnimationFrame(() =>
            requestAnimationFrame(
              () => (window.elapsed = performance.now() - window.start),
            ),
          );
        }
      });
      observer.observe(document, { subtree: true, childList: true });
    }
    await page.addInitScript({
      content:
        "(" +
        fixture.toString() +
        ')({theme:"Nuit",count:5});(' +
        history.toString() +
        ")()",
    });
    await page.goto("http://127.0.0.1:4174");
    await page.getByText("Compris", { exact: true }).click();
    await page
      .getByText(/^Roomify ·/)
      .first()
      .click();
    await page
      .getByText(/^Navigation ·/)
      .first()
      .click();
    await page.waitForFunction(() => window.elapsed > 0);
    console.log("200 messages ms", await page.evaluate(() => window.elapsed));
    await page.close();
  }
} finally {
  await browser.close();
}
