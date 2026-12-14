import { locale } from "../../i18n";
import { uiText } from "./../../i18n";
import { create } from "zustand";
export type Metadata = {
  models: string[];
  limited?: boolean;
  updated?: number;
  efforts?: Record<string, string[]>;
  images?: string[];
  automatic?: string;
  windows: {
    primary: boolean;
    remaining: number;
    minutes: number | null;
    reset: number | null;
  }[];
};
export const useMetadata = create<Record<string, Metadata>>(() => ({}));
export function quotaView(info?: Metadata, preference = "5 h") {
  function read(minutes: number) {
    const rows = Array.isArray(info?.windows)
      ? info.windows.filter((w) => w?.minutes === minutes)
      : [];
    const w = rows[0];
    return rows.length === 1 &&
      Number.isFinite(w.remaining) &&
      w.remaining >= 0 &&
      w.remaining <= 100
      ? w
      : null;
  }
  const short = read(300),
    week = read(10080);
  const label =
    preference === "La plus restrictive"
      ? short && week
        ? week.remaining < short.remaining
          ? "7 j"
          : "5 h"
        : "Indisponible"
      : preference;
  const n =
    (label === "7 j" ? week : label === "5 h" ? short : null)?.remaining ??
    null;
  const warning =
    week && week.remaining <= 10
      ? week.remaining === 0
        ? uiText("blockedQuota")
        : uiText("lowQuota")
      : "";
  return { n, label, warning, short, week };
}
export function remaining(info?: Metadata) {
  if (!info?.windows?.length) return uiText("non_disponible");
  const { short, week, warning } = quotaView(info);
  return [short, week]
    .map((w, i) => {
      const duration = i ? uiText("week") : "5 h";
      if (!w) return duration + " " + uiText("unavailable");
      const date = new Date((w.reset ?? 0) * 1000);
      return (
        w.remaining +
        uiText("balance") +
        duration +
        ")" +
        uiText("reinitialisation") +
        (w.reset && Number.isFinite(date.getTime())
          ? date.toLocaleString(locale)
          : uiText("unavailable"))
      );
    })
    .concat(warning ? [warning] : [])
    .join(" · ");
}

export function footerQuota(info: Metadata) {
  const { short, week } = quotaView(info);
  return [short, week]
    .map((w, i) => {
      const label = i ? uiText("week") : "5 h";
      if (!w) return label + " " + uiText("unavailable");
      const time = new Date((w.reset ?? 0) * 1000);
      return (
        label +
        " · " +
        w.remaining +
        " % ↻ " +
        (w.reset && Number.isFinite(time.getTime())
          ? time.toLocaleTimeString(locale, {
              hour: "2-digit",
              minute: "2-digit",
            })
          : uiText("unavailable"))
      );
    })
    .join("   /   ");
}
