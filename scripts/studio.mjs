import { fixture } from "./fixture.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const root = process.env.CAPTURES || "docs/design/captures";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const theme of ["Nuit", "Black", "Ciel", "Personnalisé"])
    for (const width of [840, 1220, 2000]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(fixture, { theme, count: 5 });
      await page.addInitScript(() => {
        const base = window.__TAURI_INTERNALS__.invoke;
        window.__TAURI_INTERNALS__.invoke = async (cmd, args) => {
          if (cmd === "list_accounts" && window.loading)
            return new Promise((resolve) => {
              window.finish = () => resolve(base(cmd, args));
            });
          if (cmd === "list_accounts" && window.fail) throw Error("offline");
          const data = await base(cmd, args);
          if (cmd === "workspace" && args.action.kind === "history") {
            for (const m of data)
              Object.assign(m, {
                account: "Atelier",
                provider: "Codex",
                mode: "Plan",
                model: "exemple",
              });
            data[1].activity = {
              status: "Génération terminée",
              entries: [
                {
                  kind: "Commande",
                  command: "npm test",
                  output: "Résultat de démonstration",
                  code: 0,
                  state: "Terminée",
                },
              ],
              diff: "diff --git a/main.ts b/main.ts\n-old\n+new",
            };
          }
          return data;
        };
      });
      async function shot(name) {
        await page.evaluate(() => document.fonts.ready);
        const faults = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              "body,.title,.app,.page,.account,.messages,.composer,.chat,.stage,.desk,.dialogBody,.rail,.row,.filters,.preferences,.themePick,.treeScroll",
            ),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
            .map((e) => [e.className, e.scrollWidth - e.clientWidth]),
        );
        await page.screenshot({
          path: root + "/" + theme + "-" + width + "-" + name + ".png",
          animations: "disabled",
        });
        assert.deepEqual(
          [...faults, ...errors],
          [],
          theme +
            " " +
            width +
            " " +
            name +
            " " +
            JSON.stringify([...faults, ...errors]),
        );
      }
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).first().click();
      await page.goto("http://127.0.0.1:4173");
      await click("Compris");
      await page.getByText("Aucun projet ouvert").waitFor();
      await shot("vide");
      if (await page.locator(".app[data-mini=true]").count())
        await click("Rail latéral");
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
      await shot("conversation");
      await page.getByRole("combobox", { name: "Compte", exact: true }).click();
      await page.locator(".choices").waitFor();
      await shot("menu");
      await page.keyboard.press("Escape");
      await page.getByTitle("Fichiers, commandes et contexte").click();
      await shot("inspecteur");
      await page.keyboard.press("Control+k");
      await page.locator("dialog").waitFor();
      await shot("palette");
      await page.keyboard.press("Escape");
      await page.evaluate(() => (window.loading = true));
      await page.keyboard.press("Control+1");
      await page.locator(".accounts .skeleton").first().waitFor();
      await shot("chargement");
      await page.evaluate(() => {
        window.loading = false;
        window.finish();
      });
      await page
        .locator(".accounts .skeleton")
        .first()
        .waitFor({ state: "hidden" });
      assert.equal(await page.locator(".account").count(), 5);
      await shot("comptes");
      await click("Ajouter un compte");
      await page.locator("dialog.catalog").waitFor();
      await shot("catalogue");
      await click("Choisir");
      await page.locator("dialog input").first().waitFor();
      await shot("assistant");
      await page.keyboard.press("Escape");
      await click("Paramètres");
      await page.getByRole("combobox", { name: "Thème" }).waitFor();
      await shot("parametres");
      await page.evaluate(() => (window.fail = true));
      await page.keyboard.press("Control+1");
      await page.locator(".accounts [role=alert]").first().waitFor();
      await shot("erreur");
      console.log(theme, width);
      await page.close();
    }
} finally {
  await browser.close();
}
