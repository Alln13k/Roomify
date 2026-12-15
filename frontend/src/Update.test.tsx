import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  act,
} from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { Updates } from "./Update";
import * as platform from "./platform";
vi.mock("@tauri-apps/api/core", () => ({
  isTauri: () => true,
  invoke: vi.fn(),
}));
vi.mock("@tauri-apps/plugin-updater", () => ({ check: vi.fn() }));
afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});
it("relance le client Unix uniquement après une installation réussie", async () => {
  vi.spyOn(platform, "unixDesktop", "get").mockReturnValue(true);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const install = vi.fn().mockResolvedValue(undefined);
  vi.mocked(check).mockResolvedValue({
    version: "0.8.2",
    body: "Unix",
    download: vi.fn(),
    install,
    close: async () => {},
  } as unknown as Update);
  render(<Updates settings={false} />);
  await screen.findByText("Unix");
  expect(invoke).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByText("Mettre à jour"));
  });
  expect(install).toHaveBeenCalledBefore(vi.mocked(invoke));
  expect(invoke).toHaveBeenCalledWith("restart_after_update");
});
it("vérifie au lancement puis après six heures et distingue le réseau", async () => {
  vi.useFakeTimers();
  vi.mocked(check)
    .mockRejectedValueOnce(
      "Could not fetch a valid release JSON from the remote",
    )
    .mockRejectedValueOnce("error sending request");
  vi.mocked(invoke)
    .mockResolvedValueOnce("httpError")
    .mockResolvedValueOnce("network");
  await act(async () => {
    render(<Updates settings />);
  });
  expect(screen.getByRole("status").textContent).toContain(
    "Le serveur de mises à jour a répondu avec une erreur.",
  );
  await act(() => vi.advanceTimersByTimeAsync(21600000));
  expect(screen.getByRole("status").textContent).toContain(
    "Connexion impossible",
  );
});
it("attend le consentement, refuse une signature invalide et permet une nouvelle tentative", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const install = vi.fn();
  const download = vi
    .fn()
    .mockRejectedValueOnce("invalid signature")
    .mockResolvedValueOnce(undefined);
  vi.mocked(check).mockResolvedValue({
    version: "0.2.0",
    body: "Notes",
    download,
    install,
    close: async () => {},
  } as unknown as Update);
  render(<Updates settings={false} />);
  await screen.findByText("Notes");
  expect(download).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Mettre à jour"));
  await screen.findByText(/Signature invalide/);
  expect(install).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByText("Réessayer"));
  });
  expect(install).toHaveBeenCalledWith({ restartAfterInstall: true });
});
it("affiche l’absence de mise à jour seulement quand le plugin ne renvoie aucune version", async () => {
  vi.mocked(check).mockResolvedValue(null);
  render(<Updates settings />);
  expect((await screen.findByRole("status")).textContent).toBe(
    "Aucune mise à jour disponible",
  );
});
it("signale un manifeste invalide sans annoncer que tout est à jour", async () => {
  vi.mocked(check).mockRejectedValueOnce("invalid response");
  vi.mocked(invoke).mockResolvedValueOnce("invalidManifest");
  render(<Updates settings />);
  expect((await screen.findByRole("status")).textContent).toBe(
    "Le manifeste de mise à jour est invalide.",
  );
});
