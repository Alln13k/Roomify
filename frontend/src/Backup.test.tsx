import {
  fireEvent,
  render,
  screen,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { BackupSettings } from "./App";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tauri-apps/api/core")>()),
  invoke,
}));
afterEach(cleanup);
it("la sauvegarde confie le chemin au dialogue natif et actualise après succès uniquement", async () => {
  const refreshed = vi.fn();
  window.addEventListener("roomify-restored", refreshed);
  try {
    render(<BackupSettings />);
    invoke
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce("private")
      .mockResolvedValueOnce(true);
    fireEvent.click(screen.getByText("Exporter"));
    await screen.findByText("Archive enregistrée.");
    expect(invoke).toHaveBeenCalledWith("portable_archive", {
      english: false,
      importing: false,
    });
    const button = screen.getByText("Restaurer");
    fireEvent.click(button);
    await waitFor(() => expect(button.hasAttribute("disabled")).toBe(false));
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(button);
    expect((await screen.findByRole("status")).textContent).toContain(
      "Opération impossible",
    );
    expect(screen.queryByText("private")).toBeNull();
    expect(refreshed).not.toHaveBeenCalled();
    fireEvent.click(button);
    await screen.findByText("Discussions restaurées.");
    expect(refreshed).toHaveBeenCalledOnce();
  } finally {
    window.removeEventListener("roomify-restored", refreshed);
  }
});
