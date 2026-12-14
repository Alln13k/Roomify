import { Choice } from "./Choice";
import { uiText } from "./i18n";
import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button, Modal } from "./ui";
import { Diff } from "./Inspector";

const missing = "Non fourni par le fournisseur";
export type Picture = {
  src: string;
  width: number;
  height: number;
  type: string;
};
type Entry = {
  kind: string;
  state?: string;
  command?: string;
  code?: number;
  cwd?: string;
  duration?: number;
  start?: number;
  output?: string;
  cut?: boolean;
  path?: string;
  to?: string;
  patch?: string;
  image?: string;
  references?: number;
};
export type Log = { entries: Entry[]; diff?: string; status?: string };

export function OutputLimit() {
  const [size, change] = useState(
    localStorage.getItem("roomify.output") || "16384",
  );
  return (
    <div className="wrap">
      <span>{uiText("outputSize")}</span>
      <Choice
        label={uiText("outputSize")}
        value={size}
        onChange={(value) => {
          change(value);
          localStorage.setItem("roomify.output", value);
        }}
        items={[4096, 16384, 32768, 65536].map((n) => ({
          value: String(n),
          label: n / 1024 + " Kio",
        }))}
      />
    </div>
  );
}
export function PictureView({
  initial,
  message,
  index,
}: {
  initial?: Picture;
  message?: number;
  index: number;
}) {
  const [pic, set] = useState(initial);
  const [open, zoom] = useState(false),
    [error, fail] = useState(false);
  const valid =
    pic && /^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(pic.src);
  const load = (reveal: boolean) =>
    void invoke<Picture>("project_image", { message, index, reveal })
      .then((v) => {
        if (!reveal) set(v);
      })
      .catch(() => fail(true));
  return (
    <div>
      {valid ? (
        <>
          <Button onClick={() => zoom(true)}>
            <img
              alt="Agrandir l’aperçu"
              src={pic.src}
              style={{ maxWidth: 168, maxHeight: 110 }}
            />
          </Button>
          <small>
            {pic.type} · {pic.width} × {pic.height}
          </small>
          {message && (
            <Button onClick={() => load(true)}>Ouvrir le dossier</Button>
          )}
          {open && (
            <Modal title="Aperçu" onClose={() => zoom(false)}>
              <img
                style={{ maxWidth: "100%", maxHeight: "70vh" }}
                src={pic.src}
                alt="Aperçu agrandi"
              />
            </Modal>
          )}
        </>
      ) : message && !error ? (
        <Button onClick={() => load(false)}>Afficher la miniature</Button>
      ) : null}
      {(error || (!valid && !message)) && <small>Aperçu indisponible</small>}
    </div>
  );
}
function Command({ row }: { row: Entry }) {
  const [more, set] = useState(false);
  const body = row.output || missing;
  return (
    <details>
      <summary>
        {row.state} · {row.command || missing}
      </summary>
      <pre>{row.command || missing}</pre>
      <small>
        Dossier · {row.cwd || missing} · Début observé ·{" "}
        {row.start
          ? new Date(row.start * 1000).toLocaleTimeString("fr-FR")
          : missing}{" "}
        · Durée · {row.duration != null ? row.duration + " ms" : missing} · Code
        · {row.code ?? missing}
      </small>
      <p>Sortie regroupée · flux standard et erreur non séparés</p>
      <pre>{more ? body : body.slice(0, 1200)}</pre>
      {body.length > 1200 && (
        <Button onClick={() => set(!more)}>
          {more ? "Réduire" : "Afficher davantage"}
        </Button>
      )}
      {row.cut && <small>Sortie tronquée</small>}
    </details>
  );
}
export function Activity({
  log,
  message,
  live = false,
  output,
}: {
  log?: Log;
  message?: number;
  live?: boolean;
  output?: string;
}) {
  const entries = log?.entries ?? [];
  const commands = entries.filter((e) => e.kind === "Commande");
  const files = entries.filter((e) => e.path && e.kind !== "Lecture demandée");
  const latest = entries.at(-1);
  return (
    <details className="activity">
      <summary>
        Activité ·{" "}
        {log?.status ?? (live ? (latest?.kind ?? "Préparation") : missing)}{" "}
        {live && latest?.state}
      </summary>
      <ol>
        {entries.map((e, i) => (
          <li key={i}>
            {e.kind} {e.state} {e.path} {e.to && "→ " + e.to}{" "}
            {e.command && <code>{e.command}</code>}{" "}
            {e.references != null && " · " + e.references + " référence(s)"}
          </li>
        ))}
      </ol>
      <h4>Commandes et sorties</h4>
      {commands.length ? (
        commands.map((row, i) => <Command key={i} row={row} />)
      ) : (
        <small>{missing}</small>
      )}
      {live && output && <pre>{output}</pre>}
      <h4>Fichiers et diff du fournisseur</h4>
      {!files.length && !log?.diff && <small>{missing}</small>}
      {log?.diff ? (
        <Diff text={log.diff} />
      ) : (
        files.map((e, i) =>
          e.patch ? (
            <details key={i}>
              <summary>{e.path}</summary>
              <Diff text={e.patch} />
            </details>
          ) : null,
        )
      )}
      <h4>Aperçus</h4>
      {message && entries.some((e) => e.image) ? (
        entries.map((e, i) =>
          e.image ? <PictureView key={i} message={message} index={i} /> : null,
        )
      ) : (
        <small>Aucun aperçu local disponible</small>
      )}
      {log?.status && log.status !== "Génération terminée" && (
        <p>{log.status}</p>
      )}
    </details>
  );
}
