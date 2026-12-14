import { locale } from "./i18n";
import { uiText } from "./i18n";
import { useState } from "react";
import {
  CircleCheck,
  CircleHelp,
  TriangleAlert,
  OctagonAlert,
} from "lucide-react";
import {
  useMetadata,
  remaining,
  quotaView,
} from "./features/accounts/metadata";
import { Modal } from "./ui";
import { create } from "zustand";
import { persist } from "zustand/middleware";
export const quotaSettings = create(
  persist(() => ({ period: "5 h" }), { name: "roomify.quota.1" }),
);
export function Quota({ id }: { id?: string }) {
  const meta = useMetadata((s) => (id ? s[id] : undefined)),
    [open, set] = useState(false);
  const { n, label, warning } = quotaView(
    meta,
    quotaSettings((s) => s.period),
  );
  const detail =
    (!meta?.windows?.length
      ? uiText("quota_non_disponible")
      : remaining(meta)) +
    (meta?.updated
      ? uiText("actualise_le") + new Date(meta.updated).toLocaleString(locale)
      : "");
  const Icon =
    n === null
      ? CircleHelp
      : n <= 10
        ? OctagonAlert
        : n <= 30
          ? TriangleAlert
          : CircleCheck;
  return (
    <>
      <button
        type="button"
        className="meter"
        data-level={
          n === null
            ? "unknown"
            : warning || n <= 10
              ? "critical"
              : n <= 30
                ? "low"
                : "ok"
        }
        title={detail}
        aria-label={detail}
        onClick={() => set(true)}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          aria-hidden
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            strokeDasharray={n === null ? "2 2" : undefined}
            opacity={n === null ? 1 : 0.18}
          />
          {n !== null && (
            <circle
              transform="rotate(-90 12 12)"
              cx="12"
              cy="12"
              r="10"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - n}
            />
          )}
        </svg>
        <Icon size={14} />
        <span key={n}>
          {n === null
            ? uiText("quota_non_disponible")
            : (label === "7 j" ? uiText("week") : label) + " · " + n + " %"}
        </span>
        {warning && <strong>{warning}</strong>}
      </button>
      {open && (
        <Modal title={uiText("quota_du_compte")} onClose={() => set(false)}>
          <p>{detail}</p>
        </Modal>
      )}
    </>
  );
}
