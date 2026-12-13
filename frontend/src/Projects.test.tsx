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
