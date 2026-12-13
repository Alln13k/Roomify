import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Button } from "./ui";
import { Check } from "lucide-react";
export const appearance = create(
  persist(() => ({ theme: "Graphite", accent: "Glacier", compact: false }), {
    name: "roomify.surface.1",
  }),
);
const accents = {
  Glacier: ["#abd9ff", "#15578a"],
  Jade: ["#8ce9c6", "#096449"],
  Lavande: ["#c8baff", "#6044aa"],
  Rose: ["#ffbacf", "#973459"],
  Ambre: ["#ffd398", "#804905"],
  Lagune: ["#86e4ed", "#07606b"],
};
export function tone(accent: string, theme: string) {
  return (accents[accent as keyof typeof accents] ?? accents.Glacier)[
    Number(theme === "Givre")
  ];
}
export function Appearance() {
  const { theme, accent, compact } = appearance();
  return (
    <div className="stack">
      <div className="swatches">
        {["Graphite", "Minuit", "Givre"].map((t) => (
          <Button
            key={t}
            data-theme={t}
            aria-pressed={t === theme}
            onClick={() => appearance.setState({ theme: t })}
          >
            <span aria-hidden className="miniature">
              <i />
              <i />
              <i style={{ background: tone(accent, t) }} />
            </span>
            <span className="row">
              {t}
              {t === theme && <Check />}
            </span>
          </Button>
        ))}
      </div>
      <div className="wrap">
        <small>Accent · {accent}</small>
        {Object.keys(accents).map((a) => (
          <Button
            key={a}
            title={a}
            aria-label={a}
            aria-pressed={accent === a}
            className="pigment"
            onClick={() => appearance.setState({ accent: a })}
          >
            <span style={{ background: tone(a, theme) }} />
          </Button>
        ))}
      </div>
      <div className="wrap">
        <small>Densité</small>
        {["Confortable", "Compacte"].map((t, i) => (
          <Button
            key={t}
            aria-pressed={Number(compact) === i}
            onClick={() => appearance.setState({ compact: !!i })}
          >
            {t}
          </Button>
        ))}
      </div>
    </div>
  );
}
