import { it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "./i18n";
import { Conversation } from "./Conversation";
import { Activity, PictureView } from "./Activity";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  invoke,
  isTauri: () => false,
  Channel: class {},
}));
afterEach(cleanup);
it("actualise une commande, borne la vue, montre le diff sans inventer d’image", () => {
  const view = render(
    <Activity
      live
      log={{ entries: [{ kind: "Commande", state: "En cours" }] }}
    />,
  );
  expect(screen.getByText(/Activité · Commande/)).toBeTruthy();
  view.rerender(
    <Activity
      log={{
        entries: [
          {
            kind: "Commande",
            state: "Réussie",
            code: 0,
            output: "l".repeat(1300),
            command: "dir",
          },
        ],
        diff: "diff --git a/a b/a\n-avant\n+après",
        status: "Génération terminée",
      }}
    />,
  );
  expect(screen.getByText(/Afficher davantage/)).toBeTruthy();
  expect(screen.getByText("+après").classList.contains("add")).toBe(true);
  expect(screen.getByText("-avant").classList.contains("del")).toBe(true);
  expect(document.querySelector("img")).toBeNull();
  view.rerender(
    <PictureView
      index={0}
      initial={{
        src: "https://example.org/a.png",
        width: 20,
        height: 30,
        type: "png",
      }}
    />,
  );
  expect(document.querySelector("img")).toBeNull();
});
it("exige un accord explicite, revient en Build et oublie le mode à la fermeture", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  invoke.mockImplementation((cmd, arg) =>
    Promise.resolve(
      cmd === "full_access"
        ? "test-grant"
        : arg.action.kind === "history"
          ? []
          : { files: 0, bytes: 0, tokens: 0 },
    ),
  );
  const chat = <Conversation ready id="c" accountId="a" refresh={() => {}} />;
  const view = render(chat);
  const activate = async () => {
    fireEvent.click(await screen.findByRole("combobox", { name: "Mode" }));
    fireEvent.click(screen.getByRole("option", { name: /Accès complet/ }));
    expect(screen.queryByText(/Accès complet actif/)).toBeNull();
    fireEvent.click(screen.getByText(/Je comprends les risques/));
    await screen.findByText(/Accès complet actif/);
  };
  await activate();
  fireEvent.click(screen.getByText("Revenir en Build"));
  expect(screen.getByText("Build — approbations")).toBeTruthy();
  await activate();
  view.unmount();
  expect(invoke).toHaveBeenCalledWith("full_access", {
    id: "c",
    account: "a",
    enable: false,
  });
  render(chat);
  expect(await screen.findByText("Plan — lecture seule")).toBeTruthy();
});
