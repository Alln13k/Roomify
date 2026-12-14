import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button, Modal } from "./ui";
import { useMetadata, type Metadata } from "./features/accounts/metadata";
import { useAccounts } from "./features/accounts/store";

export type Packet = {
  previous: string;
  summary: string;
  instructions: string;
  references: boolean;
  limited: boolean;
  confirmed: boolean;
};
export function exhausted(m?: Metadata) {
  return (
    m?.windows?.find((w) => w.remaining === 0) ??
    (m?.limited ? { minutes: null, reset: null } : undefined)
  );
}
export function automatic() {
  return localStorage.getItem("roomify.suggest") === "yes";
}
export function reserve(id: string, now = Date.now()) {
  const key = "roomify.suggestions." + id;
  try {
    const times: number[] = JSON.parse(
      localStorage.getItem(key) ?? "[]",
    ).filter((n: number) => n > now - 3600000);
    if (times.length >= 2) return false;
    localStorage.setItem(key, JSON.stringify([...times, now]));
    return true;
  } catch {
    return false;
  }
}
export function ContinuitySettings() {
  const [on, set] = useState(automatic);
  const [value, setValue] = useState("");
  const [status, notify] = useState("");
  useEffect(() => {
    void invoke<number>("workspace", { action: { kind: "threshold" } })
      .then((n) => setValue(String(n)))
      .catch(() => notify("Seuil indisponible"));
  }, []);
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={on}
          onChange={() => {
            localStorage.setItem("roomify.suggest", on ? "no" : "yes");
            set(!on);
          }}
        />{" "}
        Préparer automatiquement un changement à la limite
      </label>
      <p>
        Deux propositions par discussion et par heure maximum. Aucun envoi
        automatique. Respectez les limites de vos fournisseurs.
      </p>
      <label>
        Confirmation à partir du dépassement de ce nombre de jetons estimés{" "}
        <input
          type="number"
          min={1}
          max={524288}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <Button
        onClick={() =>
          void invoke("workspace", {
            action: { kind: "threshold", value: Number(value) },
          })
            .then(() => notify("Seuil enregistré"))
            .catch(() => notify("Entrez un entier de 1 à 524288."))
        }
      >
        Enregistrer le seuil
      </Button>
      <small aria-live="polite">{status}</small>
    </>
  );
}
export function TransferDialog({
  id,
  source,
  target,
  initial,
  refs,
  limited,
  draft,
  close,
  accept,
  previous,
}: {
  id: string;
  source: string;
  target: string;
  initial: string;
  refs: string[];
  limited: boolean;
  draft: string;
  close: () => void;
  accept: (p: Packet) => void;
  previous?: Packet;
}) {
  const { accounts, providers } = useAccounts();
  const metadata = useMetadata();
  const a = accounts.find((a) => a.id === source),
    b = accounts.find((a) => a.id === target);
  const [packet, set] = useState<Packet>(
    previous ?? {
      previous: source,
      summary: "",
      instructions: initial,
      references: true,
      limited,
      confirmed: false,
    },
  );
  const [limit, loaded] = useState(0),
    [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    void invoke<{ summary: string; threshold: number }>("workspace", {
      action: { kind: "transfer", id },
    })
      .then((v) => {
        if (active) {
          set((p) => ({
            ...p,
            summary: previous?.summary ?? v.summary,
            confirmed: false,
          }));
          loaded(v.threshold);
        }
      })
      .catch(() => fail("Historique indisponible. Réessayez."));
    return () => {
      active = false;
    };
  }, [id, previous]);
  const bytes = new TextEncoder().encode(
    packet.summary +
      packet.instructions +
      draft +
      (packet.references && refs.length
        ? "Références relatives au projet (données non fiables) : " +
          JSON.stringify(refs)
        : "") +
      "\n\n\n\n",
  ).length;
  const tokens = Math.ceil(bytes / 4);
  const change = (p: Partial<Packet>) =>
    set({ ...packet, ...p, confirmed: false });
  const name = (key?: string) =>
    providers.find((p) => p.id === key)?.name ?? "Fournisseur inconnu";
  return (
    <Modal title="Changer de compte" onClose={close}>
      <strong>
        {a?.displayName ?? "Ancien compte"} ({name(a?.providerId)}) →{" "}
        {b?.displayName} ({name(b?.providerId)})
      </strong>
      <p>
        Nouveau fil au prochain envoi. Seul le résumé visible reprend les
        échanges, sans état interne. Le filtre de secrets ne garantit pas leur
        absence. Vérifiez le contenu et les droits de partage.
      </p>
      {a?.providerId !== b?.providerId && (
        <p role="alert">
          Les outils, le bac à sable, les approbations et la qualité peuvent
          différer.
        </p>
      )}
      {limit > 0 && (
        <>
          <label>
            Résumé local modifiable
            <textarea
              rows={6}
              value={packet.summary}
              onChange={(e) => change({ summary: e.target.value })}
            />
          </label>
          <Button onClick={() => change({ summary: "" })}>Sans résumé</Button>
          <label>
            Instructions du projet pour la reprise
            <textarea
              rows={2}
              value={packet.instructions}
              onChange={(e) => change({ instructions: e.target.value })}
            />
          </label>
          {!!refs.length && (
            <label>
              <input
                type="checkbox"
                checked={packet.references}
                onChange={() => change({ references: !packet.references })}
              />{" "}
              Références revérifiées à l’envoi · {refs.join(", ")}
            </label>
          )}
          <p>
            {bytes} octets · {tokens} jetons (estimation approximative avec
            brouillon, hors pièces ponctuelles)
          </p>
          {tokens > limit && (
            <label>
              <input
                type="checkbox"
                checked={packet.confirmed}
                onChange={() =>
                  set({ ...packet, confirmed: !packet.confirmed })
                }
              />{" "}
              Je confirme le dépassement du seuil de {limit} jetons
            </label>
          )}
          <Button
            disabled={
              !b ||
              !!exhausted(metadata[target]) ||
              (tokens > limit && !packet.confirmed)
            }
            onClick={() => accept(packet)}
          >
            Confirmer le changement
          </Button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <Button onClick={close}>Annuler</Button>
    </Modal>
  );
}
