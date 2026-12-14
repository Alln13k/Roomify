import { it, expect } from "vitest";
import { quotaView, remaining } from "./features/accounts/metadata";
const a = { primary: false, remaining: 100, minutes: 300, reset: 1700000000 };
const b = { primary: true, remaining: 0, minutes: 10080, reset: 1700000001 };
it("reconnaît les durées, même inversées, et signale le blocage hebdomadaire", () => {
  for (const windows of [
    [a, b],
    [b, a],
  ]) {
    const data = { models: [], windows };
    expect(quotaView(data)).toMatchObject({
      label: "5 h",
      n: 100,
      warning: expect.stringContaining("blocage"),
    });
    expect(quotaView(data, "7 j").n).toBe(0);
    expect(quotaView(data, "La plus restrictive").n).toBe(0);
    expect(remaining(data)).toContain(
      new Date(1700000001000).toLocaleString("fr-FR"),
    );
  }
});
it("ne déduit aucune durée manquante ou ambiguë", () => {
  for (const windows of [
    [b],
    [{ ...a, minutes: null }],
    [{ ...a, remaining: -1 }],
    [a, a],
    [],
  ]) {
    const data = { models: [], windows };
    expect(quotaView(data).n).toBeNull();
    expect(quotaView(data, "La plus restrictive").n).toBeNull();
  }
  expect(remaining({ models: [], windows: [a] })).toContain("7 j indisponible");
});
