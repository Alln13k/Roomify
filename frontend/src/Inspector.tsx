import { Tabs } from "./components/uiverse/Tabs";
import { Choice } from "./Choice";
import { useState, type ReactNode } from "react";
import { Button } from "./ui";
import { Files, Terminal, Paperclip, Info, X, Copy } from "lucide-react";
export function Diff({ text }: { text: string }) {
  const files = text.split(/\n(?=diff --git )/),
    [index, set] = useState(0);
  const lines = files[Math.min(files.length - 1, index)].split("\n");
  const changes = lines.map((l) =>
    /^\+(?!\+\+ )/.test(l) ? "add" : /^-(?!-- )/.test(l) ? "del" : "",
  );
  return (
    <>
      <Choice
        label="Fichier modifié"
        value={String(index)}
        onChange={(v) => set(+v)}
        items={files.map((f, i) => ({
          value: String(i),
          label: f.split("\n")[0].split(" b/").at(-1) ?? f,
        }))}
      />
      <small>
        +{changes.filter((x) => x === "add").length} / −
        {changes.filter((x) => x === "del").length} · aperçu
      </small>
      <pre>
        {lines.map((l, i) => (
          <div className={changes[i]} key={i}>
            {l || " "}
          </div>
        ))}
      </pre>
    </>
  );
}
export function Inspector({
  close,
  context,
  details,
  diff,
  output,
  tab,
  select,
}: {
  close: () => void;
  context: ReactNode;
  details: ReactNode;
  diff?: string;
  output?: string;
  tab: number;
  select: (i: number) => void;
}) {
  const [width, size] = useState(
    () => Number(localStorage.getItem("roomify.panel")) || 320,
  );
  const [copy, set] = useState("");
  const names = [
    "Fichiers modifiés",
    "Sortie des commandes",
    "Pièces jointes",
    "Informations",
  ];
  function adjust(w: number) {
    const value = Math.round(Math.max(256, Math.min(640, w)));
    size(value);
    localStorage.setItem("roomify.panel", String(value));
  }
  return (
    <aside className="inspect stack" style={{ width }}>
      <div
        className="grip"
        role="separator"
        aria-label="Largeur du panneau"
        tabIndex={0}
        aria-orientation="vertical"
        aria-valuenow={width}
        aria-valuemin={256}
        aria-valuemax={640}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") adjust(width + 16);
          if (e.key === "ArrowRight") adjust(width - 16);
        }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            adjust(innerWidth - e.clientX);
        }}
      />
      <div className="row">
        <Tabs
          label="Inspecteur"
          icons
          items={[Files, Terminal, Paperclip, Info].map((Icon, i) => ({
            name: names[i],
            icon: <Icon />,
            count: i === 0 && diff ? diff.split(/\n(?=diff --git )/).length : 0,
          }))}
          index={tab}
          onChange={select}
        />{" "}
        <span className="grow" />
        <Button onClick={close} title="Replier">
          <X />
        </Button>
      </div>
      <h3>{names[tab]}</h3>
      {tab === 0 ? (
        diff ? (
          <Diff key={diff.slice(0, 100)} text={diff} />
        ) : (
          <p>Aucune modification signalée.</p>
        )
      ) : tab === 1 ? (
        output ? (
          <>
            <Button
              onClick={() =>
                void navigator.clipboard
                  .writeText(output)
                  .then(() => set("Copié"))
                  .catch(() => set("Copie impossible"))
              }
            >
              <Copy />
              {copy || "Copier"} · 64 Kio max.
            </Button>
            <pre>{output}</pre>
          </>
        ) : (
          <p>Aucune sortie.</p>
        )
      ) : tab === 2 ? (
        context
      ) : (
        details
      )}
    </aside>
  );
}
