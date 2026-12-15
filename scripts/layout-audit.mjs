import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";
import assert from "node:assert/strict";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
let checks = 0;
const failures = [];
try {
  console.log(browser.version());
  for (const theme of ["Ciel", "Nuit", "Black", "Personnalisé", "Windows"]) {
    for (const language of ["fr", "en"]) {
      for (const scale of [1, 1.25, 1.5]) {
        const page = await browser.newPage({
          deviceScaleFactor: scale,
          viewport: { width: 960, height: 600 },
          reducedMotion: "reduce",
        });
        page.setDefaultTimeout(12000);
        page.on("pageerror", (error) =>
          failures.push([theme, language, scale, error.name]),
        );
        await page.addInitScript(fixture, { theme, count: 55 });
        await page.addInitScript(
          (lang) => localStorage.setItem("roomify.language", lang),
          language,
        );
        await page.goto("http://127.0.0.1:4173");
        await page
          .getByText(language === "en" ? "Understood" : "Compris", {
            exact: true,
          })
          .click();
        const tabs = page.locator(".rmx-tabs").first().locator("button");
        for (const [width, height] of [
          [960, 600],
          [1220, 900],
          [1920, 1080],
        ]) {
          await page.setViewportSize({ width, height });
          for (let index = 0; index < 3; index++) {
            await tabs.nth(index).click();
            if (index === 1) await page.locator(".account").first().waitFor();
            if (index === 2) await page.locator(".settingsLayout").waitFor();
            await page.evaluate(() =>
              document.fonts.ready.then(
                () =>
                  new Promise((resolve) =>
                    requestAnimationFrame(() =>
                      requestAnimationFrame(() => resolve(true)),
                    ),
                  ),
              ),
            );
            const clipped = await page.evaluate(() =>
              Array.from(
                document.querySelectorAll(
                  "body,.title,.app,.page,.account,.messages,.composer,.chat,.stage,.desk,.settingsLayout,.preferences,.themePick,.treeScroll",
                ),
              )
                .filter(
                  (el) =>
                    el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2,
                )
                .map((el) => [el.className, el.scrollWidth - el.clientWidth]),
            );
            if (clipped.length)
              failures.push([theme, language, scale, width, index, clipped]);
            checks++;
          }
        }
        await page.close();
      }
      console.log(theme, language, checks, failures.length);
    }
  }
  console.log(JSON.stringify(failures.slice(0, 5)));
  assert.equal(checks, 270);
  assert.equal(failures.length, 0);
} finally {
  await browser.close();
}
