import { uiText } from "./../../i18n";
import { create } from "zustand";
export type Metadata = {
  models: string[];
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
export function remaining(info?: Metadata) {
  return (
    info?.windows
      .map((w) => {
        const duration = w.minutes
          ? w.minutes % 1440 === 0
            ? w.minutes / 1440 + " j"
            : w.minutes % 60 === 0
              ? w.minutes / 60 + " h"
              : w.minutes + " min"
          : w.primary
            ? uiText("primaryWindow")
            : uiText("secondaryWindow");
        return (
          w.remaining +
          uiText("balance") +
          duration +
          ")" +
          (w.reset
            ? uiText("reinitialisation") +
              new Date(w.reset * 1000).toLocaleString("fr-FR")
            : "")
        );
      })
      .join(" · ") || uiText("non_disponible")
  );
}
