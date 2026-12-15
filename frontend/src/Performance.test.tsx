import { afterEach, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { AboutDocument, App } from "./App";
import { Answer } from "./Conversation";

afterEach(cleanup);

it.each(["changes", "licenses"] as const)(
  "charge %s uniquement à l’ouverture",
  async (kind) => {
    const { container } = render(<AboutDocument kind={kind} />);
    expect(container.querySelector("pre")).toBeNull();
    fireEvent.click(container.querySelector("summary")!);
    const expected =
      kind === "changes"
        ? await import("../../CHANGELOG.md?raw")
        : await import("../../THIRD_PARTY_NOTICES.md?raw");
    await waitFor(() =>
      expect(container.querySelector("pre")?.textContent).toBe(
        expected.default,
      ),
    );
    fireEvent.click(container.querySelector("summary")!);
    await waitFor(() => expect(container.querySelector("pre")).toBeNull());
  },
);

it("ouvre le gestionnaire de comptes chargé à la demande", async () => {
  render(<App />);
  fireEvent.click(screen.getByText("Comptes"));
  expect(await screen.findByText("Ajouter un compte")).toBeTruthy();
});

it("garde le retour à la ligne et présente le dernier fragment pendant le flux", () => {
  const { container, rerender } = render(<Answer body={"~~~text\nabc\n~~~"} />);
  fireEvent.click(screen.getByRole("button", { name: "Retour à la ligne" }));
  rerender(<Answer body={"~~~text\nabcdef\n~~~"} />);
  expect(
    container.querySelector("pre.wrapCode code")?.textContent?.trim(),
  ).toBe("abcdef");
});
