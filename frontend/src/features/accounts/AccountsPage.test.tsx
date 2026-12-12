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
    discover: vi.fn(),
    approve: vi.fn(),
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
        toolDetection: false,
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
it("ne vérifie l’exécutable qu’après sélection et confirmation", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const provider = {
    id: "example.tool",
    name: "Outil",
    description: "Assistant",
    icon: "terminal",
    integrationVersion: "1",
    available: false,
    availability: "inDevelopment",
    installationUrl: null,
    capabilities: {
      toolDetection: true,
      accountLogin: false,
      apiKey: false,
      status: false,
      logout: false,
      isolatedConfig: false,
      quota: false,
      streaming: false,
    },
  };
  vi.mocked(accountService.listProviders).mockResolvedValue([provider]);
  vi.mocked(accountService.discover).mockResolvedValue([
    { id: "candidate-1", path: "C:\\Tools\\codex.exe" },
  ]);
  vi.mocked(accountService.approve).mockResolvedValue({
    ...provider,
    available: true,
  });
  render(<AccountsPage />);
  await screen.findByText("Aucun compte configuré");
  fireEvent.click(screen.getAllByText("Ajouter un compte")[0]);
  fireEvent.click(screen.getByText("Chercher l’outil"));
  expect(await screen.findByText("C:\\Tools\\codex.exe")).toBeTruthy();
  expect(accountService.approve).not.toHaveBeenCalled();
  expect(
    screen.getByText("Vérifier cet outil").closest("button")?.disabled,
  ).toBe(true);
  fireEvent.click(screen.getByRole("radio"));
  fireEvent.click(screen.getByText("Vérifier cet outil"));
  await vi.waitFor(() =>
    expect(accountService.approve).toHaveBeenCalledWith(
      "example.tool",
      "candidate-1",
    ),
  );
});
