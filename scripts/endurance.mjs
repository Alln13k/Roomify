import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage({
    viewport: { width: 1220, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.name));
  await page.addInitScript(fixture, { theme: "Nuit", count: 5 });
  await page.addInitScript(() => {
    // Install after both init scripts, before application startup.
    const install = () => {
      const api = window.__TAURI_INTERNALS__;
      const base = api.invoke;
      api.invoke = async (cmd, args) => {
        const action = args?.action;
        if (
          cmd === "workspace" &&
          ["history", "earlier"].includes(action.kind)
        ) {
          const end = action.before ?? 2001;
          if (end === 1) return [];
          return Array.from({ length: 50 }, (_, i) => {
            const messageId = end - 50 + i;
            return {
              messageId,
              role: i % 2 ? "assistant" : "user",
              body: "Message-" + messageId + " **exemple**",
              account: "Test",
              provider: "Codex",
            };
          });
        }
        return base(cmd, args);
      };
    };
    document.addEventListener("DOMContentLoaded", install, { once: true });
  });
  await page.goto("http://127.0.0.1:4173");
  await page.getByText("Compris", { exact: true }).click();
  await page
    .getByText(/^Roomify ·/)
    .first()
    .click();
  await page
    .getByText(/^Navigation ·/)
    .first()
    .click();
  const list = page.locator(".messages");
  const more = page.getByText("Charger les messages précédents");
  for (let n = 1; n < 40; n++) {
    await more.click();
    await page.waitForFunction(
      (count) =>
        document.querySelectorAll(".messages > div[style]").length >= count,
      (n + 1) * 50,
    );
  }
  await more.click();
  await more.waitFor({ state: "detached" });
  const start = Date.now();
  const duration = Number(process.env.SECONDS_TO_TEST ?? 7200) * 1000;
  const session = await page.context().newCDPSession(page);
  let peak = 0,
    cycles = 0;
  console.log(browser.version(), "2000 messages");
  do {
    for (const bottom of [true, false]) {
      await list.evaluate((el, end) => {
        el.scrollTop = end ? el.scrollHeight : 0;
      }, bottom);
      await list
        .getByText(bottom ? /Message-2000\b/ : /Message-1\b/)
        .first()
        .waitFor();
      await page.waitForFunction(
        () => document.querySelectorAll(".messages article").length < 100,
      );
      peak = Math.max(peak, await list.locator("article").count());
    }
    if (cycles++ % 25 === 0) {
      await session.send("HeapProfiler.collectGarbage");
      console.log(
        cycles,
        Date.now() - start,
        (await session.send("Runtime.getHeapUsage")).usedSize,
      );
    }
    assert.deepEqual(errors, []);
  } while (Date.now() - start < duration);
  console.log({ cycles, peak, elapsed: Date.now() - start });
} finally {
  await browser.close();
}
