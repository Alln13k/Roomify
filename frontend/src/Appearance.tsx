import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Tabs } from "./components/uiverse/Tabs";
import { Vertical } from "./components/uiverse/Vertical";
import { Toggle } from "./components/uiverse/Toggle";
import { useSyncExternalStore } from "react";
export const appearance = create(
  persist(() => ({ theme: "Windows", accent: "Glacier", compact: false }), {
    name: "roomify.surface.1",
    merge: (saved, initial) => {
      const pref = { ...initial, ...(saved as typeof initial) };
      if (pref.theme === "Givre") pref.theme = "Ciel";
      if (["Graphite", "Minuit"].includes(pref.theme)) pref.theme = "Nuit";
      return pref;
    },
  }),
);
const tones: Record<string, string[]> = {
  Glacier: ["#1956a2", "#a4cdff"],
  Jade: ["#00624a", "#78dfbf"],
  Lavande: ["#643bad", "#d2baff"],
  Rose: ["#963053", "#ffb5ce"],
  Ambre: ["#824407", "#ffcf87"],
  Lagune: ["#006273", "#85e1ee"],
};
export function tone(accent: string, theme: string) {
  return (tones[accent] ?? tones.Glacier)[Number(theme === "Nuit")];
}
const windows =
  typeof matchMedia === "function"
    ? matchMedia("(prefers-color-scheme: dark)")
    : undefined;
function subscribe(fn: () => void) {
  windows?.addEventListener?.("change", fn);
  return () => windows?.removeEventListener?.("change", fn);
}
export function useTheme() {
  const theme = appearance((s) => s.theme);
  const dark = useSyncExternalStore(subscribe, () => windows?.matches ?? false);
  return theme === "Windows" ? (dark ? "Nuit" : "Ciel") : theme;
}
export function Appearance() {
  const { theme, accent, compact } = appearance(),
    active = useTheme();
  return (
    <div className="themePick">
      <div className="stack">
        <strong>Thème</strong>
        <Vertical
          label="Thème"
          options={["Windows", "Ciel", "Nuit"]}
          value={theme}
          choose={(theme) => appearance.setState({ theme })}
        />
        <Toggle
          label="Thème Nuit"
          value={active === "Nuit"}
          change={(on) => appearance.setState({ theme: on ? "Nuit" : "Ciel" })}
        />
      </div>
      <div className="stack">
        <strong>Accent</strong>
        <Vertical
          colors={(name) => tone(name, active)}
          label="Accent"
          options={Object.keys(tones)}
          value={accent}
          choose={(accent) => appearance.setState({ accent })}
        />
      </div>
      <div className="stack">
        <strong>Densité</strong>
        <Tabs
          label="Densité"
          items={[{ name: "Confortable" }, { name: "Compacte" }]}
          index={+compact}
          onChange={(i) => appearance.setState({ compact: !!i })}
        />
      </div>
    </div>
  );
}
