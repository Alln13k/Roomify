import { fixture } from "./fixture.mjs";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const root = process.env.CAPTURES || "dist/screens";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const theme of ["Ciel", "Nuit", "Black"])
    for (const width of [840, 1220, 2000]) {
      const page = await browser.newPage({
        viewport: { width, height: 860 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(5000);
      page.on("pageerror", console.error);
      await page.addInitScript(fixture, { theme, count: 5 });
      await page.goto("http://127.0.0.1:4173");
      await page.getByRole("button", { name: "Compris", exact: true }).click();
      try {
        await page.getByText("Aucun projet ouvert").waitFor();

        if (await page.locator(".app[data-mini=true]").count())
          await page.getByLabel("Rail latéral", { exact: true }).click();
        await page
          .getByText(/^Roomify ·/)
          .first()
          .click();
        await page
          .getByText(/^Navigation ·/)
          .first()
          .click();
        await page
          .getByText(/estimation approximative/)
          .first()
          .waitFor();

        await page
          .getByRole("combobox", { name: "Compte", exact: true })
          .click();
        const menu = page.locator(".choices");
        await menu.waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: root + "/" + theme + "-" + width + ".png",
          animations: "disabled",
        });
        assert.equal(
          await page.locator(".app").getAttribute("data-theme"),
          theme,
        );
        assert.equal(await menu.locator(".optionName").count(), 5);
        const gauges = page.locator('.meter:not([data-level="unknown"]) span');
        assert.equal(await gauges.count(), 3);
        assert.ok(
          await gauges.evaluateAll((nodes) =>
            nodes.every(
              (el) =>
                el.clientWidth >= el.scrollWidth &&
                el.parentElement.clientWidth >= el.parentElement.scrollWidth &&
                el.textContent.includes("5 h · 100 %"),
            ),
          ),
        );
        assert.ok(
          await page
            .locator(".quotaFooter")
            .evaluate(
              (el) =>
                el.clientWidth >= el.scrollWidth &&
                el.textContent.includes("7 j"),
            ),
        );
        assert.ok(
          await menu.evaluate((el) => {
            const b = el.getBoundingClientRect();
            return (
              b.width >= 220 &&
              b.width <= 360 &&
              b.left >= 0 &&
              b.right <= innerWidth &&
              b.top >= 0 &&
              b.bottom <= innerHeight &&
              [...el.querySelectorAll(".optionName,.count,.grow small")].every(
                (n) => {
                  const r = document.createRange();
                  r.selectNodeContents(n);
                  return (
                    n.clientWidth > 55 &&
                    new Set([...r.getClientRects()].map((x) => x.y)).size ===
                      1 &&
                    (!n.matches("small") || n.scrollWidth <= n.clientWidth)
                  );
                },
              )
            );
          }),
        );
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Escape");
        assert.equal(await menu.count(), 0);
        if (theme === "Black" && width === 1220) {
          await page.getByText("Paramètres", { exact: true }).click();
          await page.getByRole("combobox", { name: "Thème" }).waitFor();
          await page.screenshot({
            path: root + "/Parametres.png",
            animations: "disabled",
          });
        }
        console.log(theme, width);
      } catch (e) {
        await page.screenshot({ path: root + "/failure.png" });
        throw e;
      }
      await page.close();
    }
} finally {
  await browser.close();
}
