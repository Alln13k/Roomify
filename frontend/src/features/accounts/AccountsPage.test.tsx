import { App } from "../../App";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "../../i18n";
import { AccountsPage } from "./AccountsPage";
import { accountService } from "./service";
import { useAccounts } from "./store";

vi.mock("./service", () => ({
  accountService: {
    check: vi.fn(),
    available: vi.fn(() => true),
    importText: vi.fn(),
    listProviders: vi.fn(),
    listAccounts: vi.fn(),
    discover: vi.fn(),
    approve: vi.fn(),
    create: vi.fn(),
    authenticate: vi.fn(),
    cancel: vi.fn(),
    rename: vi.fn(),
    remove: vi.fn(),
  },
}));
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  useAccounts.setState({
    accounts: [],
    checking: {},
    statuses: {},
    catalog: false,
    chosen: null,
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
const fixture = {
  id: "test",
  providerId: "example.test",
  displayName: "Équipe",
  authMethod: "account",
  position: 0,
  enabled: true,
  createdAt: "2026",
  updatedAt: "2026",
  lifecycle: "active" as const,
  lastCheckedAt: null,
  lastUsedAt: null,
};
function supported() {
  vi.mocked(accountService.listProviders).mockResolvedValue([
    {
      id: fixture.providerId,
      name: "Exemple",
      description: "Assistant",
      icon: "terminal",
      integrationVersion: "1",
      available: true,
      availability: "available",
      installationUrl: null,
      capabilities: {
        toolDetection: false,
        accountLogin: true,
        apiKey: true,
        status: true,
        logout: true,
        isolatedConfig: true,
        quota: false,
        streaming: false,
      },
    },
  ]);
}
it("privilégie le compte et permet d’annuler une connexion en cours", async () => {
  supported();
  vi.mocked(accountService.create).mockResolvedValue(fixture);
  let finish!: () => void;
  vi.mocked(accountService.authenticate).mockImplementation(
    () =>
      new Promise((_, reject) => {
        finish = () => reject({ code: "cancelled" });
      }),
  );
  vi.mocked(accountService.cancel).mockImplementation(async () => finish());
  render(<AccountsPage />);
  await screen.findByText("Aucun compte configuré");
  fireEvent.click(screen.getAllByText("Ajouter un compte")[0]);
  fireEvent.click(screen.getByText("Choisir"));
  fireEvent.change(screen.getByLabelText("Nom du compte"), {
    target: { value: "Équipe" },
  });
  fireEvent.click(screen.getByText("Se connecter"));
  fireEvent.click(await screen.findByText("Annuler la connexion"));
  expect(await screen.findByText("Connexion annulée.")).toBeTruthy();
  expect(accountService.create).toHaveBeenCalledWith(
    fixture.providerId,
    "Équipe",
    "account",
  );
  expect(accountService.authenticate).toHaveBeenCalledWith(fixture.id, null);
});
it("filtre, valide le nom et actualise après renommage", async () => {
  supported();
  let resolve!: () => void;
  vi.mocked(accountService.check).mockImplementation(
    () =>
      new Promise((done) => {
        resolve = () => done("connected");
      }),
  );
  vi.mocked(accountService.listAccounts).mockResolvedValue([
    fixture,
    { ...fixture, id: "two", enabled: false, displayName: "Perso" },
  ]);
  render(<AccountsPage />);
  await screen.findByText("Perso");
  const select = screen.getByLabelText("Tous les états") as HTMLButtonElement;
  await vi.waitFor(() =>
    expect(useAccounts.getState().checking[fixture.id]).toBe(true),
  );
  fireEvent.click(select);
  const active = screen.getByRole("option", { name: "Activé" });
  expect(active.getAttribute("value")).toBe("active");
  fireEvent.click(active);
  expect(select.value).toBe("active");
  expect(screen.queryByText("Perso")).toBeNull();
  resolve();
  await vi.waitFor(() =>
    expect(useAccounts.getState().statuses[fixture.id]).toBe("connected"),
  );
  expect(select.value).toBe("active");
  expect(screen.queryByText("Perso")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
  expect(screen.getByText("Aucun résultat")).toBeTruthy();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "éq" } });
  fireEvent.click(screen.getByText("Renommer"));
  const input = screen.getByLabelText("Nom du compte");
  fireEvent.change(input, { target: { value: " " } });
  expect((screen.getByText("Enregistrer") as HTMLButtonElement).disabled).toBe(
    true,
  );
  fireEvent.change(input, { target: { value: "Équipe 2" } });
  vi.mocked(accountService.listAccounts).mockResolvedValue([
    { ...fixture, displayName: "Équipe 2" },
  ]);
  fireEvent.click(screen.getByText("Enregistrer"));
  expect(await screen.findByText("Équipe 2")).toBeTruthy();
  expect(accountService.rename).toHaveBeenCalledWith("test", "Équipe 2");
});
it("exige une confirmation et conserve les fichiers par défaut", async () => {
  supported();
  vi.mocked(accountService.listAccounts).mockResolvedValue([fixture]);
  render(<AccountsPage />);
  fireEvent.click(await screen.findByText("Supprimer"));
  expect(accountService.remove).not.toHaveBeenCalled();
  vi.mocked(accountService.listAccounts).mockResolvedValue([]);
  fireEvent.click(screen.getAllByText("Supprimer")[1]);
  expect(await screen.findByText("Aucun compte configuré")).toBeTruthy();
  expect(accountService.remove).toHaveBeenCalledWith("test", false);
});

