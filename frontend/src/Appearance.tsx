import { labelText } from "./i18n";
import { uiText } from "./i18n";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { quotaSettings } from "./Quota";
import { Choice } from "./Choice";
import { Toggle } from "./components/uiverse/Toggle";
import { useSyncExternalStore } from "react";
export const appearance = create(
  persist(
    () => ({
      theme: uiText("windows") as string,
      accent: uiText("glacier") as string,
      compact: false,
      customBase: "#151e30",
      customAccent: "#a4cdff",
    }),
    {
      name: "roomify.surface.1",
      merge: (saved, initial) => {
        const pref = { ...initial, ...(saved as typeof initial) };
        if (pref.theme === uiText("givre")) pref.theme = uiText("ciel");
        if (
          pref.theme === uiText("graphite") ||
          pref.theme === uiText("minuit")
        )
          pref.theme = uiText("nuit");
        return pref;
      },
    },
  ),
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
  if (theme === "Black") return "#f2f2f2";
  return (tones[accent] ?? tones.Glacier)[
    Number(
      theme === uiText("nuit") || theme === "Black" || theme === "Personnalisé",
    )
  ];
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
  return theme === uiText("windows")
    ? dark
      ? uiText("nuit")
      : uiText("ciel")
    : theme;
}
export function Appearance() {
  const { theme, accent, compact, customBase, customAccent } = appearance(),
    active = useTheme(),
    period = quotaSettings((s) => s.period);
  return (
    <div className="themePick">
      <div className="stack">
        <strong>{uiText("theme")}</strong>
        <Choice
          label={uiText("theme")}
          items={[
            uiText("windows"),
            uiText("ciel"),
            uiText("nuit"),
            "Black",
            "Personnalisé",
          ].map((value) => ({
            value,
            label: value === "Personnalisé" ? uiText("custom") : value,
          }))}
          value={theme}
          onChange={(theme) => appearance.setState({ theme })}
        />
        <Toggle
          label={uiText("theme_nuit")}
          value={active === uiText("nuit")}
          change={(on) =>
            appearance.setState({ theme: on ? uiText("nuit") : uiText("ciel") })
          }
        />
      </div>
      {theme === "Personnalisé" && (
        <div className="stack">
          <strong>{labelText("custom_theme")}</strong>
          <label>
            {labelText("background_color")}{" "}
            <input
              type="color"
              value={customBase}
              onChange={(e) =>
                appearance.setState({ customBase: e.target.value })
              }
            />
          </label>
          <label>
            {labelText("accent_color")}{" "}
            <input
              type="color"
              value={customAccent}
              onChange={(e) =>
                appearance.setState({ customAccent: e.target.value })
              }
            />
          </label>
          <small>{labelText("choose_a_dark_background_and_a")}</small>
        </div>
      )}
      <div className="stack">
        <strong>{uiText("accent")}</strong>
        <Choice
          label={uiText("accent")}
          items={Object.keys(tones).map((value) => ({ value, label: value }))}
          value={accent}
          onChange={(accent) => appearance.setState({ accent })}
        />
      </div>
      <div className="stack">
        <strong>{uiText("densite")}</strong>
        <Choice
          label={uiText("densite")}
          items={[uiText("confortable"), uiText("compacte")].map((value) => ({
            value,
            label: value,
          }))}
          value={compact ? uiText("compacte") : uiText("confortable")}
          onChange={(v) =>
            appearance.setState({ compact: v === uiText("compacte") })
          }
        />
        <strong>{labelText("quota_gauge")}</strong>
        <Choice
          label={labelText("quota_gauge")}
          items={["5 h", "7 j", "La plus restrictive"].map((value) => ({
            value,
            label:
              value === "7 j"
                ? uiText("week")
                : value === "5 h"
                  ? value
                  : uiText("strictQuota"),
          }))}
          value={period}
          onChange={(period) => quotaSettings.setState({ period })}
        />
      </div>
    </div>
  );
}
