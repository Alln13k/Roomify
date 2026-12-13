import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Tabs } from "./Tabs";
import { Vertical } from "./Vertical";
import { Square } from "./Square";
import { Toggle } from "./Toggle";
import { Round } from "./Round";
import { MessageBox } from "./MessageBox";
import { Bell } from "./Bell";
import { CardMenu } from "./CardMenu";
import { Glass } from "./Glass";
import { Glow } from "./Glow";
import { Star } from "./Star";
import { AI } from "./AI";
import { Generating } from "./Generating";
import { Liquid } from "./Liquid";
import { Cubes } from "./Cubes";
import { Pyramid } from "./Pyramid";
import { Peg } from "./Peg";
const invoke = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@tauri-apps/api/core", () => ({ invoke }));
afterEach(cleanup);
it("Tabs · suit les flèches et la taille réelle de la liste", () => {
  const change = vi.fn();
  render(
    <Tabs
      label="Test"
      index={0}
      items={["A", "B", "C", "D"].map((name, count) => ({ name, count }))}
      onChange={change}
    />,
  );
  fireEvent.keyDown(screen.getByText("A"), { key: "ArrowLeft" });
  expect(change).toHaveBeenCalledWith(3);
  expect(document.activeElement?.textContent).toBe("D3");
});
it("Vertical · indique la sélection et active la dernière option", () => {
  const choose = vi.fn();
  render(
    <Vertical
      label="Thèmes"
      value="B"
      options={["A", "B", "C", "D", "E"]}
      choose={choose}
    />,
  );
  expect(screen.getByText("B").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByText("E"));
  expect(choose).toHaveBeenCalledWith("E");
});
for (const Control of [Round, Square, Toggle])
  it(Control.name + " · le libellé active le champ focalisable", () => {
    const change = vi.fn();
    render(<Control label="Choisir" value={false} change={change} />);
    const el = screen.getByLabelText("Choisir");
    el.focus();
    expect(document.activeElement).toBe(el);
    fireEvent.click(screen.getByText("Choisir"));
    expect(change).toHaveBeenCalledWith(true);
  });
for (const Control of [Glass, Glow, Bell])
  it(Control.name + " · le clic respecte disabled", () => {
    const click = vi.fn();
    const view = render(<Control aria-label="Ouvrir" onClick={click} />);
    fireEvent.click(screen.getByLabelText("Ouvrir"));
    view.rerender(<Control aria-label="Ouvrir" disabled onClick={click} />);
    fireEvent.click(screen.getByLabelText("Ouvrir"));
    expect(click).toHaveBeenCalledOnce();
  });
it("CardMenu · respecte les actions du contexte", () => {
  const remove = vi.fn();
  render(
    <CardMenu>
      <button className="danger" onClick={remove}>
        Retirer
      </button>
    </CardMenu>,
  );
  fireEvent.click(screen.getByText("Retirer"));
  expect(remove).toHaveBeenCalledOnce();
});
it("MessageBox · permet une saisie multiligne", () => {
  render(
    <MessageBox>
      <textarea aria-label="Message" />
    </MessageBox>,
  );
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "A\nB" } });
  expect(screen.getByDisplayValue(/^A B$/)).toBeTruthy();
});
it("Star · délègue seulement une destination fixe à Rust", () => {
  render(<Star />);
  fireEvent.click(screen.getByRole("button"));
  expect(invoke.mock.calls).toEqual([["open_repository"]]);
  expect(screen.getByRole("button").textContent).not.toMatch(/\d/);
});
it("Liquid · ne simule aucun avancement", () => {
  const view = render(<Liquid />);
  expect(screen.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(
    false,
  );
  view.rerender(<Liquid percent={63} />);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
    "63",
  );
  expect(
    view.container.querySelector<HTMLElement>(".liquid-fill")?.style.width,
  ).toBe("63%");
});
it("AI · passe de la latence au flux sans deuxième indicateur", () => {
  const view = render(<AI />);
  expect(screen.getByText("R")).toBeTruthy();
  view.rerender(<AI small />);
  expect(view.container.querySelectorAll(".rmx-AI")).toHaveLength(1);
  expect(view.container.querySelector("[data-small=true]")).toBeTruthy();
});
it("Generating · allume chaque lettre dans l’ordre", () => {
  const v = render(<Generating />);
  expect(
    [...v.container.querySelectorAll(".loader-letter")]
      .map((e) => e.textContent)
      .join(""),
  ).toBe("Réflexion…");
});
it("Peg · les 6 SVG évitent les collisions de références", () => {
  const v = render(
    <>
      <Peg />
      <Peg />
    </>,
  );
  const ids = [...v.container.querySelectorAll("[id]")].map((el) => el.id);
  expect(v.container.querySelectorAll("svg")).toHaveLength(6);
  expect(new Set(ids).size).toBe(ids.length);
  for (const svg of v.container.querySelectorAll("svg"))
    for (const match of svg.innerHTML.matchAll(/url\(#([^)]+)\)/g))
      expect(svg.querySelector('[id="' + match[1] + '"]')).toBeTruthy();
});
for (const [Loader, selector] of [
  [Pyramid, ".side"],
  [Cubes, ".box"],
] as const)
  it(Loader.name + " · se retire après chargement", () => {
    const v = render(<Loader />);
    expect(v.container.querySelectorAll(selector)).toHaveLength(4);
    v.rerender(<></>);
    expect(v.container.childElementCount).toBe(0);
  });
