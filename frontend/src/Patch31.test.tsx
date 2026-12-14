import { it, expect, vi, afterEach } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import "./i18n";
import { Conversation, ContextSettings } from "./Conversation";
import { remaining, useMetadata } from "./features/accounts/metadata";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  isTauri: () => false,
  invoke,
  Channel: class {},
}));
afterEach(cleanup);
it("isole le modèle par fil et utilise le catalogue du compte", async () => {
  useMetadata.setState({
    alpha: {
      models: ["m1", "m2"],
      windows: [],
      efforts: { m2: ["high", "low"] },
    },
    beta: { models: ["private"], windows: [] },
  });
  invoke.mockImplementation((cmd, arg) =>
    Promise.resolve(
      cmd === "ask" || arg.action.kind === "history"
        ? []
        : { files: 0, bytes: 0, tokens: 0, threshold: 99 },
    ),
  );
  const chat = (id: string) => (
    <Conversation id={id} accountId="alpha" ready refresh={() => {}} />
  );
  render(chat("first"));
  await screen.findByText(/estimation approximative/);
  expect(screen.queryByText("private")).toBeNull();
  fireEvent.click(screen.getByLabelText("Modèle de cette conversation"));
  fireEvent.click(screen.getByRole("option", { name: "m2" }));
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "bonjour" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  await vi.waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({
        options: {
          automatic: false,
          model: "m2",
          account: "alpha",
          effort: null,
          attachments: [],
        },
      }),
    ),
  );
  cleanup();
  render(chat("second"));
  expect(
    screen.getByLabelText("Modèle de cette conversation").textContent,
  ).toBe("Automatique");
  cleanup();
  render(chat("first"));
  expect(
    screen.getByLabelText("Modèle de cette conversation").textContent,
  ).toBe("m2");
});
it("retire le dernier seuil même si une ancienne préférence existe", async () => {
  invoke.mockResolvedValue({ files: 512, bytes: 2097152, confirmTokens: 99 });
  render(<ContextSettings />);
  expect(screen.queryAllByRole("spinbutton")).toHaveLength(0);
  expect(screen.queryByLabelText(/Confirmer/)).toBeNull();
  expect(screen.getByText(/par référence/)).toBeTruthy();
});
it("ne fabrique aucun quota", () => {
  expect(remaining()).toBe("Non disponible");
  expect(
    remaining({
      models: [],
      windows: [{ primary: true, remaining: 0, minutes: 300, reset: null }],
    }),
  ).toContain("0 % restants (5 h)");
});
it("limite l’effort au modèle et le mémorise pour ce fil", async () => {
  useMetadata.setState({
    eff: { models: ["demo"], efforts: { demo: ["high", "low"] }, windows: [] },
  });
  invoke.mockImplementation((_cmd, { action }) =>
    Promise.resolve(
      action.kind === "history" ? [] : { files: 0, bytes: 0, tokens: 0 },
    ),
  );
  const ui = (
    <Conversation id="reason" accountId="eff" ready refresh={() => {}} />
  );
  render(ui);
  fireEvent.click(screen.getByLabelText("Modèle de cette conversation"));
  fireEvent.click(screen.getByRole("option", { name: "demo" }));
  fireEvent.click(screen.getByLabelText("Réflexion"));
  expect(screen.getAllByRole("option").map((el) => el.textContent)).toEqual([
    "Par défaut du modèle",
    "high",
    "low",
  ]);
  fireEvent.click(screen.getByRole("option", { name: "high" }));
  cleanup();
  render(ui);
  expect(screen.getByLabelText("Réflexion").textContent).toBe("high");
  await screen.findByText(/estimation approximative/);
});
it("matérialise puis retire le ticket d’image déposé", async () => {
  const { listen } = await import("@tauri-apps/api/event");
  const register = vi.mocked(listen);
  Object.assign(window, { __TAURI_INTERNALS__: {} });
  invoke.mockImplementation((cmd, arg) =>
    Promise.resolve(
      cmd === "attachment"
        ? [
            {
              id: "ticket",
              size: 9,
              name: "image.png",
              preview: "data:image/png;base64,AAAA",
              image: true,
            },
          ]
        : arg.action.kind === "history"
          ? []
          : { files: 0, bytes: 0, tokens: 0 },
    ),
  );
  render(<Conversation id="drop" ready refresh={() => {}} />);
  const cb = register.mock.calls.at(-1)![1];
  const { act } = await import("@testing-library/react");
  await act(async () => cb({ event: "roomify-drop", id: 1, payload: "enter" }));
  expect(screen.getByText("Déposez pour joindre")).toBeTruthy();
  await act(async () =>
    cb({ event: "roomify-drop", id: 1, payload: "opaque" }),
  );
  expect(await screen.findByAltText("Miniature")).toBeTruthy();
  expect(invoke).toHaveBeenCalledWith("attachment", {
    chat: "drop",
    source: { kind: "drop", ticket: "opaque" },
  });
  fireEvent.click(screen.getByLabelText("Retirer image.png"));
  expect(screen.queryByAltText("Miniature")).toBeNull();
  expect(invoke).toHaveBeenCalledWith("attachment", {
    chat: "drop",
    source: { kind: "remove", id: "ticket" },
  });
  Reflect.deleteProperty(window, "__TAURI_INTERNALS__");
});
vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(async () => () => {}),
}));
it("jauge aux fenêtres officielles, seuil critique et état neutre", async () => {
  const { Quota, quotaSettings } = await import("./Quota");
  useMetadata.setState({
    q: {
      models: [],
      windows: [
        { primary: true, remaining: 50, minutes: 300, reset: null },
        { primary: false, remaining: 7, minutes: 10080, reset: 123 },
      ],
      updated: 456,
    },
  });
  const view = render(<Quota id="q" />);
  const ring = screen.getByTitle(/50 %.*7 %.*Actualisé/);
  expect(ring.textContent).toContain("5 h · 50 %");
  expect(
    ring.querySelector("circle:last-child")?.getAttribute("stroke-dashoffset"),
  ).toBe("50");
  quotaSettings.setState({ period: "La plus restrictive" });
  view.rerender(<Quota id="q" />);
  expect(ring.dataset.level).toBe("critical");
  expect(
    ring.querySelector("circle:last-child")?.getAttribute("stroke-dashoffset"),
  ).toBe("93");
  quotaSettings.setState({ period: "5 h" });
  view.rerender(<Quota />);
  expect(screen.getByTitle("Quota non disponible").dataset.level).toBe(
    "unknown",
  );
});
it("Plan par défaut puis exécution du plan complet après confirmation Build", async () => {
  let num = 0;
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  invoke.mockClear().mockImplementation((cmd, arg) => {
    if (cmd === "ask") {
      num++;
      if (num === 1)
        arg.events.onmessage({ plan: "Étape unique", delta: "Étape unique" });
    }
    return Promise.resolve(
      arg.action?.kind === "history" ? [] : { files: 0, bytes: 0, tokens: 0 },
    );
  });
  render(<Conversation id="plan" ready refresh={() => {}} />);
  await screen.findByText(/estimation approximative/);
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "bonjour" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  fireEvent.click(await screen.findByText("Exécuter ce plan"));
  expect(num).toBe(1);
  expect(invoke.mock.calls.find((c) => c[0] === "ask")![1].write).toBe(false);
  fireEvent.click(screen.getByText("Confirmer Build"));
  await vi.waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({
        write: true,
        message: "Exécute ce plan :\nÉtape unique",
      }),
    ),
  );
});
it("une erreur de connexion ne relance que le compte concerné", async () => {
  const { useAccounts } = await import("./features/accounts/store");
  const a = {
    enabled: true,
    lifecycle: "active",
    id: "a",
  } as import("./features/accounts/service").Account;
  useAccounts.setState({ accounts: [a, { ...a, id: "b" }], checking: {} });
  invoke.mockClear().mockImplementation((cmd, arg) => {
    if (cmd === "ask")
      return Promise.reject(
        "Compte déconnecté. Reconnectez-le puis réessayez.",
      );
    if (cmd === "check_account_status")
      return Promise.resolve({
        models: [],
        windows: [],
        state: "authenticationRequired",
      });
    return Promise.resolve(
      arg.action.kind === "history" ? [] : { files: 0, bytes: 0, tokens: 0 },
    );
  });
  render(<Conversation id="auth" ready accountId="b" refresh={() => {}} />);
  await screen.findByText(/estimation approximative/);
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "bonjour" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  await screen.findByRole("alert");
  expect(
    invoke.mock.calls.filter((c) => c[0] === "check_account_status"),
  ).toEqual([["check_account_status", { accountId: "b" }]]);
});
it("montre la réponse temporaire après le flux sans la persister dans le navigateur", async () => {
  invoke.mockClear().mockImplementation((cmd, arg) => {
    if (cmd === "ask") {
      arg.events.onmessage({ delta: "Réponse volatile" });
      arg.events.onmessage({ temporary: true });
    }
    return Promise.resolve(
      arg.action?.kind === "history" ? [] : { files: 1, bytes: 5, tokens: 2 },
    );
  });
  const view = render(<Conversation id="localOnly" ready refresh={() => {}} />);
  await screen.findByText(/estimation approximative/);
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "bonjour" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  await screen.findByText(/Réponse temporaire/);
  expect(screen.getByText("Réponse volatile")).toBeTruthy();
  expect(JSON.stringify(localStorage)).not.toContain("Réponse volatile");
  view.unmount();
  render(<Conversation id="localOnly" ready refresh={() => {}} />);
  await screen.findByText(/estimation approximative/);
  expect(screen.queryByText("Réponse volatile")).toBeNull();
});

