import { useEffect, useRef, useState, type ClipboardEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { FileText, X } from "lucide-react";
import { Button, Clip, Modal } from "./ui";
type FileInfo = {
  id: string;
  name: string;
  size: number;
  image: boolean;
  preview: string;
  sensitive: boolean;
};
export function useAttachments(
  chat: string,
  blocked: boolean,
  fail: (s: string) => void,
) {
  const [files, set] = useState<FileInfo[]>([]),
    [over, hover] = useState(false),
    [focus, view] = useState<FileInfo>(),
    [busy, wait] = useState(false);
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
      for (const id of ids)
        void invoke("attachment", {
          chat,
          source: { kind: "remove", id },
        }).catch(() => {});
      ids.clear();
    };
  }, [chat]);
  async function add(source: object) {
    if (blocked || busy) return;
    wait(true);
    fail("");
    try {
      const next = await invoke<FileInfo[]>("attachment", { chat, source });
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
    const promise = listen<string>("roomify-drop", (e) =>
      handler.current(e.payload),
    ).catch(() => undefined);
    return () => {
      void promise.then((stop) => stop?.());
    };
  }, []);
  function paste(e: ClipboardEvent) {
    const images = Array.from(e.clipboardData.files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (!images.length) return;
    e.preventDefault();
    for (const image of images) {
      if (image.size > 33554432) {
        fail("Image supérieure à 32 Mio.");
        continue;
      }
      void image
        .arrayBuffer()
        .then((buffer) =>
          add({ kind: "paste", bytes: Array.from(new Uint8Array(buffer)) }),
        )
        .catch(() => fail("Collage impossible."));
    }
  }
  return {
    busy,
    paste,
    files,
    pick: () => void add({ kind: "pick" }),
    clear: () => files.forEach((f) => remove(f.id)),
    overlay: over && <div className="dropArea">Déposez pour joindre</div>,
    strip: !!files.length && (
      <div className="attachments">
        {files.map((f) => (
          <div className="row" key={f.id}>
            <Button
              title={f.image ? f.name : f.preview || "Contenu sensible"}
              onClick={() => view(f)}
            >
              {f.image ? <img src={f.preview} alt="Miniature" /> : <FileText />}
              <Clip text={f.name + " · " + f.size + " o"} />
            </Button>
            <Button
              disabled={blocked}
              aria-label={"Retirer " + f.name}
              onClick={() => remove(f.id)}
            >
              <X />
            </Button>
          </div>
        ))}
        {focus && (
          <Modal title="Aperçu" onClose={() => view(undefined)}>
            <strong>{focus.name}</strong>
            {focus.image ? (
              <img alt={focus.name} src={focus.preview} />
            ) : (
              <>
                <small>
                  Extrait · 2 000 caractères maximum. Envoi intégral.
                </small>
                <pre>
                  {focus.sensitive ? "Contenu sensible masqué" : focus.preview}
                </pre>
              </>
            )}
          </Modal>
        )}
      </div>
    ),
  };
}
