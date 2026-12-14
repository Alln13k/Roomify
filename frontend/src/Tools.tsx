import { locale } from "./i18n";
import { labelText } from "./i18n";
import { useMode } from "./Conversation";
import { uiText } from "./i18n";
import { listen } from "@tauri-apps/api/event";
import { Liquid } from "./components/uiverse/Liquid";
import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { useMetadata } from "./features/accounts/metadata";
import { create } from "zustand";
import { Choice } from "./Choice";
import { Button, Modal, Toast } from "./ui";
import { refreshCatalog } from "./features/accounts/service";
import { useAccounts } from "./features/accounts/store";
type Status = {
  policy: string;
  method: string;
  installed?: string;
  minimum: string;
  latest?: string;
  checked?: number;
  tested: string;
  newer: boolean;
  untested: boolean;
  notice: string;
  updated: boolean;
  previous?: string;
  history?: string[];
};
type Action =
  | "read"
  | "check"
  | "install"
  | "automatic"
  | { configure: { policy: string } };
export const tools = create(() => ({
  progress: undefined as number | undefined,
  busy: false,
  error: "",
  status: null as Status | null,
  notice: "",
}));
async function run(action: Action) {
  if (tools.getState().busy) return;
  if (
    (action === "automatic" || action === "install") &&
    useMode.getState().id
  ) {
    tools.setState({ notice: labelText("conversation_open_update_postponed") });
    return;
  }
  tools.setState({ busy: true, error: "", progress: undefined });
  const stop =
    (action === "automatic" || action === "install") &&
    "__TAURI_INTERNALS__" in window
      ? await listen<number>("roomify-tool-progress", (e) =>
          tools.setState({ progress: e.payload }),
        ).catch(() => undefined)
      : undefined;
  try {
    const s = await invoke<Status>("tool_update", {
      provider: "openai.codex",
      action,
    });
    tools.setState({ status: s });
    if (s.updated) {
      await useAccounts.getState().refresh();
      await Promise.all(
        useAccounts
          .getState()
          .accounts.filter(
            (a) =>
              a.enabled &&
              a.lifecycle === "active" &&
              a.providerId === "openai.codex",
          )
          .map((a) => refreshCatalog(a.id)),
      );
    }
    if (
      s.updated ||
      (action === "automatic" && s.notice) ||
      (s.newer && s.policy !== "never" && action !== "read")
    )
      tools.setState({
        notice:
          s.notice ||
          uiText("codex_2") + s.latest + uiText("disponible_parametres_outils"),
      });
    return s;
  } catch (e) {
    tools.setState({
      ...(action === "automatic" && typeof e === "string" ? { notice: e } : {}),
      error: typeof e === "string" ? e : uiText("verification_indisponible"),
    });
  } finally {
    stop?.();
    tools.setState({ busy: false, progress: undefined });
  }
}
export async function toolApproved(providerId: string) {
  const ids = useAccounts
    .getState()
    .accounts.filter(
      (a) =>
        a.providerId === providerId && a.enabled && a.lifecycle === "active",
    )
    .map((a) => a.id);
  const snapshot = () =>
    new Map(ids.map((id) => [id, useMetadata.getState()[id]?.models ?? []]));
  const before = snapshot();
  await Promise.all(ids.map(refreshCatalog));
  const after = snapshot();
  const count = ids.reduce(
    (sum, id) =>
      sum +
      (after.get(id) ?? []).filter((model) => !before.get(id)?.includes(model))
        .length,
    0,
  );
  if (count)
    tools.setState({
      notice: count + uiText("nouveau_x_modele_s_dans_les"),
    });
  if (isTauri()) await run("read");
}
export function ToolMonitor() {
  const loaded = useAccounts((s) => s.loaded),
    checking = useAccounts((s) => s.checking);
  const waiting = Object.values(checking).some(Boolean);
  const [scheduled, schedule] = useState(false);
  const { notice } = tools();
  useEffect(() => {
    if (!loaded || waiting || scheduled || !isTauri()) return;
    schedule(true);
  }, [loaded, waiting, scheduled]);
  useEffect(() => {
    if (!scheduled) return;
    const scan = async () => {
      const s = await run("read");
      if (s?.installed && s.policy !== "never")
        await run(
          s.policy === "auto" && !useMode.getState().id ? "automatic" : "check",
        );
    };
    void scan();
    const timer = setInterval(() => void scan(), 21600000);
    return () => clearInterval(timer);
  }, [scheduled]);
  return notice ? (
    <Toast>
      <span data-update>{notice}</span>
      <Button onClick={() => tools.setState({ notice: "" })}>
        {uiText("fermer")}
      </Button>
    </Toast>
  ) : null;
}
export function Tools() {
  const { status: s, busy, error, progress } = tools();
  const [confirm, set] = useState<Action>();
  const npm = s?.method === "Npm";
  return (
    <div className="stack">
      <strong>
        {uiText("codex_cli")}{" "}
        {npm
          ? labelText("npm_isolated_roomify_installation")
          : s?.method === uiText("standalone")
            ? uiText("standaloneLabel")
            : uiText("manualManagement")}
      </strong>
      {s && (
        <>
          <small>
            {uiText("installee")}
            {s.installed || uiText("non_verifiee")}{" "}
            {s.untested && uiText("non_testee")}
            <br />
            {uiText("derniere_connue")}
            {s.latest || "—"}
            {uiText("testee_protocole")} {s.tested}
            {uiText("minimum_conversation")}
            {s.minimum}
            <br />
            {uiText("derniere_verification")}{" "}
            {s.checked
              ? new Date(s.checked * 1000).toLocaleString(locale)
              : uiText("neverChecked")}
          </small>
          <Choice
            label={uiText("mises_a_jour_de_codex")}
            disabled={busy}
            value={s.policy}
            items={[
              { value: "notify", label: uiText("offerPolicy") },
              {
                value: "auto",
                label: uiText("automatique"),
              },
              { value: "never", label: uiText("manualPolicy") },
            ]}
            onChange={(policy) =>
              policy === "auto"
                ? set({ configure: { policy } })
                : void run({ configure: { policy } })
            }
          />
          {!npm && (
            <p>
              {s.method === uiText("standalone")
                ? uiText("installation_autonome")
                : uiText(
                    "installation_non_reconnue_pour_l_automatisation",
                  )}{" "}
              {uiText("fermez_codex_et_roomify_suivez_la")}
            </p>
          )}
          {s.notice && <p>{s.notice}</p>}
          {npm && (
            <small>
              {labelText("separate_roomify_installation_other_sessions_keep")}
            </small>
          )}
          {s.previous && (
            <small>
              {labelText("previous_version_kept")} {s.previous}
            </small>
          )}
          {!npm && (
            <small>
              {labelText(
                "automatic_installation_unavailable_automatic_mode_will",
              )}
            </small>
          )}
          <details>
            <summary>{labelText("update_history")}</summary>
            {s.history?.length
              ? s.history.map((entry, i) => <p key={i}>{entry}</p>)
              : labelText("no_operations_recorded")}
          </details>
        </>
      )}
      <div className="wrap">
        <Button disabled={busy} onClick={() => void run("check")}>
          {busy
            ? uiText("verification_en_cours")
            : uiText("rechercher_une_version_de_codex")}
        </Button>
        {npm && s?.newer && (
          <Button disabled={busy} onClick={() => set("install")}>
            {uiText("mettre_a_jour_maintenant")}
          </Button>
        )}
      </div>
      {progress !== undefined && (
        <div>
          <Liquid percent={progress * 50} />
          <small>
            {progress}
            {uiText("2_paquets_telecharges")}
            {progress === 2 ? uiText("installation_et_verification") : ""}
          </small>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {confirm && (
        <Modal
          title={uiText("mise_a_jour_de_codex")}
          onClose={() => set(undefined)}
        >
          <p>
            {confirm === "install"
              ? uiText("installer_la_derniere_version_stable")
              : uiText("autoriser_les_futures_mises_a_jour")}{" "}
            {uiText("via_npm_global_les_sessions_externes")}
          </p>
          <Button
            className="primary"
            onClick={() => {
              void run(confirm);
              set(undefined);
            }}
          >
            {uiText("autoriser")}
          </Button>
        </Modal>
      )}
    </div>
  );
}