it("conserve le brouillon lors d’une rétrogradation, affiche le modèle connu et 1 jeton", async () => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  useMetadata.setState({
    known: { models: ["catalogue"], automatic: "catalogue", windows: [] },
  });
  invoke.mockImplementation((cmd, arg) => {
    if (cmd === "ask") {
      arg.events.onmessage({
        diagnostic: {
          version: "0.177.4",
          sandbox: "readOnly",
          policy: "untrusted",
          cwd: "Projet",
          readiness: "notConfigured",
          cause: "Lecture seule",
        },
      });
      return Promise.reject("Lecture seule");
    }
    return Promise.resolve(
      arg.action.kind === "history" ? [] : { files: 0, bytes: 0, tokens: 0 },
    );
  });
  localStorage.setItem("roomify.build.down", "yes");
  render(<Conversation id="down" accountId="known" ready refresh={() => {}} />);
  await screen.findByText(/estimation approximative/);
  expect(screen.getByText(/Plan · catalogue/)).toBeTruthy();
  fireEvent.click(screen.getByRole("combobox", { name: "Mode" }));
  fireEvent.click(screen.getByRole("option", { name: "Build" }));
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "abc" },
  });
  expect(screen.getByText(/1 jeton hors/)).toBeTruthy();
  fireEvent.click(screen.getByText("Envoyer"));
  await screen.findByText("Lecture seule");
  expect((screen.getByLabelText("Message") as HTMLTextAreaElement).value).toBe(
    "abc",
  );
  expect(screen.getByRole("combobox", { name: "Mode" }).textContent).toContain(
    "Plan",
  );
  fireEvent.click(screen.getByText("Diagnostic Build"));
  expect(screen.getByText(/notConfigured/).textContent).toContain("readOnly");
});
