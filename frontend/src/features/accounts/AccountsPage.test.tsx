import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "../../i18n";
import { AccountsPage } from "./AccountsPage";
import { accountService } from "./service";
import { useAccounts } from "./store";

vi.mock("./service", () => ({
  accountService: {
    available: vi.fn(() => true),
    listProviders: vi.fn(),
    listAccounts: vi.fn(),
  },
}));
beforeEach(() => {
  useAccounts.setState({
    accounts: [],
    providers: [],
    loading: false,
    error: false,
    loaded: false,
  });
  vi.mocked(accountService.listAccounts).mockResolvedValue([]);
  vi.mocked(accountService.listProviders).mockResolvedValue([
    {
      id: "example.future",
      name: "Fournisseur futur",
      description: "Prévu plus tard",
      icon: "terminal",
      integrationVersion: "1",
      available: false,
      availability: "planned",
      installationUrl: null,
      capabilities: {
        accountLogin: false,
        apiKey: false,
        status: false,
        logout: false,
        isolatedConfig: false,
        quota: false,
        streaming: false,
      },
    },
  ]);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("affiche le catalogue et les fournisseurs prévus sans fausse connexion", async () => {
  render(<AccountsPage />);
  await screen.findByText("Aucun compte configuré");
  fireEvent.click(screen.getAllByText("Ajouter un compte")[0]);
  expect(screen.getByText("Fournisseur futur")).toBeTruthy();
  expect(screen.getByText("Bientôt disponible")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /connecter/i })).toBeNull();
});
it("permet de relancer après une erreur de chargement", async () => {
  vi.mocked(accountService.listAccounts).mockRejectedValueOnce(
    new Error("unavailable"),
  );
  render(<AccountsPage />);
  await screen.findByRole("alert");
  fireEvent.click(screen.getByText("Réessayer"));
  expect(await screen.findByText("Aucun compte configuré")).toBeTruthy();
});
