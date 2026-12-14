import { it, expect, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { Choice } from "./Choice";
it("reprend au premier résultat après Fin sur une liste vide, sans intercepter Fin dans la recherche", () => {
  const pick = vi.fn();
  const view = render(
    <Choice
      label="Profil"
      items={Array.from({ length: 21 }, (_, i) => ({
        label: "Profil " + i,
        value: String(i),
      }))}
      value="1"
      onChange={pick}
    />,
  );
  fireEvent.click(view.getByRole("combobox"));
  const input = view.getByRole("searchbox");
  fireEvent.change(input, { target: { value: "absent" } });
  expect(fireEvent.keyDown(input, { key: "End" })).toBe(true);
  fireEvent.keyDown(view.getByRole("listbox"), { key: "End" });
  fireEvent.change(input, { target: { value: "Profil 20" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(pick).toHaveBeenCalledWith("20");
});
