import { vi, it, expect, afterEach } from "vitest";
import {
  screen,
  render,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { Skills } from "./Skills";
import type { Account } from "./service";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke, isTauri: () => true }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const accounts = ["A", "B"].map(
  (id) =>
    ({
      id,
      providerId: "openai.codex",
      displayName: id,
      lifecycle: "active",
      enabled: true,
    }) as Account,
);
it("bloque la confirmation jusqu’à la revue des scripts et lie l’accord au compte", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  invoke.mockImplementation(async (_, args) =>
    args.action === "list"
      ? { entries: [] }
      : args.action === "folder"
        ? {
            name: "example",
            description: "visible",
            ticket: "test-review",
            hash: "abc",
            files: {
              "SKILL.md": "texte témoin",
              "scripts/a.sh": "texte témoin script",
            },
          }
        : true,
  );
  render(<Skills accounts={accounts} />);
  fireEvent.click(screen.getByText("Skills Codex"));
  fireEvent.click(await screen.findByText("Dossier"));
  expect(await screen.findByText("texte témoin")).toBeTruthy();
  const confirm = screen.getByText("Activer sur ce compte").closest("button")!;
  const check = screen.getByRole("checkbox") as HTMLInputElement;
  expect(confirm.disabled && check.disabled).toBe(true);
  expect((screen.getByRole("combobox") as HTMLSelectElement).disabled).toBe(
    true,
  );
  fireEvent.click(screen.getByText(/scripts\/a.sh/));
  await waitFor(() => expect(check.disabled).toBe(false));
  expect(confirm.disabled).toBe(true);
  fireEvent.click(check);
  fireEvent.click(confirm);
  await waitFor(() =>
    expect(invoke).toHaveBeenCalledWith("manage_skills", {
      account: "A",
      action: "confirm",
      value: "test-review",
    }),
  );
  await screen.findByText("Dossier");
});
it("ne propose pas de bibliothèque pour un compte désactivé", () => {
  render(<Skills accounts={[{ ...accounts[0], enabled: false }]} />);
  expect(screen.queryByText("Skills Codex")).toBeNull();
  expect(invoke).not.toHaveBeenCalled();
});
