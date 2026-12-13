import { useEffect, useRef, useState, type ClipboardEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Pyramid } from "./components/uiverse/Pyramid";
import { FileText, X } from "lucide-react";
import { Button, Clip, Modal } from "./ui";
type FileInfo = {
  id: string;
  name: string;
  size: number;
  image: boolean;
  preview: string;
  sensitive: boolean;
  folder: boolean;
  external: boolean;
  bytes: number;
  hash: string;
};
export function useAttachments(
  chat: string,
  blocked: boolean,
  fail: (s: string) => void,
  refresh: () => void,
) {
  const [files, set] = useState<FileInfo[]>([]),
    [over, hover] = useState(false),
    [focus, view] = useState<FileInfo>(),
    [busy, wait] = useState(false);
  const [progress, meter] = useState([0, 0]),
    cancelled = useRef(false);
  function abort() {
    cancelled.current = true;
    void invoke("attachment", { chat, source: { kind: "cancel" } }).catch(
      () => {},
    );
  }
  const mounted = useRef(false),
    tickets = useRef(new Set<string>());
  function remove(id: string) {
    tickets.current.delete(id);
    void invoke("attachment", { chat, source: { kind: "remove", id } }).catch(
      () => fail("Retrait impossible"),
    );
    set((f) => f.filter((i) => i.id !== id));
  }
  useEffect(() => {
    mounted.current = true;
    const ids = tickets.current;
    return () => {
      mounted.current = false;
      if ("__TAURI_INTERNALS__" in window)
        void invoke("attachment", { chat, source: { kind: "cancel" } }).catch(
          () => {},
        );
      for (const id of ids)
        void invoke("attachment", {
          chat,
          source: { kind: "remove", id },
        }).catch(() => {});
      ids.clear();
    };
  }, [chat]);
  async function add(source: object, images?: File[], replace?: string) {
    if (blocked || busy) return;
    cancelled.current = false;
    meter([0, 0]);
    wait(true);
    fail("");
    try {
      const next: FileInfo[] = [];
      if (images) {
        const block = 65536;
        for (const image of images) {
          for (let i = 0; i < image.size; i += block) {
            const bytes = Array.from(
              new Uint8Array(await image.slice(i, i + block).arrayBuffer()),
            );
            if (cancelled.current || !mounted.current) throw "Collage annulé.";
            next.push(
              ...(await invoke<FileInfo[]>("attachment", {
                chat,
                source: {
                  kind: "paste",
                  bytes,
                  first: i === 0,
                  last: i + block >= image.size,
                },
              })),
            );
            meter([Math.min(i + block, image.size), image.size]);
          }
        }
      } else
        next.push(
          ...(await invoke<FileInfo[]>("attachment", { chat, source })),
        );
      if (replace && next.length) {
        remove(replace);
        view(undefined);
      }

      if (!mounted.current) {
        next.forEach((f) => remove(f.id));
        return;
      }
      next.forEach((f) => tickets.current.add(f.id));
      set((old) => old.concat(next));
    } catch (e) {
      fail(typeof e === "string" ? e : "Ajout impossible.");
    } finally {
      wait(false);
    }
  }
  const handler = useRef<(payload: string) => void>(() => {});
  useEffect(() => {
    handler.current = (payload) => {
      hover(!blocked && payload === "enter");
      if (payload !== "enter" && payload !== "leave")
        void add({ kind: "drop", ticket: payload });
    };
  });
  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) return;
    const amounts = listen<[string, number, number]>(
      "roomify-progress",
      ({ payload: [id, n, sum] }) => {
        if (id === chat) meter([n, sum]);
      },
    ).catch(() => undefined);
    const promise = listen<string>("roomify-drop", (e) =>
      handler.current(e.payload),
    ).catch(() => undefined);
    return () => {
      void amounts.then((stop) => stop?.());
      void promise.then((stop) => stop?.());
    };
  }, [chat]);
  useEffect(() => {
    const pick = (e: Event) => {
      if ((e as CustomEvent).detail.chat === chat)
        void add({
          kind: (e as CustomEvent).detail.folder ? "folders" : "pick",
        });
    };
    window.addEventListener("roomify-pick", pick);
    return () => window.removeEventListener("roomify-pick", pick);
  });
  function paste(e: ClipboardEvent) {
    const images = Array.from(e.clipboardData.files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (!images.length) return;
    e.preventDefault();
    void add({}, images);
  }
  return {
    busy,
    paste,
    files,
    pick: () => void add({ kind: "pick" }),
    folders: () => void add({ kind: "folders" }),
    clear: () => files.forEach((f) => remove(f.id)),
    overlay: over && <div className="dropArea">Déposez pour joindre</div>,
    strip: (
      <>
        {busy && (
          <div className="row">
            <Pyramid />
            <span>Préparation…</span>
            {progress[1] > 0 && (
              <>
                <progress value={progress[0]} max={progress[1]} />
                {Math.floor((100 * progress[0]) / progress[1])} %
              </>
            )}
            <Button onClick={abort}>Annuler</Button>
          </div>
        )}
        {!!files.length && (
          <div className="attachments">
            {files.map((f) => (
              <div className="row" key={f.id}>
                <Button
                  title={f.preview && !f.image ? f.preview : f.name}
                  onClick={() => view(f)}
                >
                  {f.image && !f.sensitive ? (
                    <Thumbnail file={f} chat={chat} />
                  ) : (
                    <FileText />
                  )}
                  <Clip
                    text={
                      f.name + " · " + f.size.toLocaleString("fr-FR") + " o"
                    }
                  />
                </Button>
                <Button
                  disabled={blocked || busy}
                  aria-label={"Retirer " + f.name}
                  onClick={() => remove(f.id)}
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
        )}
        {focus && (
          <Modal title="Aperçu" onClose={() => view(undefined)}>
            <strong>{focus.name}</strong>
            <p>
              {focus.size.toLocaleString("fr-FR")} octets ·{" "}
              {focus.name === "Presse-papiers"
                ? "Image fournie à Codex"
                : "Chemin transmis à Codex"}
            </p>
            {focus.sensitive ? (
              <p>Contenu sensible masqué</p>
            ) : focus.image ? (
              <Thumbnail chat={chat} file={focus} />
            ) : (
              <pre>
                {focus.folder
                  ? "Dossier entier"
                  : focus.preview || "Aucun extrait texte"}
              </pre>
            )}
            <small>SHA-256 · {focus.hash}</small>
            {focus.external ? (
              <>
                <p>
                  Si Codex ne peut pas lire ce chemin externe, vous pouvez créer
                  une copie persistante dans le projet.
                </p>
                <Button
                  disabled={busy || blocked}
                  onClick={() =>
                    void add(
                      { kind: "copy", id: focus.id },
                      undefined,
                      focus.id,
                    )
                  }
                >
                  Copier dans le projet
                </Button>
              </>
            ) : (
              !focus.sensitive &&
              focus.name !== "Presse-papiers" && (
                <Button
                  disabled={busy || blocked}
                  onClick={() =>
                    void invoke("attachment", {
                      chat,
                      source: { kind: "pin", id: focus.id },
                    })
                      .then(() => {
                        remove(focus.id);
                        view(undefined);
                        refresh();
                      })
                      .catch(() =>
                        fail("Impossible de conserver cette référence."),
                      )
                  }
                >
                  Conserver pour les prochains messages
                </Button>
              )
            )}
          </Modal>
        )}
      </>
    ),
  };
}
function Thumbnail({ chat, file }: { chat: string; file: FileInfo }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [src, set] = useState(file.preview);
  useEffect(() => {
    if (src || !ref.current) return;
    const load = () =>
      void invoke<FileInfo[]>("attachment", {
        chat,
        source: { kind: "thumbnail", id: file.id },
      })
        .then((v) => set(v[0].preview))
        .catch(() => set("error"));
    if (!window.IntersectionObserver) {
      load();
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        load();
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [chat, file.id, src]);
  return (
    <span ref={ref}>
      {src && src !== "error" ? (
        <img src={src} alt="Miniature" />
      ) : (
        <FileText aria-label={src ? "Aperçu indisponible" : "Préparation"} />
      )}
    </span>
  );
}
