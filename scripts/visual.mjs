import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const root = process.env.CAPTURES || "dist/screens";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const theme of ["light", "dark"])
    for (const scale of [1, 1.25, 1.5]) {
      const page = await browser.newPage({
        deviceScaleFactor: scale,
        colorScheme: theme,
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(30000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("pageerror", (e) => console.log(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 200));
      });
      await page.addInitScript(() => {
        const long = "développement".repeat(12);
        const range = Array.from({ length: 200 }, (_, i) => i);
        const data = {
          projects: range.map((i) => ({
            id: "p" + i,
            name: i ? "Studio " + i : "Roomify · " + long,
            folder: "C:\\Studio",
            account: "0",
          })),
          chats: range.map((i) => ({
            id: "c" + i,
            title: i ? "Discussion " + i : "Navigation · " + long,
            project: "p0",
            owner: "0",
            context: ["src/index.ts"],
            model: "exemple",
            pinned: i < 2 ? 1 : 0,
          })),
        };
        window.isTauri = true;
        window.__TAURI_INTERNALS__ = {
          metadata: { currentWindow: { label: "main" } },
          invoke: async (cmd, args) => {
            if (cmd === "list_accounts")
              return range.map((i) => ({
                id: String(i),
                providerId: "openai.codex",
                displayName: i ? "Profil " + i : "Atelier " + long,
                lifecycle: "active",
                enabled: true,
                authMethod: "account",
              }));
            if (cmd === "list_providers")
              return [
                {
                  id: "openai.codex",
                  name: "OpenAI Codex",
                  available: true,
                  availability: "available",
                  capabilities: {
                    streaming: true,
                    status: true,
                    accountLogin: true,
                    quota: true,
                    logout: true,
                  },
                },
              ];
            if (cmd === "check_account_status")
              return {
                state: "connected",
                windows: [{ primary: true, remaining: 78, minutes: 300 }],
                models: ["exemple", long],
              };
            if (cmd === "workspace") {
              const { kind, id } = args.action;
              if (kind === "limits") return { confirmTokens: 16384 };
              if (kind === "history")
                return [
                  { role: "user", body: long.repeat(50) },
                  {
                    role: "assistant",
                    body:
                      "### Vérification du module\n\nLa navigation conserve la sélection du projet.\n\n~~~text\n" +
                      long.repeat(40) +
                      "\n~~~",
                    created: "2026-12-10 15:04:00",
                  },
                ];
              if (kind === "preview")
                return { files: 1, bytes: 1024, tokens: 256, threshold: 16384 };
              return { ...data, selected: id };
            }
            if (cmd === "plugin:updater|check") return null;
            throw Error("Commande de test inattendue");
          },
        };
      });
      await page.goto("http://127.0.0.1:4173");
      async function check(state) {
        await page.evaluate(() => document.fonts.ready);
        const faults = await page.evaluate(() => {
          const errors = [];
          for (const el of document.querySelectorAll(
            "body,.desk,.chat,.stage,.app,main,.rail,.row,.account,.page,.composer,.messages,.thread,.btn,.treeScroll,.dialogBody",
          )) {
            if (!el.clientWidth) continue;
            if (el.scrollWidth > el.clientWidth + 2)
              errors.push(
                el.className +
                  " déborde de " +
                  (el.scrollWidth - el.clientWidth),
              );
            if (el.matches(".row,.account,.chat,.stage,.app")) {
              const rects = [...el.children]
                .map((c) => c.getBoundingClientRect())
                .filter((r) => r.width && r.height);
              for (let i = 0; i < rects.length; i++)
                for (const r of rects.slice(i + 1)) {
                  const a = rects[i];
                  if (
                    Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 &&
                    Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1
                  )
                    errors.push(el.className + " chevauchement");
                }
            }
          }
          return [...new Set(errors)];
        });
        const w = page.viewportSize().width;

        await page.screenshot({
          path:
            root +
            "/" +
            theme +
            "-" +
            "long-" +
            state +
            "-" +
            w +
            "-" +
            scale +
            ".png",
        });
        assert.deepEqual(
          [...faults, ...errors],
          [],
          state + " " + w + " " + scale + " " + faults + " " + errors,
        );
      }
      for (const [width, height] of [
        [960, 600],
        [1024, 640],
        [1280, 800],
        [1600, 900],
        [1920, 1080],
      ]) {
        await page.setViewportSize({ width, height });
        await page.getByText("Aucun projet ouvert").waitFor();
        await check("vide");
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
        await check("conversation");
        await page.getByTitle("Fichiers, commandes et contexte").click();
        await check("panneau");
        await page.keyboard.press("Control+k");
        await page.locator("dialog").waitFor();
        await check("palette");
        await page.keyboard.press("Escape");
        await page.keyboard.press("Control+1");
        await page.locator(".account").first().waitFor();
        await check("comptes");
        await page.getByText("Paramètres", { exact: true }).click();
        await check("parametres");
        console.log(width, height, scale, "OK");
        await page.reload();
      }
      await page.close();
    }
} finally {
  await browser.close();
}
