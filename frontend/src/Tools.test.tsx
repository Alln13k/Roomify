import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { Tools, ToolMonitor } from "./Tools";
import { useAccounts } from "./features/accounts/store";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke, isTauri: () => true }));
afterEach(cleanup);
HTMLDialogElement.prototype.showModal = vi.fn();
HTMLDialogElement.prototype.close = vi.fn();
it("outil simulé · accord avant installation et proposition de retour sans approbation", async () => {
  useAccounts.setState({ loaded: true, checking: {} });
  const info = {
    method: "Npm",
    policy: "notify",
    installed: "0.173.0",
    latest: "0.177.4",
    newer: true,
  };
  invoke.mockImplementation((_, { action }) =>
    action === "install"
      ? Promise.reject(
          "Échec de l’auto-test. Retour dans PowerShell : npm install -g @openai/codex@0.173.0",
        )
      : Promise.resolve(info),
  );
  render(
    <>
      <ToolMonitor />
      <Tools />
    </>,
  );
  fireEvent.click(await screen.findByText("Mettre à jour maintenant"));
  expect(invoke.mock.calls.map((c) => c[1].action)).toEqual(["read", "check"]);
  fireEvent.click(screen.getByText("Autoriser"));
  expect((await screen.findByRole("alert")).textContent).toContain("@0.173.0");
  expect(invoke.mock.calls.map((c) => c[1].action)).toEqual([
    "read",
    "check",
    "install",
  ]);
});
