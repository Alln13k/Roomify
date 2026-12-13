import { it, expect, vi, afterEach } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { useAccounts } from "./features/accounts/store";
import { useMetadata } from "./features/accounts/metadata";
import { Conversation } from "./Conversation";
import { Limit } from "./Resume";
import "./i18n";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  invoke,
  isTauri: () => true,
  Channel: class {},
}));
afterEach(cleanup);
it("lie le consentement au destinataire et invalide l’aperçu à chaque modification", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const profiles = ["source", "cible", "inactive", "épuisée"];
  useAccounts.setState({
    statuses: Object.fromEntries(profiles.map((k) => [k, "connected"])),
    accounts: profiles.map((id, i) => ({
      id,
      providerId: "openai.codex",
      position: i,
      displayName: id,
      authMethod: "account",
      enabled: i !== 2,
      lifecycle: "active",
      createdAt: "",
      updatedAt: "",
      lastCheckedAt: null,
      lastUsedAt: null,
    })),
  });
  useMetadata.setState({
    épuisée: {
      models: [],
      windows: [{ primary: true, remaining: 0, minutes: 120, reset: null }],
    },
  });
  invoke.mockImplementation(async (cmd, args) =>
    cmd === "ask"
      ? null
      : args.action.kind === "history"
        ? []
        : {
            instructions: "instructions",
            cwd: "projet",
            input: "texte témoin",
            bytes: 12,
            tokens: 3,
            attachments: "pièces",
            digest: "accord",
          },
  );
  render(
    <Conversation
      id="fil"
      linked
      accountId="source"
      ready={false}
      refresh={() => {}}
    />,
  );
  fireEvent.click(screen.getByLabelText("Continuer avec un autre compte"));
  expect(screen.getAllByRole("option")).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Compte destinataire"), {
    target: { value: "cible" },
  });
  const input = screen.getByLabelText("Nouvelle demande");
  fireEvent.change(input, { target: { value: "suite" } });
  fireEvent.click(screen.getByText("Prévisualiser sans envoyer"));
  await screen.findByText("texte témoin");
  expect(invoke).not.toHaveBeenCalledWith("ask", expect.anything());
  fireEvent.change(input, { target: { value: "nouvelle suite" } });
  expect(screen.queryByText(/Confirmer et envoyer/)).toBeNull();
  fireEvent.click(screen.getByText("Prévisualiser sans envoyer"));
  fireEvent.click(await screen.findByText(/Confirmer et envoyer à cible/));
  await waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({
        message: "nouvelle suite",
        options: {
          model: null,
          consent: "pièces",
          resume: { target: "cible", changes: [], digest: "accord" },
        },
      }),
    ),
  );
  expect(invoke.mock.calls.filter(([cmd]) => cmd === "ask")).toHaveLength(1);
});
it("ne signale que les fenêtres officielles à zéro non réinitialisées", () => {
  useMetadata.setState({
    x: {
      models: [],
      windows: [{ primary: true, remaining: 0, minutes: 300, reset: 1 }],
    },
  });
  const { rerender } = render(<Limit id="x" name="Profil" />);
  expect(screen.queryByRole("note")).toBeNull();
  useMetadata.setState({
    y: {
      models: [],
      windows: [{ primary: true, remaining: 0, minutes: 300, reset: null }],
    },
  });
  rerender(<Limit id="y" name="Profil 2" />);
  expect(screen.getByRole("note").textContent).toContain("Profil 2");
});
