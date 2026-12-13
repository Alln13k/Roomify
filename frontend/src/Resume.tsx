import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { ArrowRightLeft } from "lucide-react";
import { useAccounts } from "./features/accounts/store";
import { useMetadata } from "./features/accounts/metadata";
import { displayPath, failure } from "./display";
import { Button, Modal } from "./ui";

export type Transfer = {
  target: string;
  changes: string[];
  digest: string;
  attachments: string;
  message: string;
  name: string;
};
type Payload = {
  instructions: string;
  input: string;
  cwd: string;
  bytes: number;
  tokens: number;
  digest: string;
  attachments: string;
};
export function Limit({ id, name }: { id: string; name: string }) {
  const windows = useMetadata((s) => s[id]?.windows);
  const exhausted = windows?.filter(
    (w) => w.remaining === 0 && (!w.reset || w.reset * 1000 > Date.now()),
  );
  if (!exhausted?.length) return null;
  return (
    <div role="note">
      Quota à 0 % lors de la dernière vérification · {name}.{" "}
      {exhausted.map((w, i) => (
        <span key={i}>
          {w.reset
            ? "Réinitialisation annoncée le " +
              new Date(w.reset * 1000).toLocaleString("fr-FR")
            : "Réinitialisation non précisée"}
          .{" "}
        </span>
      ))}
      Vérifiez le compte avant de réessayer. Ne contournez pas les limites du
      fournisseur.
    </div>
  );
}
export function Resume({
  id,
  source,
  write,
  diff,
  submit,
}: {
  id: string;
  source: string;
  write: boolean;
  diff?: string;
  submit: (v: Transfer) => void;
}) {
  const { accounts, checking, statuses } = useAccounts();
  const metadata = useMetadata();
  const choices = accounts.filter(
    (a) =>
      a.id !== source &&
      a.enabled &&
      a.lifecycle === "active" &&
      a.providerId === "openai.codex" &&
      a.authMethod === "account" &&
      !checking[a.id] &&
      statuses[a.id] === "connected" &&
      !metadata[a.id]?.windows.some((w) => w.remaining === 0),
  );
  const [open, show] = useState(false),
    [target, pick] = useState(""),
    [message, set] = useState(""),
    [error, fail] = useState(""),
    [preview, display] = useState<Payload>(),
    [busy, wait] = useState(false);
  const dest = choices.find((a) => a.id === target);
  const changes = Array.from(
    new Set(
      (diff ?? "")
        .split("\n")
        .filter((l) => l.startsWith("diff --git ") && l.includes(" b/"))
        .map((l) => l.split(" b/").at(-1)!),
    ),
  );
  function close() {
    show(false);
    display(undefined);
    pick("");
    set("");
    fail("");
  }
  async function prepare() {
    wait(true);
    fail("");
    try {
      display(
        await invoke<Payload>("workspace", {
          action: {
            kind: "resume",
            id,
            choice: { target, changes, message, write },
          },
        }),
      );
    } catch (e) {
      fail(failure(e).message);
    } finally {
      wait(false);
    }
  }
  if (!choices.length && !open) return null;
  return (
    <>
      <Button
        title="Continuer avec un autre compte"
        aria-label="Continuer avec un autre compte"
        onClick={() => show(true)}
      >
        <ArrowRightLeft />
      </Button>
      {open && (
        <Modal
          title="Continuer avec un autre compte"
          locked={busy}
          onClose={close}
        >
          <p>
            Un nouveau fil Codex sera ouvert. L’historique local reste ici.
            Aucun état privé ni action interrompue ne sera transféré
            automatiquement. Utilisez uniquement un compte autorisé, jamais pour
            contourner une limite.
          </p>
          <label>
            Compte destinataire
            <select
              disabled={busy}
              value={target}
              onChange={(e) => {
                pick(e.target.value);
                display(undefined);
              }}
            >
              <option value="">Choisir un compte</option>
              {choices.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName} · {a.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nouvelle demande
            <textarea
              disabled={busy}
              value={message}
              onChange={(e) => {
                set(e.target.value);
                display(undefined);
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          {!preview ? (
            <Button
              disabled={busy || !dest || !message.trim()}
              onClick={() => void prepare()}
            >
              Prévisualiser sans envoyer
            </Button>
          ) : (
            <>
              <p>
                {write ? "Écriture" : "Lecture seule"} · Modèle choisi par Codex
                · {preview.bytes} octets · {preview.tokens} jetons (estimation
                approximative)
              </p>
              <h3>Dossier transmis à la CLI</h3>
              <div>{displayPath(preview.cwd)}</div>
              <h3>Instructions du projet</h3>
              <pre>{preview.instructions || "Aucune"}</pre>
              <h3>Message complet transmis</h3>
              <pre>{preview.input}</pre>
              <Button
                className="primary"
                disabled={!dest}
                onClick={() => {
                  if (!dest) return;
                  submit({
                    target,
                    changes,
                    message,
                    digest: preview.digest,
                    attachments: preview.attachments,
                    name: dest.displayName,
                  });
                  close();
                }}
              >
                Confirmer et envoyer à {dest?.displayName}
              </Button>
            </>
          )}
          <Button disabled={busy} onClick={close}>
            Annuler
          </Button>
        </Modal>
      )}
    </>
  );
}
