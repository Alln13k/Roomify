import { it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "./i18n";
import { Conversation } from "./Conversation";
import { automatic, exhausted } from "./Continuity";
import { useAccounts } from "./features/accounts/store";
import type { Account, ProviderDescriptor } from "./features/accounts/service";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  invoke,
  isTauri: () => false,
  Channel: class {},
}));
afterEach(cleanup);
it("ne prépare rien par défaut et exclut une semaine épuisée même en première position", () => {
  expect(automatic()).toBe(false);
  expect(
    exhausted({
      models: [],
      windows: [
        { primary: true, remaining: 0, minutes: 10080, reset: null },
        { primary: false, remaining: 70, minutes: 300, reset: null },
      ],
    })?.minutes,
  ).toBe(10080);
});
it("garde le même historique et attend la confirmation du paquet entre deux fournisseurs fictifs", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const accounts = ["A", "B"].map(
    (id) =>
      ({
        id,
        providerId: id,
        displayName: "Compte " + id,
        enabled: true,
      }) as Account,
  );
  useAccounts.setState({
    accounts,
    statuses: { A: "connected", B: "connected" },
    providers: accounts.map(
      (a) => ({ id: a.id, name: "Service " + a.id }) as ProviderDescriptor,
    ),
  });
  invoke.mockImplementation((cmd, arg) =>
    Promise.resolve(
      cmd === "ask"
        ? null
        : arg.action.kind === "history"
          ? [
              {
                session: 1,
                account: "Alpha",
                role: "user",
                body: "avant",
                reason: "manuel",
              },
              {
                session: 2,
                account: "Compte A",
                role: "assistant",
                body: "après",
              },
            ]
          : arg.action.kind === "transfer"
            ? { summary: "Contexte original", threshold: 1 }
            : { files: 0, bytes: 0, tokens: 0 },
    ),
  );
  const select = vi.fn();
  const chat = (accountId: string) => (
    <Conversation
      ready
      id="same"
      origin="A"
      accountId={accountId}
      refresh={() => {}}
      selectAccount={select}
      accountPicker={(choose) => (
        <button onClick={() => choose("B")}>Choisir B</button>
      )}
    />
  );
  const view = render(chat("A"));
  expect(await screen.findByText(/Alpha → Compte A/)).toBeTruthy();
  fireEvent.click(screen.getByText("Choisir B"));
  const input = await screen.findByDisplayValue("Contexte original");
  expect(screen.getByText(/approbations et la qualité/)).toBeTruthy();
  const accept = screen.getByText("Confirmer le changement");
  expect(accept.hasAttribute("disabled")).toBe(true);
  fireEvent.change(input, { target: { value: "Extrait choisi" } });
  fireEvent.click(screen.getByLabelText(/Je confirme le dépassement/));
  fireEvent.click(accept);
  expect(select).toHaveBeenCalledWith("B");
  expect(invoke.mock.calls.every((c) => c[0] === "workspace")).toBe(true);
  view.rerender(chat("B"));
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "suite" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  await vi.waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({
        id: "same",
        write: false,
        options: expect.objectContaining({
          account: "B",
          transfer: expect.objectContaining({
            previous: "A",
            summary: "Extrait choisi",
            confirmed: true,
          }),
        }),
      }),
    ),
  );
});
it("reprend vers un client texte sans références, Build ni appel de résumé", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  invoke.mockClear();
  const accounts = ["old", "new"].map(
    (id) => ({ id, providerId: id, displayName: id, enabled: true }) as Account,
  );
  useAccounts.setState({
    accounts,
    statuses: { old: "connected", new: "connected" },
    providers: accounts.map(
      (a) =>
        ({
          id: a.id,
          name: a.id,
          capabilities: { textOnly: a.id === "new" },
        }) as ProviderDescriptor,
    ),
  });
  invoke.mockImplementation((cmd, arg) =>
    Promise.resolve(
      cmd === "ask"
        ? null
        : arg.action.kind === "history"
          ? []
          : arg.action.kind === "transfer"
            ? { summary: "Extrait vérifié", threshold: 10000 }
            : { files: 1, bytes: 5, tokens: 2 },
    ),
  );
  const select = vi.fn();
  const chat = (accountId: string) => (
    <Conversation
      ready
      id="text"
      origin="old"
      accountId={accountId}
      references={["exclu.txt"]}
      instructions="Consigne visible"
      refresh={() => {}}
      selectAccount={select}
      accountPicker={(choose) => (
        <button onClick={() => choose("new")}>Destination</button>
      )}
    />
  );
  const view = render(chat("old"));
  fireEvent.click(screen.getByText("Destination"));
  await screen.findByDisplayValue("Extrait vérifié");
  expect(screen.queryByText(/exclu.txt/)).toBeNull();
  expect(screen.getByText(/Programme externe/)).toBeTruthy();
  expect(invoke.mock.calls.every((c) => c[0] === "workspace")).toBe(true);
  fireEvent.click(screen.getByText("Confirmer le changement"));
  expect(select).toHaveBeenCalledWith("new");
  view.rerender(chat("new"));
  expect(screen.queryByText("Build")).toBeNull();
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "bonjour" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  await vi.waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({
        message: "bonjour",
        write: false,
        options: expect.objectContaining({
          account: "new",
          attachments: [],
          transfer: expect.objectContaining({
            previous: "old",
            summary: "Extrait vérifié",
            instructions: "Consigne visible",
            references: false,
          }),
        }),
      }),
    ),
  );
});
