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
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("pageerror", (e) => console.log(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 200));
      });
      await page.addInitScript(() => {
        const long = "Interface";
        const range = Array.from({ length: 4 }, (_, i) => i);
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
          transformCallback: () => 1,
          metadata: { currentWindow: { label: "main" } },
          invoke: async (cmd, args) => {
            if (cmd === "discover_provider_tools")
              return [{ id: "tool", path: "C:\\Test\\codex.exe" }];
            if (cmd === "tool_update")
              return {
                method: "Npm",
                policy: "never",
                installed: "0.173.0",
                minimum: "0.173.0",
                tested: "0.177.4",
                latest: "0.177.4",
                newer: true,
              };
            if (cmd === "attachment")
              return [
                {
                  name: "exemple.txt",
                  id: "ticket",
                  size: 12,
                  image: false,
                  preview: "Aperçu local",
                },
              ];
            if (cmd === "ask") {
              window.answers = [];
              args.events.onmessage({
                diff: "diff --git a/main.ts b/main.ts\n-old\n+new",
                output: "npm test · 30 tests réussis",
              });
              return new Promise((done) => {
                window.done = done;
                args.events.onmessage({
                  approval: "ticket",
                  action: "commandExecution",
                  sandbox: "read-only",
                  policy: "untrusted",
                  info: {
                    commande: "Rename-Item notes.txt archive.txt",
                    dossier: "C:\\Studio",
                    motif: "Renommer le document",
                  },
                });
              });
            }
            if (cmd === "control") {
              window.answers.push(args.accept);
              window.done();
              return;
            }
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
                    toolDetection: true,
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
                efforts: { exemple: ["low", "high"] },
                images: ["exemple"],
              };
            if (cmd === "workspace") {
              const { kind, id } = args.action;
              if (kind === "limits") return { confirmTokens: 16384 };
              if (kind === "history")
                return [
                  {
                    role: "user",
                    body: "Comment conserver la sélection du projet ?".repeat(
                      90,
                    ),
                  },
                  {
                    role: "assistant",
                    body:
                      "### Vérification du module\n\nLa navigation conserve la sélection du projet.\n\n~~~text\n" +
                      "const project = projects.find(p => p.id === selected)".repeat(
                        50,
                      ) +
                      "\n~~~",
                    created: "2026-12-10 15:04:00",
                  },
                ];
              if (kind === "preview")
                return { files: 1, bytes: 1024, tokens: 256, threshold: 16384 };
              return { ...data, selected: id };
            }
            if (cmd === "plugin:updater|check")
              return window.offer
                ? {
                    rid: 1,
                    version: "0.4.0",
                    body: "Exemple de mise à jour simulée",
                  }
                : null;
            throw Error("Commande de test inattendue");
          },
        };
      });
      const before = !!process.env.BASELINE;
      const hit = (t) => page.getByText(t, { exact: true }).first().click();
      const key = (k) => page.keyboard.press(k);
      const esc = () => key("Escape");
      const snap = async (name) => {
        await page.evaluate(() => document.fonts.ready);
        const { width: w } = page.viewportSize();
        const problems = await page.evaluate(() => {
          let failures = [];
          for (const el of document.querySelectorAll(
            "dialog[open] h2,dialog[open] label,dialog[open] button,dialog[open] header,dialog[open] .dialogBody,main,.composer,.thread,.rail,footer",
          )) {
            const r = el.getBoundingClientRect();
            if (el.matches("h2") && r.width < 120)
              failures.push([
                "title",
                r.width,
                r.height,
                el.nextElementSibling?.clientWidth,
              ]);
            if (!r.width) continue;
            if (
              el.scrollWidth > el.clientWidth + 2 ||
              r.right > innerWidth + 1 ||
              r.left < 0 ||
              (el.matches("h2") &&
                r.height > parseFloat(getComputedStyle(el).lineHeight) * 2.1) ||
              (el.matches("label") && r.width < 64)
            )
              failures.push([el.tagName, el.className, r.width, r.height]);
          }
          return failures;
        });
        console.log(name, w, scale, JSON.stringify(problems));
        if (!before) assert.deepEqual([...errors, ...problems], []);
        await page.screenshot({
          path:
            root + "/" + theme + "-" + name + "-" + w + "-" + scale + ".jpg",
          quality: 76,
        });
      };
      const modal = async (name) => {
        await page.locator("dialog[open]").last().waitFor();
        await snap(name);
        await esc();
      };
      for (const [width, height] of [
        [960, 600],
        [1024, 640],
        [1280, 800],
        [1600, 900],
        [1920, 1080],
      ]) {
        await page.setViewportSize({ width, height });
        await page.addInitScript(() => localStorage.clear());
        await page.goto("http://127.0.0.1:" + (before ? 4211 : 4173));
        await page.getByText("Aucun projet ouvert").waitFor();
        await snap("vide");
        if (await page.locator(".app[data-mini=true]").count())
          await page.getByLabel("Rail latéral", { exact: true }).click();
        await page
          .getByText(/^Roomify ·/)
          .first()
          .click();
        await page.getByText("Modifier le projet", { exact: true }).waitFor();
        await snap("projet");
        for (const [k, n] of [
          ["e", "modifier"],
          ["Delete", "retirer"],
          ["n", "nouveau"],
          ["p", "projets"],
          ["/", "aide"],
          ["k", "palette"],
        ]) {
          await key("Control+" + k);
          await modal(n);
        }
        await page
          .getByText(/^Navigation ·/)
          .first()
          .click();
        await page.getByLabel("Message", { exact: true }).waitFor();
        await snap("fil");
        if (!before) {
          await page.getByLabel("Compte", { exact: true }).click();
          await snap("choix-compte");
          await esc();
          await page.getByLabel("Modèle de cette conversation").click();
          await snap("choix-modele");
          await page
            .getByRole("option", { name: "exemple", exact: true })
            .click();
          await page.getByLabel("Réflexion", { exact: true }).click();
          await snap("effort");
          await key("ArrowDown");
          await key("Enter");
          await page.getByLabel("Joindre des documents ou images").click();
          await page
            .getByText(/^exemple.txt ·/)
            .first()
            .click();
          await modal("apercu");
          await page.getByLabel("Retirer exemple.txt").click();
        }

        for (const [k, n] of [
          ["r", "renommer"],
          ["Backspace", "supprimer"],
        ]) {
          await key("Control+" + k);
          await modal(n);
        }
        await page
          .getByLabel("Message", { exact: true })
          .fill("Renommer les notes");
        await hit("Envoyer");
        await modal("autorisation");
        await page.getByTitle("Fichiers, commandes et contexte").click();
        for (const [k, n] of [
          ["Fichiers modifiés", "diff"],
          ["Sortie des commandes", "sortie"],
          ["Pièces jointes", "contexte"],
          ["Informations", "details"],
        ]) {
          await page.getByTitle(k, { exact: true }).first().click();
          await snap(n);
        }
        await page.locator(".identity").click();
        await modal("profils");
        await key("Control+1");
        await page.locator(".account").first().waitFor();
        await snap("comptes");
        await page.locator(".account>.rmx-glasscard").first().click();
        await modal("fiche");
        for (const [k, n] of [
          ["Renommer", "nom"],
          ["Déconnecter", "deconnexion"],
          ["Supprimer", "suppression"],
        ]) {
          const action = page.locator(".actions").first();
          if (!(await action.evaluate((e) => e.open)))
            await action.locator("summary").click();
          await snap("menu");
          await action.getByText(k, { exact: true }).click();
          await modal(n);
        }
        await hit("Reconnecter");
        await modal("connexion");
        await hit("Ajouter un compte");
        await snap("catalogue");
        await hit("Chercher l’outil");
        await modal("outil");
        await hit("Choisir");
        await modal("assistant");
        await hit("Paramètres");
        await snap("parametres");
        if (!before) {
          for (const theme of ["Nuit", "Ciel", "Windows"]) {
            await page
              .getByRole("button", { name: theme, exact: true })
              .click();
            await snap(theme);
          }
          await hit("Mettre à jour maintenant");
          await modal("mise-a-jour-outil");
          await page.getByLabel("Autorisations", { exact: true }).click();
          await snap("politiques");
          await page
            .getByRole("option", { name: "Automatique", exact: true })
            .click();
          await page.getByText("Conversation", { exact: true }).first().click();
          await page.getByLabel("Mode", { exact: true }).click();
          await page.getByRole("option", { name: "Build" }).click();
          await modal("build");
          await hit("Paramètres");
        }
        await hit("Rechercher des mises à jour");
        await page.locator(".toast").waitFor();
        await snap("toast");
        await page.evaluate(() => (window.offer = true));
        await hit("Rechercher des mises à jour");
        await modal("mise-a-jour");
      }
      await page.close();
    }
} finally {
  await browser.close();
}
