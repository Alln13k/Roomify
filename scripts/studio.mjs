import { fixture } from "./fixture.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const root = process.env.CAPTURES || "docs/design/captures";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const theme of ["Nuit", "Black", "Ciel", "Personnalisé", "Windows"])
    for (const width of [840, 1220, 2000]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      function scenario() {
        const base = window.__TAURI_INTERNALS__.invoke;
        window.__TAURI_INTERNALS__.transformCallback = () => 1;
        window.__TAURI_INTERNALS__.invoke = async (cmd, args) => {
          if (cmd === "list_accounts" && window.loading)
            return new Promise((resolve) => {
              window.finish = () => resolve(base(cmd, args));
            });
          if (cmd === "list_accounts" && window.fail) throw Error("offline");
          if (cmd === "workspace" && args.action.kind === "transfer")
            return {
              summary: "Conserver la sélection dans la barre latérale.",
              threshold: 16384,
            };
          if (cmd === "ask")
            return new Promise((done) => {
              window.done = done;
              args.events.onmessage({
                approval: "ticket",
                action: "commandExecution",
                sandbox: "read-only",
                policy: "untrusted",
                info: { commande: "Get-ChildItem", dossier: "C:\\Studio" },
              });
            });
          if (cmd === "control") {
            window.answer = args.accept;
            window.done();
            return;
          }
          const data = await base(cmd, args);
          if (cmd === "list_providers")
            data.push(
              ...[
                "Claude Code",
                "Gemini",
                "OpenCode",
                "Cursor",
                "Personnalisé",
              ].map((name, i) => ({
                id: [
                  "anthropic.claude-code",
                  "google.gemini",
                  "opencode.cli",
                  "cursor.agent",
                  "custom.provider",
                ][i],
                name,
                description: "Fournisseur externe · " + "LongNom".repeat(12),
                available: false,
                availability: "unavailable",
                capabilities: {},
              })),
            );
          if (cmd === "workspace" && data?.chats) data.chats[0].owner = "0";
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
      }
      await page.addInitScript({
        content:
          "(" +
          fixture.toString() +
          ")(" +
          JSON.stringify({ theme, count: 5 }) +
          ");(" +
          scenario.toString() +
          ")()",
      });
      async function shot(name) {
        await page.evaluate(() => document.fonts.ready);
        const faults = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              "body,.title,.app,.page,.account,.messages,.composer,.chat,.stage,.desk,.dialogBody,.rail,.row,.filters,.preferences,.themePick,.treeScroll,.catalog .tile,.catalog .tile p,.choices [role=option]",
            ),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
            .map((e) => [
              e.className,
              e.parentElement.className,
              e.textContent.slice(0, 40),
              e.scrollWidth - e.clientWidth,
            ]),
        );
        assert.ok(
          await page.evaluate(() =>
            [...document.querySelectorAll(".choices:popover-open")].every(
              (e) => {
                const r = e.getBoundingClientRect();
                return (
                  r.left >= 0 &&
                  r.top >= 0 &&
                  r.right <= innerWidth + 1 &&
                  r.bottom <= innerHeight + 1
                );
              },
            ),
          ),
          name + " menu",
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
      await page.goto(process.env.STUDIO_URL ?? "http://127.0.0.1:4173");
      await click("Compris");
      await page.getByText("Aucun projet ouvert").waitFor();
      const ratios = await page.locator(".app").evaluate((el) => {
        const style = getComputedStyle(el);
        function lum(key) {
          const channels = style
            .getPropertyValue("--" + key)
            .trim()
            .slice(1)
            .replace(/^([a-f0-9])([a-f0-9])([a-f0-9])$/i, "$1$1$2$2$3$3")
            .match(/../g)
            .map((x) => parseInt(x, 16) / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            );
          return (
            0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
          );
        }
        return ["fg", "muted", "accent", "bad", "good", "warn"].flatMap((f) =>
          ["base", "raised", "rail"].map((b) => {
            const x = lum(f),
              y = lum(b);
            return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
          }),
        );
      });
      assert.ok(Math.min(...ratios) >= 4.5, theme + " " + ratios);
      console.log(theme, width, "contrast min", Math.min(...ratios));
      assert.equal(
        await page.locator(".app").getAttribute("data-still"),
        "true",
      );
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
      await page.getByRole("option", { name: /^Compte 1/ }).click();
      await page
        .getByText("Résumé modifiable", { exact: false })
        .first()
        .waitFor();
      await shot("bascule");
      await page.keyboard.press("Escape");
      await page
        .getByLabel("Message", { exact: true })
        .fill("Liste les fichiers du projet.");
      await click("Envoyer");
      await page.locator("dialog").waitFor();
      await shot("autorisation");
      await page.keyboard.press("Escape");
      assert.equal(await page.evaluate(() => window.answer), false);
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
