import { afterEach, it, expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TeamView, point } from "./TeamView";
afterEach(cleanup);
const props = (n: number) => ({
  members: Array.from({ length: n }, (_, i) => ({
    name: "Agent " + i,
    role: "Rôle",
    accountId: "test",
    account: "Nom",
    model: "Modèle",
    provider: "Test",
    phase: "idle" as const,
  })),
  links: [],
  selected: 0,
  onSelect: vi.fn(),
  objective: "Livrer",
  list: false,
});
it.each([1, 3, 5, 8, 9])(
  "positionne %i membres et garde la liste équivalente",
  (n) => {
    const p = props(n),
      v = render(<TeamView {...p} />);
    expect(!!v.container.querySelector(".teamWheel")).toBe(n <= 8);
    expect(
      new Set(p.members.map((_, i) => JSON.stringify(point(i, n)))).size,
    ).toBe(n);
    expect(v.container.querySelectorAll(".teamPulse")).toHaveLength(0);
    const names = screen.getAllByRole("button").map((b) => b.ariaLabel);
    v.rerender(<TeamView {...p} list />);
    expect(screen.getAllByRole("button").map((b) => b.ariaLabel)).toEqual(
      names,
    );
    expect(names).toHaveLength(n);
  },
);
it("n'anime que les livraisons réelles et relie les profils par identifiant", () => {
  const p = props(3);
  p.members[2].accountId = "different";
  const v = render(<TeamView {...p} links={[{ from: 0, to: 1, seq: 1 }]} />);
  expect(v.container.querySelectorAll(".teamPulse")).toHaveLength(1);
  expect(v.container.querySelectorAll("[data-shared=true]")).toHaveLength(2);
  const b = screen.getAllByRole("button");
  fireEvent.keyDown(b[0], { key: "ArrowLeft" });
  expect(document.activeElement).toBe(b[2]);
  fireEvent.click(b[2]);
  expect(p.onSelect).toHaveBeenCalledWith(2);
});
