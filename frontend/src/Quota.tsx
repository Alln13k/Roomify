import { useAccounts } from "./features/accounts/store";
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
  const { n, label, warning, short, week } = quotaView(
    meta,
    quotaSettings((s) => s.period),
  );
  const supported = useAccounts(
    (s) =>
      s.providers.find(
        (p) => p.id === s.accounts.find((a) => a.id === id)?.providerId,
      )?.capabilities?.quota,
  );
  const reason =
    supported === false
      ? locale === "en-US"
        ? "This adapter has no verified quota source."
        : "Aucune source de quota vérifiée pour cet outil."
      : locale === "en-US"
        ? "No usable window for this period."
        : "Aucune fenêtre de quota exploitable pour cette période.";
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
        title={n === null && id ? detail + " · " + reason : detail}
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
        <span key={n} title={n === null && id ? reason : undefined}>
          {n === null
            ? uiText("quota_non_disponible")
            : (label === "7 j" ? uiText("week") : label) + " · " + n + " %"}
        </span>
        {warning && <strong>{warning}</strong>}
      </button>
      {open && (
        <Modal title={uiText("quota_du_compte")} onClose={() => set(false)}>
          {supported !== false && (
            <div className="quotaWindows">
              {[short, week].map((w, i) => {
                const time = new Date((w?.reset ?? 0) * 1000);
                return (
                  <section className="quotaWindow" key={i}>
                    <div className="row">
                      <strong className="grow">
                        {i ? uiText("week") : "5 h"}
                      </strong>
                      <b>{w ? w.remaining + " %" : uiText("unavailable")}</b>
                    </div>
                    {w && (
                      <div className="quotaScale" aria-hidden>
                        <span
                          style={{
                            transform: "scaleX(" + w.remaining / 100 + ")",
                          }}
                        />
                      </div>
                    )}
                    {w?.reset && Number.isFinite(time.getTime()) ? (
                      <small>
                        ↻{" "}
                        {time.toLocaleString(locale, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </small>
                    ) : null}
                  </section>
                );
              })}
            </div>
          )}
          <p>{detail}</p>
          {n === null && <p>{reason}</p>}
        </Modal>
      )}
    </>
  );
}
