import { effectProfile } from "./effectProfile";
import { Sky } from "./Sky";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { AboutDocument, App } from "./App";
import { Answer, HistoryRow } from "./Conversation";
import { act } from "react";

it("virtualise hors écran, protège le focus et libère l’observateur", () => {
  let notify!: (visible: boolean) => void;
  const disconnect = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(update: (events: unknown[]) => void) {
        notify = (isIntersecting) =>
          update([{ isIntersecting, boundingClientRect: { height: 145 } }]);
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  try {
    const view = render(
      <HistoryRow>
        <button>message</button>
      </HistoryRow>,
    );
    const button = screen.getByRole("button");
    button.focus();
    act(() => notify(false));
    expect(document.activeElement).toBe(button);
    button.blur();
    act(() => notify(false));
    expect(screen.queryByRole("button")).toBeNull();
    expect(view.container.firstElementChild?.getAttribute("style")).toContain(
      "145px",
    );
    act(() => notify(true));
    expect(screen.getByRole("button").textContent).toBe("message");
    view.unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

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

it("limits automatic Mac compositing while respecting explicit effects", () => {
  expect(effectProfile("Automatique", true, 4)).toBe("Minimale");
  expect(effectProfile("Automatique", true, 12)).toBe("Équilibrée");
  expect(effectProfile("Automatique", false, 12)).toBe("Élevée");
  expect(effectProfile("Élevée", true, 4)).toBe("Élevée");
  const view = render(<Sky staticSky />);
  expect(view.container.querySelector("svg")).toBeNull();
  view.rerender(<Sky />);
  expect(view.container.querySelector("feTurbulence")).toBeTruthy();
});