it("ouvre le même assistant depuis la barre, l’en-tête, l’état vide et le catalogue", async () => {
  supported();
  render(<App />);
  fireEvent.click(screen.getByText(/Ajouter un compte/));
  await screen.findByText("Aucun compte configuré");
  for (const index of [0, 1]) {
    expect(screen.getByRole("dialog", { name: "Fournisseurs" })).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Fermer"));
    fireEvent.click(screen.getAllByText("Ajouter un compte")[index]);
  }
  expect(screen.getByRole("dialog", { name: "Fournisseurs" })).toBeTruthy();
  fireEvent.click(screen.getByText("Choisir"));
  expect(screen.getByRole("dialog", { name: "Exemple" })).toBeTruthy();
  expect(screen.getByLabelText("Nom du compte")).toBeTruthy();
});
it("donne accès au groupe et suggère un nom libre pour le troisième profil", async () => {
  supported();
  vi.mocked(accountService.listAccounts).mockResolvedValue([
    fixture,
    { ...fixture, id: "two", displayName: "Exemple 3" },
  ]);
  render(<AccountsPage />);
  await screen.findByText("Équipe");
  fireEvent.click(screen.getByText("Ajouter un compte"));
  fireEvent.click(screen.getByText("2 comptes"));
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByText("+ Ajouter un compte"));
  expect(screen.getByDisplayValue("Exemple 4")).toBeTruthy();
  expect(screen.getByText(/2 comptes déjà/)).toBeTruthy();
});

it("vérifie plusieurs comptes au lancement sauf désactivé", async () => {
  supported();
  vi.mocked(accountService.check)
    .mockClear()
    .mockImplementation(async (id) => {
      if (id === "err") throw Error();
      return id === "off" ? "authenticationRequired" : "connected";
    });
  vi.mocked(accountService.listAccounts).mockResolvedValue(
    ["ok", "off", "err", "disabled"].map((id) => ({
      ...fixture,
      id,
      enabled: id !== "disabled",
    })),
  );
  await useAccounts.getState().refresh();
  await vi.waitFor(() =>
    expect(useAccounts.getState().statuses).toEqual({
      ok: "connected",
      off: "authenticationRequired",
      err: "unknown",
    }),
  );
  expect(accountService.check).toHaveBeenCalledTimes(3);
  expect(accountService.check).not.toHaveBeenCalledWith("disabled");
});
it("n’exécute pas le fournisseur texte au démarrage et affiche le refus d’import natif", async () => {
  vi.mocked(accountService.listAccounts).mockResolvedValue([
    {
      id: "a",
      providerId: "custom.text.studio",
      displayName: "Studio A",
      enabled: true,
      lifecycle: "active",
      authMethod: "account",
      createdAt: "",
      updatedAt: "",
      position: 0,
      lastCheckedAt: null,
      lastUsedAt: null,
    },
  ]);
  vi.mocked(accountService.listProviders).mockResolvedValue([
    {
      id: "custom.text.studio",
      name: "Studio",
      available: true,
      availability: "available",
      description: "Texte",
      icon: "terminal",
      integrationVersion: "3",
      installationUrl: null,
      capabilities: {
        textOnly: true,
        accountLogin: true,
        quota: false,
        apiKey: false,
        streaming: true,
        toolDetection: false,
        status: true,
        logout: true,
        isolatedConfig: true,
      },
    },
  ]);
  vi.mocked(accountService.importText).mockRejectedValueOnce(
    "Définition refusée",
  );
  render(<AccountsPage />);
  await screen.findByText("Studio A");
  expect(accountService.check).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByText("Ajouter un compte")[0]);
  fireEvent.click(await screen.findByText("Importer un fournisseur texte…"));
  expect(await screen.findByText("Définition refusée")).toBeTruthy();
  expect(accountService.check).not.toHaveBeenCalled();
});

