// Chromium integration test with test-only account and IPC fixtures.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";
const root = process.env.CAPTURES ?? "docs/design/captures/room";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const errors = [];
const measure = process.env.ROOM_PERF === "1";
async function benchmark(page) {
  // IPC test only. One complete, serial review by eight agents on a shared account.
  const metrics = await page.evaluate(async () => {
    const samples = [];
    let last = 0;
    let frame;
    function observe(now) {
      if (last) samples.push(now - last);
      last = now;
      frame = requestAnimationFrame(observe);
    }
    const emit = window.roomTest;
    const wait = () => new Promise((resolve) => setTimeout(resolve, 300));
    frame = requestAnimationFrame(observe);
    try {
      for (let index = 0; index < 8; index++) {
        const from =
          index === 0 ? [] : index === 7 ? [0, 1, 2, 3, 4, 5, 6] : [0];
        emit({
          phase: "running",
          index,
          slot: index,
          prompt: JSON.stringify({ from }),
          from,
        });
        await wait();
        emit({
          phase: "done",
          index,
          slot: index,
          text: "Contribution de test ".repeat(120),
          model: "modèle de test",
        });
        await wait();
      }
      const elapsed = samples.reduce((sum, n) => sum + n, 0);
      samples.sort((a, b) => a - b);
      return {
        elapsed,
        frames: samples.length,
        fps: (1000 * samples.length) / elapsed,
        p95: samples[Math.floor(samples.length * 0.95)],
        over50: samples.filter((n) => n > 50).length,
        agents: document.querySelectorAll(".teamNode").length,
      };
    } finally {
      cancelAnimationFrame(frame);
    }
  });
  assert.equal(metrics.agents, 8);
  assert(metrics.frames > 0);
  console.log(JSON.stringify(metrics));
}
try {
  for (const theme of ["Black", "Nuit", "Ciel", "Personnalisé", "Windows"]) {
    const page = await browser.newPage({
      viewport: { width: 1220, height: 1000 },
      reducedMotion: measure ? "no-preference" : "reduce",
    });
    page.setDefaultTimeout(5000);
    page.on("pageerror", (e) => errors.push(e.message));
    function scenario() {
      const api = window.__TAURI_INTERNALS__;
      const run = api.invoke;
      api.transformCallback = () => 1;
      api.invoke = async (cmd, args) => {
        if (cmd === "start_room") {
          if (window.fail) throw "offline";
          window.mission = args.mission;
          window.roomTest = args.events.onmessage;
          return new Promise((resolve, reject) => {
            window.cancel = () => reject("stopped");
          });
        }
        if (cmd === "stop_room") return window.cancel();
        const v = await run(cmd, args);
        if (cmd === "list_providers") v[0].capabilities.teamPlan = true;
        return v;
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
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    async function capture(label) {
      for (const width of [840, 1220, 2000]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            ),
        );
        const issues = await page.evaluate(() => {
          const issues = [];
          const nodes = [...document.querySelectorAll(".teamNode")].map((b) =>
            b.getBoundingClientRect(),
          );
          for (const [i, a] of nodes.entries())
            for (const b of nodes.slice(i + 1)) {
              if (
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
              )
                issues.push("overlap " + i);
            }
          for (const el of document.querySelectorAll(
            ".roomPage,.teamNode,.roomPanel,.teamView,.title",
          )) {
            if (el.scrollWidth > el.clientWidth + 2)
              issues.push(
                el.className + " overflow " + (el.scrollWidth - el.clientWidth),
              );
          }
          return issues;
        });
        assert.deepEqual(
          issues,
          [],
          theme + " " + label + " " + width + " " + JSON.stringify(issues),
        );
        await page.screenshot({
          path: root + "/" + theme + "-" + width + "-" + label + ".png",
          animations: "disabled",
        });
      }
    }
    await page.goto(process.env.STUDIO_URL ?? "http://localhost:4215");
    await click("Compris");
    await click("Roomify");
    await page.getByText("Réunir une équipe").waitFor();
    await capture("vide");
    await click("Créer un agent");
    await capture("1");
    page.on("dialog", (d) => d.accept());
    await click("Retirer");
    await click("Petite équipe");
    await page
      .getByLabel("Objectif commun")
      .fill(
        "Évaluer les risques d’une migration de données et proposer un plan de test.",
      );
    await capture("3");
    await click("Liste");
    assert.equal(await page.locator(".teamGrid .teamNode").count(), 3);
    await click("Roue");
    await click("Dupliquer");
    await click("Ajouter");
    await capture("5");
    for (let i = 0; i < 3; i++) await click("Ajouter");
    await page
      .getByLabel("Nom", { exact: true })
      .fill("Ingénierie et intégration des systèmes distribués");
    await capture("8");
    await click("Lancer");
    await page.getByText("En cours", { exact: false }).first().waitFor();
    assert.equal(await page.evaluate(() => window.mission.agents.length), 8);
    await capture("attente");
    if (measure) {
      await benchmark(page);
      await page.getByText("En cours · 8/8").waitFor();
    }
    await click("Arrêter la Room");
    await page.getByText("Exécution arrêtée.").waitFor();
    await capture("arret");
    if (measure) await click("Modifier l’équipe");
    await page.evaluate(() => (window.fail = true));
    await click("Lancer");
    await page.getByText("Revérifiez les comptes dans Comptes.").waitFor();
    await capture("erreur");
    await page.close();
    console.log(theme, "OK");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
