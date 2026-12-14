import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { Button, Modal } from "./ui";
import { displayPath } from "./display";

export type Diagnostic = {
  accountId?: string;
  version: string;
  cwd: string;
  home?: string;
  profile?: { trust: string; source: string; config: string; sandbox: string };
  policy: string;
  sandbox: string;
  readiness: string;
  cause: string | null;
  temporaryMxc?: boolean;
  probe?: boolean;
  saved?: boolean;
};

type Action = "inspect" | "probe" | "trust" | "mxc";

export function BuildDiagnostic({
  id,
  accountId,
  account,
  last,
  automatic,
  mxc,
  onMxc,
  onClose,
  onResult,
}: {
  id: string;
  accountId: string;
  account?: string;
  last?: Diagnostic;
  automatic: boolean;
  mxc: boolean;
  onMxc: (v: boolean) => void;
  onClose: () => void;
  onResult: (d: Diagnostic) => void;
}) {
  const [local, setLocal] = useState<Diagnostic>();
  const [busy, setBusy] = useState(true);
  const [error, fail] = useState("");
  const [copied, copy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let live = true;
    void invoke<Diagnostic>("build_diagnostic", {
      id,
      accountId,
      action: "inspect",
      automatic,
      mxc: false,
    })
      .then((d) => {
        if (live && d?.accountId === accountId) setLocal(d);
      })
      .catch((e) => {
        if (live)
          fail(typeof e === "string" ? e : "Lecture du profil impossible.");
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [id, accountId, automatic]);

  const event =
    last?.accountId === accountId || !last?.accountId ? last : undefined;
  const state = event ?? local;
  const profile = local?.profile ?? event?.profile;
  const unsafe = profile?.config === "illisible ou non sûr";
  const report = state
    ? [
        "Codex " + state.version + " · profil Roomify isolé",
        displayPath(state.cwd),
        "config.toml · " + (profile?.config ?? "inconnu"),
        "Confiance locale · " +
          (profile?.trust ?? "inconnu") +
          " (" +
          (profile?.source ?? "indisponible") +
          ")",
        "windows.sandbox · " + (profile?.sandbox ?? "inconnu"),
        "Politique demandée · " + state.policy + " / user",
        "Bac à sable demandé · workspace-write" +
          (state.temporaryMxc ? " · MXC temporaire" : ""),
        "Réponse · " + state.sandbox,
        "Windows · " + state.readiness,
        state.cause ??
          (state.sandbox === "workspaceWrite"
            ? "Protections confirmées au démarrage du fil. Écriture réelle non testée."
            : "Cliquez sur Revérifier pour interroger Codex sans envoyer de message."),
      ].join("\n")
    : "";
  async function run(action: Action) {
    setBusy(true);
    fail("");
    copy(false);
    setSaved(false);
    try {
      const result = await invoke<Diagnostic>("build_diagnostic", {
        id,
        accountId,
        action,
        automatic,
        mxc: action === "probe" && mxc,
      });
      if (result.accountId !== accountId) throw Error();
      setSaved(!!result.saved);
      setLocal(result);
      onResult(result);
      if (result.saved) onMxc(false);
    } catch (e) {
      fail(typeof e === "string" ? e : "Impossible de vérifier le profil.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Diagnostic Build" locked={busy} onClose={onClose}>
      <strong>
        {account} ·{" "}
        {event
          ? event.probe
            ? "Dernière sonde"
            : "Dernier envoi Build"
          : "Profil local"}
      </strong>
      {report && (
        <>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {report}
          </pre>
          <Button
            onClick={() =>
              void navigator.clipboard
                .writeText(report)
                .then(() => copy(true))
                .catch(() => fail("Copie impossible."))
            }
          >
            {copied ? "Copié" : "Copier"}
          </Button>
        </>
      )}
      <p>
        Roomify lit le config.toml de ce compte uniquement. Une entrée absente
        ne signifie pas un refus. Les règles de Windows, de l’organisation ou du
        projet peuvent modifier le résultat.
      </p>
      {unsafe ? (
        <p>
          Lecture refusée. Vérifiez le format TOML et les liens de fichiers.
          Aucun changement autorisé.
        </p>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={mxc}
              disabled={busy}
              onChange={(e) => onMxc(e.target.checked)}
            />{" "}
            Essayer MXC temporairement pour cette conversation
          </label>
          <p>
            Si votre PC le permet, cochez cette option puis revérifiez. Cette
            sonde ouvre un fil éphémère, sans message ni commande dans le
            projet. Si elle échoue, décochez l’option et restez en Plan.
          </p>
          <Button disabled={busy || !local} onClick={() => void run("probe")}>
            Revérifier
          </Button>
          {profile?.sandbox === "absent" && local && (
            <>
              <p>
                Pour conserver MXC sur ce compte, testez-le temporairement avec
                Revérifier. Après un test concluant, confirmez séparément le
                changement dans la fenêtre Windows. Cette action ne donne pas
                confiance au dossier.
              </p>
              <Button
                disabled={
                  busy ||
                  !mxc ||
                  !state?.temporaryMxc ||
                  state.readiness !== "ready" ||
                  state.sandbox !== "workspaceWrite" ||
                  !!state.cause
                }
                onClick={() => void run("mxc")}
              >
                Configurer MXC pour ce compte…
              </Button>
            </>
          )}
          {profile?.source === "aucune entrée locale" && local && (
            <details>
              <summary>Confiance du dossier</summary>
              <p>
                Accorder la confiance peut activer des programmes définis par ce
                projet. Vérifiez son contenu avant de confirmer. La confiance
                seule ne configure pas le bac à sable.
              </p>
              <Button disabled={busy} onClick={() => void run("trust")}>
                Faire confiance à ce dossier…
              </Button>
            </details>
          )}
          {(state?.readiness === "updateRequired" ||
            state?.readiness === "notConfigured" ||
            profile?.sandbox === "elevated") && (
            <details open={state?.readiness === "updateRequired"}>
              <summary>Configuration élevée de Windows</summary>
              <p>
                Le mode elevated nécessite une préparation approuvée par un
                administrateur. Si votre organisation le demande, fermez Roomify
                et utilisez la procédure officielle de Codex pour ce même
                utilisateur et ce profil. Cette opération peut modifier Windows.
                Roomify ne lance aucune élévation.
              </p>
              {local?.home && (
                <>
                  <p>
                    Dans PowerShell, après vérification de la CLI officielle et
                    de votre identité Windows, la commande de configuration de
                    Codex 0.177.4 est
                  </p>
                  <pre
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                  >
                    {"codex sandbox setup --elevated --current-user --codex-home '" +
                      displayPath(local.home).replaceAll("'", "''") +
                      "'"}
                  </pre>
                </>
              )}
              <p>
                Relancez Roomify puis revérifiez. Source officielle ·
                developers.openai.com/codex/windows/
              </p>
            </details>
          )}
        </>
      )}
      {busy && <p role="status">Vérification en cours…</p>}
      {saved && (
        <p role="status">
          Réglage relu dans le profil. Consultez le résultat de la nouvelle
          sonde avant de choisir Build.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </Modal>
  );
}
