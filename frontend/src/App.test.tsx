import { afterEach, expect, it } from "vitest";
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import { App } from "./App";
afterEach(cleanup);
it("retient le profil et la réduction des animations", () => {
  render(<App />);
  fireEvent.click(screen.getByText("Paramètres"));
  fireEvent.click(screen.getByText("Minimale"));
  expect(screen.getByText("Minimale").getAttribute("aria-pressed")).toBe(
    "true",
  );
  fireEvent.click(screen.getByRole("switch", { name: "Animations réduites" }));
  expect(
    screen
      .getByRole("switch", { name: "Animations réduites" })
      .getAttribute("aria-checked"),
  ).toBe("true");
  expect(JSON.parse(localStorage.getItem("roomify.display.v1")!).state).toEqual(
    { level: "Minimale", reduce: true },
  );
});
it("distingue la prévisualisation web de la version Windows", async () => {
  render(<App />);
  fireEvent.click(screen.getByText("Paramètres"));
  fireEvent.click(screen.getByText("Rechercher des mises à jour"));
  expect((await screen.findByRole("status")).textContent).toContain("Windows");
});
