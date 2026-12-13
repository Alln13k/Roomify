import { Liquid } from "./components/uiverse/Liquid";
import { Glow } from "./components/uiverse/Glow";
import { createPortal } from "react-dom";
import { sound } from "./sound";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { Button, Modal, Toast } from "./ui";

const interval = 6 * 60 * 60 * 1000;
const none = "Aucune mise à jour disponible";
const network = "Connexion impossible. Vérifiez votre accès à Internet.";
export function Updates({
  settings,
  announce,
}: {
  settings: boolean;
  announce?: (v: string) => void;
}) {
  const active = useRef(false);
  const pending = useRef<Update | null>(null);
  const [update, setUpdate] = useState<Update | null>(null);
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<
    "idle" | "checking" | "download" | "install"
  >("idle");
  const [percent, setPercent] = useState<number>();
  const busy = phase !== "idle";

  async function lookup() {
    if (active.current || pending.current) return;
    if (!isTauri()) {
      setMessage("Vérification disponible dans l’application Windows.");
      return;
    }
    active.current = true;
    setPhase("checking");
    setMessage("");
    try {
      const result = await check({ timeout: 15000 });
      pending.current = result;
      setUpdate(result);
      announce?.(result ? "Roomify " + result.version + " disponible" : "");
      if (result) sound("miseÀJour");
      if (!result) setMessage(none);
    } catch (error) {
      void error;
      try {
        const diagnosis = await invoke<
          "network" | "httpError" | "invalidManifest" | "unavailable"
        >("diagnose_update_server");
        const messages = {
          network,
          httpError: "Le serveur de mises à jour a répondu avec une erreur.",
          invalidManifest: "Le manifeste de mise à jour est invalide.",
          unavailable:
            "Impossible de vérifier les informations de mise à jour.",
        };
        setMessage(messages[diagnosis] ?? messages.unavailable);
      } catch {
        setMessage(
          "Impossible de diagnostiquer la vérification des mises à jour.",
        );
      }
    } finally {
      active.current = false;
      setPhase("idle");
    }
  }
  useEffect(() => {
    if (!isTauri()) return;
    void lookup();
    const timer = setInterval(lookup, interval);
    return () => {
      clearInterval(timer);
      void pending.current?.close().catch(() => {});
    };
  }, []);
  function dismiss() {
    if (active.current) return;
    void pending.current?.close().catch(() => {});
    pending.current = null;
    setUpdate(null);
    announce?.("");
    setMessage("");
  }
  async function install() {
    if (!update || active.current) return;
    active.current = true;
    setMessage("");
    setPhase("download");
    setPercent(undefined);
    let received = 0,
      total = 0,
      installing = false;
    try {
      // Tauri validates the signature before download resolves.
      await update.download(
        (event) => {
          if (event.event === "Started") total = event.data.contentLength ?? 0;
          if (event.event === "Progress") {
            received += event.data.chunkLength;
            if (total)
              setPercent(Math.min(100, Math.floor((100 * received) / total)));
          }
        },
        { timeout: 120000 },
      );
      if (total && received !== total) throw Error("incomplete");
      installing = true;
      setPhase("install");
      await update.install({ restartAfterInstall: true });
    } catch (error) {
      const reason = String(error);
      setMessage(
        installing
          ? "Impossible de lancer l’installation."
          : /signature|verify|minisign|public key/i.test(reason)
            ? "Signature invalide. Installation annulée."
            : /sending request|connect|dns/i.test(reason)
              ? network
              : "Téléchargement interrompu ou incomplet.",
      );
    } finally {
      active.current = false;
      setPhase("idle");
    }
  }
  const [host, place] = useState<Element | null>(null);
  useEffect(() => {
    const node = document.querySelector("#update-host");
    if (node !== host) place(node);
  });
  const controls = (
    <div className="stack">
      <Button disabled={busy} onClick={lookup}>
        <Download />
        {phase === "checking"
          ? "Recherche en cours…"
          : message && message !== none
            ? "Réessayer"
            : "Rechercher des mises à jour"}
      </Button>
      {message && !update && <Toast>{message}</Toast>}
    </div>
  );
  return (
    <>
      {settings && (host ? createPortal(controls, host) : controls)}
      {update && (
        <Modal
          title={"Installer Roomify " + update.version + " ?"}
          locked={busy}
          onClose={dismiss}
        >
          <h3>Notes de version</h3>
          <div className="prose" data-update>
            {update.body}
          </div>
          {phase === "download" && <Liquid percent={percent} />}
          {message && <Toast>{message}</Toast>}
          <div className="wrap">
            <Button disabled={busy} onClick={dismiss}>
              Plus tard
            </Button>
            <Glow disabled={busy} className="primary" onClick={install}>
              <Download />
              {phase === "download"
                ? percent === undefined
                  ? "Téléchargement…"
                  : percent + " %"
                : phase === "install"
                  ? "Installation…"
                  : message
                    ? "Réessayer"
                    : "Mettre à jour"}
            </Glow>
          </div>
        </Modal>
      )}
    </>
  );
}
