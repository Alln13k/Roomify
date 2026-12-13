import { it, expect, vi, afterEach } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import "./i18n";
import { Conversation, ContextSettings } from "./Conversation";
import { remaining, useMetadata } from "./features/accounts/metadata";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  invoke,
  isTauri: () => true,
  Channel: class {},
}));
afterEach(cleanup);
it("isole le modèle par fil et utilise le catalogue du compte", async () => {
  useMetadata.setState({
    alpha: { models: ["m1", "m2"], windows: [] },
    beta: { models: ["private"], windows: [] },
  });
  invoke.mockImplementation((cmd, arg) =>
    Promise.resolve(
      cmd === "ask" || arg.action.kind === "history"
        ? []
        : { files: 0, bytes: 0, tokens: 0, threshold: 99 },
    ),
  );
  const chat = (id: string) => (
    <Conversation id={id} accountId="alpha" ready refresh={() => {}} />
  );
  render(chat("first"));
  await screen.findByText(/estimation approximative/);
  expect(screen.queryByText("private")).toBeNull();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "m2" } });
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "bonjour" },
  });
  fireEvent.click(screen.getByText("Envoyer"));
  await vi.waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({ options: { model: "m2", consent: null } }),
    ),
  );
  cleanup();
  render(chat("second"));
  expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("");
  cleanup();
  render(chat("first"));
  expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("m2");
});
it("affiche uniquement le seuil", async () => {
  invoke.mockResolvedValue({ files: 512, bytes: 2097152, confirmTokens: 99 });
  render(<ContextSettings />);
  expect(await screen.findAllByRole("spinbutton")).toHaveLength(1);
  expect(screen.getByLabelText(/Confirmer/)).toBeTruthy();
});
it("ne fabrique aucun quota", () => {
  expect(remaining()).toBe("Non disponible");
  expect(
    remaining({
      models: [],
      windows: [{ primary: true, remaining: 0, minutes: 300, reset: null }],
    }),
  ).toContain("0 % restants (5 h)");
});
