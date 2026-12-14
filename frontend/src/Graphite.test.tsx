import { afterEach, it, expect, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { mixer, mix } from "./sound";
import { Button, Modal } from "./ui";
import { Diff } from "./Inspector";
import { fuzzy } from "./Projects";
import { App } from "./App";
import "./i18n";
afterEach(() => {
  cleanup();
  mix.setState(mix.getInitialState());
  localStorage.clear();
});
it("limite les sons, pondère les catégories et respecte le silence", () => {
  const play = mixer();
  expect(play("clic", 0, false)).toBeCloseTo(0.26 * 0.65);
  expect(play("clic", 150, false)).toBe(0);
  expect(play("fin", 210, true)).toBe(0);
  expect(play("autorisation", 220, true)).toBeCloseTo(0.26);
  mix.setState({ master: 50, Notifications: 40 });
  expect(play("fin", 400, false)).toBeCloseTo(0.2);
  mix.setState({ enabled: false });
  expect(play("erreur", 500, true)).toBe(0);
});
it("ouvre le dialogue sur le refus et garde un nom accessible", () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const close = vi.fn();
  render(
    <Modal title="Accord" onClose={close}>
      <Button data-initial>Refuser</Button>
      <Button>Accepter</Button>
    </Modal>,
  );
  const dialog = screen.getByRole("dialog", { name: "Accord" });
  expect(document.activeElement).toBe(screen.getByText("Refuser"));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(close).toHaveBeenCalledOnce();
});
it("navigue dans le diff sans compter ses en-têtes", () => {
  render(
    <Diff
      text={
        "diff --git a/a b/a\n--- a/a\n+++ b/a\n+ok\n-old\ndiff --git a/b b/b\n+new"
      }
    />,
  );
  expect(screen.getByText(/\+1 \/ −1/)).toBeTruthy();
  fireEvent.click(screen.getByRole("combobox"));
  fireEvent.click(screen.getByRole("option", { name: "b" }));
  expect(screen.getByText("+new")).toBeTruthy();
  expect(screen.queryByText("+ok")).toBeNull();
});
it("recherche floue ordonnée et profil sans mouvement", () => {
  expect(fuzzy("Nouvelle conversation", "nvco")).toBe(true);
  expect(fuzzy("Comptes", "stp")).toBe(false);
  const { container } = render(<App />);
  fireEvent.click(screen.getByText("Paramètres"));
  fireEvent.click(screen.getByLabelText("Aucune animation"));
  expect(container.querySelector(".app")?.getAttribute("data-still")).toBe(
    "true",
  );
  fireEvent.change(screen.getByLabelText("Rechercher une section"), {
    target: { value: "sons" },
  });
  expect(screen.queryByText("Apparence")).toBeNull();
  expect(screen.getByLabelText("Activer les sons")).toBeTruthy();
});
it("conserve un contraste AA sur le verre au-dessus du blanc", () => {
  const lum = (v: number[]) =>
    v
      .map((x) => x / 255)
      .reduce(
        (a, c, i) =>
          a +
          [0.2126, 0.7152, 0.0722][i] *
            (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
        0,
      );
  const glass = [24, 28, 35].map(
    (x) => (x * 0.95 + 255 * 0.05) * (247 / 255) + 8,
  );
  expect((lum([168, 177, 192]) + 0.05) / (lum(glass) + 0.05)).toBeGreaterThan(
    4.5,
  );
});
it("applique Ciel, Jade et la densité compacte et les conserve", () => {
  const view = render(<App />);
  fireEvent.click(screen.getByText("Paramètres"));
  for (const [name, title] of [
    ["Thème", "Ciel"],
    ["Accent", "Jade"],
    ["Densité", "Compacte"],
  ]) {
    fireEvent.click(screen.getByRole("combobox", { name }));
    fireEvent.click(screen.getByRole("option", { name: title }));
  }
  const root = view.container.querySelector(".app")!;
  expect(root.getAttribute("data-theme")).toBe("Ciel");
  expect(root.getAttribute("data-compact")).toBe("true");
  expect(JSON.parse(localStorage.getItem("roomify.surface.1")!).state).toEqual({
    theme: "Ciel",
    customBase: "#151e30",
    customAccent: "#a4cdff",
    accent: "Jade",
    compact: true,
  });
});
it("applique le thème Black et conserve un accent monochrome", async () => {
  const { tone } = await import("./Appearance");
  const view = render(<App />);
  fireEvent.click(screen.getByText("Paramètres"));
  fireEvent.click(screen.getByRole("combobox", { name: "Thème" }));
  fireEvent.click(screen.getByRole("option", { name: "Black" }));
  const root = view.container.querySelector(".app")! as HTMLElement;
  expect(root.dataset.theme).toBe("Black");
  expect(tone("Jade", "Black")).toBe("#f2f2f2");
  expect(tone("Rose", "Black")).toBe("#f2f2f2");
  expect(root.style.getPropertyValue("--accent")).toBe("#f2f2f2");
});