it.each(["anthropic.claude-code", "google.antigravity", "cursor.agent"])(
  "exige un consentement pour %s avant lancement",
  async (id) => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    const provider = {
      id: id,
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
    const verify = screen.getByText("Vérifier cet outil").closest("button");
    expect(verify?.disabled).toBe(true);
    if (id === "cursor.agent")
      expect(screen.getByText(/moteur Node fourni par Cursor/)).toBeTruthy();
    if (id === "google.antigravity")
      expect(screen.getByText(/Un compte Google partagé/)).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: /Roomify pilote/ }));
    expect(verify?.disabled).toBe(false);
    fireEvent.click(screen.getByText("Vérifier cet outil"));
    await vi.waitFor(() =>
      expect(accountService.approve).toHaveBeenCalledWith(
        id,
        "candidate-1",
        true,
      ),
    );
  },
);

it("combine recherche et filtre sans proposer les outils indisponibles", async () => {
  render(<AccountsPage />);
  await screen.findByText("Aucun compte configuré");
  fireEvent.click(screen.getAllByText("Ajouter un compte")[0]);
  const query = screen.getByRole("searchbox");
  fireEvent.change(query, { target: { value: "  FuTuR " } });
  expect(screen.getByText("Fournisseur futur")).toBeTruthy();
  fireEvent.change(query, { target: { value: "inconnu" } });
  expect(screen.getByText("Aucun fournisseur correspondant")).toBeTruthy();
  fireEvent.change(query, { target: { value: "" } });
  fireEvent.click(screen.getByText("Tous"));
  fireEvent.click(screen.getByText("Disponibles"));
  expect(screen.queryByText("Fournisseur futur")).toBeNull();
  expect(screen.getByText("Aucun fournisseur correspondant")).toBeTruthy();
});

it("offers the local installer only for absent supported tools", async () => {
  const [base] = await accountService.listProviders();
  vi.mocked(accountService.listProviders).mockResolvedValue([
    {
      ...base,
      id: "openai.codex",
      name: "Codex",
      availability: "toolMissing",
      capabilities: {
        ...base.capabilities,
        toolDetection: true,
        cliInstaller: true,
      },
    },
    {
      ...base,
      id: "opencode.cli",
      name: "OpenCode",
      availability: "unavailable",
      capabilities: { ...base.capabilities, cliInstaller: true },
    },
    {
      ...base,
      id: "freebuff.cli",
      name: "Freebuff",
      availability: "unavailable",
      capabilities: {
        ...base.capabilities,
        cliInstaller: true,
        cliPresent: true,
      },
    },
  ]);
  render(<AccountsPage />);
  await screen.findByText("Aucun compte configuré");
  fireEvent.click(screen.getAllByText("Ajouter un compte")[0]);
  expect(screen.getAllByRole("button", { name: "Installer" })).toHaveLength(1);
  expect(
    screen.getAllByRole("button", { name: "Installer la CLI" }),
  ).toHaveLength(1);
  expect(screen.getByText("CLI indépendante détectée")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /connecter/i })).toBeNull();
});
