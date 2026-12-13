import { it, expect, vi, afterEach } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import "./i18n";
import { ApprovalDetail, Conversation } from "./Conversation";
import { displayPath, localDate, channel } from "./display";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  isTauri: () => false,
  invoke,
  Channel: class {},
}));
afterEach(cleanup);
it("chemins, heure locale et canal", () => {
  expect(displayPath(String.raw`\\?\C:\Projet`)).toBe(String.raw`C:\Projet`);
  expect(localDate("2026-01-03 23:30:00")).toBe(
    new Date("2026-01-03T23:30:00Z").toLocaleString("fr-FR"),
  );
  expect(channel("0.3.0-rc.3")).toBe("Pré-release rc.3");
  expect(channel("0.3.0")).toBe("Stable");
});
it.each([
  ["commandExecution", "commande", "Rename-Item C:\\test"],
  ["fileChange", "changements", "diff témoin"],
  ["commandExecution", "réseau", "example.test"],
])("autorisation %s %s", (action, k, v) => {
  const { container } = render(
    <ApprovalDetail
      frame={{
        action,
        info: { [k]: v, motif: null },
        sandbox: "read-only",
        policy: "untrusted",
        detail: "{}",
      }}
    />,
  );
  expect(screen.getByText(v)).toBeTruthy();
  expect(screen.queryByText("Motif donné par Codex")).toBeNull();
  expect(container.querySelector("details")?.open).toBe(false);
  expect(screen.getByRole("note")).toBeTruthy();
});
it("vide puis restaure le brouillon après échec", async () => {
  let reject!: (e: string) => void;
  invoke.mockImplementation((cmd, arg) =>
    cmd === "ask"
      ? new Promise((_, no) => {
          reject = no;
        })
      : Promise.resolve(
          arg.action.kind === "history"
            ? []
            : { files: 1, bytes: 4, tokens: 1, threshold: 99 },
        ),
  );
  render(<Conversation id="a" model="connu" ready refresh={() => {}} />);
  await screen.findByText(/estimation approximative/);
  expect(screen.getByText(/connu/)).toBeTruthy();
  const field = screen.getByLabelText("Message") as HTMLTextAreaElement;
  fireEvent.change(field, { target: { value: "bonjour" } });
  fireEvent.click(screen.getByText("Envoyer"));
  expect(field.value).toBe("");
  expect(screen.getByText("bonjour")).toBeTruthy();
  reject("échec");
  await screen.findByRole("alert");
  expect(field.value).toBe("bonjour");
});
