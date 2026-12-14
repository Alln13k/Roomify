import { it, expect, afterEach } from "vitest";
import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import i18n from "./i18n";
import { App } from "./App";
afterEach(async () => {
  cleanup();
  await i18n.changeLanguage("fr");
});
it("compare chaque clé i18next sans utiliser le repli français", () => {
  const fr = i18n.getResourceBundle("fr", "translation");
  const en = i18n.getResourceBundle("en", "translation");
  expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  for (const section of Object.keys(fr)) {
    expect(Object.keys(fr[section]).sort()).toEqual(
      Object.keys(en[section]).sort(),
    );
    for (const k of Object.keys(fr[section])) {
      expect(en[section][k].trim()).toBeTruthy();
      expect(en[section][k].match(/{{.+?}}/g)).toEqual(
        fr[section][k].match(/{{.+?}}/g),
      );
    }
  }
});
it("navigue en anglais et conserve la taille, la langue et le choix de l’orbe", async () => {
  await i18n.changeLanguage("en");
  const { container } = render(<App />);
  fireEvent.click(screen.getByText("Settings"));
  fireEvent.click(screen.getByRole("combobox", { name: "Text size" }));
  fireEvent.click(screen.getByRole("option", { name: "16 px" }));
  expect(document.documentElement.style.fontSize).toBe("16px");
  fireEvent.click(screen.getByRole("switch", { name: "Glass orb" }));
  expect(container.querySelector(".app")?.getAttribute("data-orb")).toBe(
    "false",
  );
  fireEvent.click(screen.getByRole("combobox", { name: "Language" }));
  fireEvent.click(screen.getByRole("option", { name: "English" }));
  expect(localStorage.getItem("roomify.language")).toBe("en");
  expect(screen.getByText(/manual management/)).toBeTruthy();
  expect(screen.getByText("16 KiB")).toBeTruthy();
  expect(screen.getByText("Copy diagnostics")).toBeTruthy();
  expect(screen.getByText("Third-party licenses")).toBeTruthy();
});
