import { it, expect, vi } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { useProjects } from "./Projects";
import "./i18n";
const call = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ isTauri: () => true, invoke: call }));
function View() {
  const ui = useProjects(() => {});
  return (
    <>
      {ui.sidebar}
      {ui.body}
    </>
  );
}
it("ouvre le projet, retrouve le fil et traite les erreurs de sélection", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const data = {
    projects: [{ id: "p", name: "Démo" }],
    chats: [{ project: "p", id: "t", title: "Premier", context: [] }],
  };
  call
    .mockResolvedValueOnce(data)
    .mockResolvedValueOnce({ ...data, selected: "p" })
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce(["t"])
    .mockRejectedValueOnce("Dossier interdit");
  render(<View />);
  expect(screen.getByText("Aucun projet ouvert")).toBeTruthy();
  fireEvent.click(await screen.findByText("Démo"));
  fireEvent.click(await screen.findByText("Premier"));
  expect(screen.getByText("Renommer")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Historique"), {
    target: { value: "bonjour" },
  });
  await vi.waitFor(() =>
    expect(call).toHaveBeenCalledWith("workspace", {
      action: { kind: "search", query: "bonjour" },
    }),
  );
  fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Fermer"));
  fireEvent.keyDown(window, { ctrlKey: true, key: "o" });
  expect((await screen.findByRole("alert")).textContent).toContain("interdit");
  cleanup();
});
it("choisit automatiquement le compte disponible, puis respecte le projet", async () => {
  const { useAccounts } = await import("./features/accounts/store");
  const data = {
    projects: [{ id: "p", name: "Dossier", account: "b" }],
    chats: [],
  };
  call.mockResolvedValue({ ...data, selected: "p" });
  const a = {
    enabled: true,
    lifecycle: "active",
    providerId: "openai.codex",
    id: "a",
    displayName: "Alpha",
  } as import("./features/accounts/service").Account;
  useAccounts.setState({
    accounts: [a, { ...a, id: "b", displayName: "Beta" }],
    statuses: { a: "connected", b: "disconnected" },
  });
  function Projet() {
    const { owner, sidebar } = useProjects(() => {});
    return (
      <>
        {sidebar}
        <output>{owner?.displayName}</output>
      </>
    );
  }
  render(<Projet />);
  fireEvent.click(await screen.findByText("Dossier"));
  expect(await screen.findByText("Alpha")).toBeTruthy();
  const { act } = await import("@testing-library/react");
  act(() =>
    useAccounts.setState({ statuses: { a: "connected", b: "connected" } }),
  );
  expect(await screen.findByText("Beta")).toBeTruthy();
  cleanup();
});
it("ouvre le sélecteur, lit le cache et change de compte sans vérifier", async () => {
  const { useAccounts } = await import("./features/accounts/store");
  const a = {
    enabled: true,
    lifecycle: "active",
    id: "a",
    displayName: "Alpha",
    lastCheckedAt: "2026-01-03 15:30:00",
  } as import("./features/accounts/service").Account;
  useAccounts.setState({
    accounts: [a, { ...a, id: "b", displayName: "Beta" }],
    statuses: { a: "connected", b: "connected" },
  });
  call.mockClear().mockImplementation((_cmd, { action }) =>
    Promise.resolve(
      action.kind === "history"
        ? []
        : {
            selected: "p",
            projects: [{ id: "p", name: "Dossier", account: "a" }],
            chats: [{ project: "p", id: "t", title: "Premier", context: [] }],
          },
    ),
  );
  render(<View />);
  fireEvent.click(await screen.findByText("Dossier"));
  fireEvent.click(await screen.findByText("Premier"));
  fireEvent.click(await screen.findByLabelText("Compte"));
  fireEvent.click(screen.getByRole("option", { name: /Beta.*2026/ }));
  expect(screen.getByLabelText("Compte").textContent).toContain("Beta");
  expect(call.mock.calls.every((c) => c[0] === "workspace")).toBe(true);
  cleanup();
});

it("exporte seulement le fil sélectionné et garde le chemin côté natif", async () => {
  const data = {
    projects: [{ id: "p", name: "Exemple" }],
    chats: [{ project: "p", id: "t", title: "Sujet", context: [] }],
  };
  call.mockReset().mockImplementation(async (cmd, payload) => {
    if (cmd === "export_markdown") return false;
    if (payload?.action?.kind === "history") return [];
    return { ...data, selected: "p" };
  });
  render(<View />);
  fireEvent.click(await screen.findByText("Exemple"));
  fireEvent.click(await screen.findByText("Sujet"));
  fireEvent.keyDown(window, { ctrlKey: true, key: "m" });
  await vi.waitFor(() =>
    expect(call).toHaveBeenCalledWith("export_markdown", {
      id: "t",
      english: false,
    }),
  );
  cleanup();
});
