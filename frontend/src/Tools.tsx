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
    if (s.updated || (s.newer && s.policy !== "never" && action !== "read"))
      tools.setState({
        notice:
          s.notice || "Codex " + s.latest + " disponible · Paramètres → Outils",
      });
    return s;
  } catch (e) {
    tools.setState({
      error: typeof e === "string" ? e : "Vérification indisponible.",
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
      notice: count + " nouveau(x) modèle(s) dans les catalogues actualisés.",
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
        await run(s.policy === "auto" ? "automatic" : "check");
    };
    void scan();
    const timer = setInterval(() => void scan(), 21600000);
    return () => clearInterval(timer);
  }, [scheduled]);
  return notice ? (
    <Toast>
      <span data-update>{notice}</span>
      <Button onClick={() => tools.setState({ notice: "" })}>Fermer</Button>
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
        Codex CLI ·{" "}
        {npm
          ? "npm global"
          : s?.method === "Standalone"
            ? "autonome"
            : "gestion manuelle"}
      </strong>
      {s && (
        <>
          <small>
            Installée · {s.installed || "non vérifiée"}{" "}
            {s.untested && "· non testée"}
            <br />
            Dernière connue · {s.latest || "—"} · Testée (protocole) ·{" "}
            {s.tested} · Minimum conversation · {s.minimum}
            <br />
            Dernière vérification ·{" "}
            {s.checked
              ? new Date(s.checked * 1000).toLocaleString("fr-FR")
              : "jamais"}
          </small>
          <Choice
            label="Mises à jour de Codex"
            disabled={busy}
            value={s.policy}
            items={[
              { value: "notify", label: "Prévenir et proposer" },
              {
                value: "auto",
                label: "Mettre à jour automatiquement",
                disabled: !npm,
              },
              { value: "never", label: "Jamais" },
            ]}
            onChange={(policy) =>
              policy === "auto"
                ? set({ configure: { policy } })
                : void run({ configure: { policy } })
            }
          />
          {!npm && (
            <p>
              {s.method === "Standalone"
                ? "Installation autonome."
                : "Installation non reconnue pour l’automatisation."}{" "}
              Fermez Codex et Roomify. Suivez la procédure Windows de
              developers.openai.com/codex/cli/ selon votre installation, sans
              modifier la politique PowerShell. Pour npm global, utilisez npm
              install -g @openai/codex@latest. Relancez puis vérifiez l’origine
              et approuvez le nouvel outil depuis Comptes → Ajouter un compte →
              Chercher l’outil.
            </p>
          )}
          {s.notice && <p>{s.notice}</p>}
          {s.previous && npm && (
            <small>
              Retour manuel après fermeture des sessions · npm install -g
              @openai/codex@{s.previous}
            </small>
          )}
        </>
      )}
      <div className="wrap">
        <Button disabled={busy} onClick={() => void run("check")}>
          {busy ? "Vérification en cours…" : "Rechercher une version de Codex"}
        </Button>
        {npm && s?.newer && (
          <Button disabled={busy} onClick={() => set("install")}>
            Mettre à jour maintenant
          </Button>
        )}
      </div>
      {progress !== undefined && (
        <div>
          <Liquid percent={progress * 50} />
          <small>
            {progress} / 2 paquets téléchargés
            {progress === 2 ? " · Installation et vérification…" : ""}
          </small>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {confirm && (
        <Modal title="Mise à jour de Codex" onClose={() => set(undefined)}>
          <p>
            {confirm === "install"
              ? "Installer la dernière version stable"
              : "Autoriser les futures mises à jour automatiques toutes les six heures"}{" "}
            via npm global ? Les sessions externes peuvent être affectées. Une
            nouvelle version peut être incompatible. Roomify remplacera
            l’empreinte approuvée après vérification et auto-test.
          </p>
          <Button
            className="primary"
            onClick={() => {
              void run(confirm);
              set(undefined);
            }}
          >
            Autoriser
          </Button>
        </Modal>
      )}
    </div>
  );
}
