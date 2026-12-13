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
it("après approbation manuelle relit modèles et efforts des seuls comptes actifs", async () => {
  const { toolApproved } = await import("./Tools");
  const { useMetadata } = await import("./features/accounts/metadata");
  const profile = {
    id: "a",
    enabled: true,
    providerId: "openai.codex",
    lifecycle: "active",
  } as import("./features/accounts/service").Account;
  useAccounts.setState({
    accounts: [profile, { ...profile, id: "b", enabled: false }],
  });
  invoke.mockClear().mockImplementation((cmd) =>
    Promise.resolve(
      cmd === "refresh_catalog"
        ? {
            state: "connected",
            models: ["disponible"],
            efforts: { disponible: ["low"] },
            windows: [],
          }
        : { policy: "never" },
    ),
  );
  await toolApproved("openai.codex");
  expect(invoke.mock.calls.filter((c) => c[0] === "refresh_catalog")).toEqual([
    ["refresh_catalog", { accountId: "a" }],
  ]);
  expect(invoke.mock.calls.some((c) => c[0] === "check_account_status")).toBe(
    false,
  );
  expect(useMetadata.getState().a.efforts?.disponible).toEqual(["low"]);
  expect(useMetadata.getState().a.models).toEqual(["disponible"]);
});
