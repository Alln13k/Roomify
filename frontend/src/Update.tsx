import { uiText } from "./i18n";
import { Liquid } from "./components/uiverse/Liquid";
import { Glow } from "./components/uiverse/Glow";
import { createPortal } from "react-dom";
import { sound } from "./sound";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { unixDesktop } from "./platform";
import { Button, Modal, Toast } from "./ui";

const interval = 6 * 60 * 60 * 1000;
const none = uiText("aucune_mise_a_jour_disponible");
const network = uiText("connexion_impossible_verifiez_votre_acces_a");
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
      setMessage(uiText("verification_disponible_dans_l_application_windows"));
      return;
    }
    active.current = true;
    setPhase("checking");
    setMessage("");
    try {
      const result = await check({ timeout: 15000 });
      pending.current = result;
      setUpdate(result);
      announce?.(
        result
          ? uiText("roomify_2") + result.version + " " + uiText("available")
          : "",
      );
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
          httpError: uiText("le_serveur_de_mises_a_jour"),
          invalidManifest: uiText("le_manifeste_de_mise_a_jour"),
          unavailable: uiText("impossible_de_verifier_les_informations_de"),
        };
        setMessage(messages[diagnosis] ?? messages.unavailable);
      } catch {
        setMessage(uiText("impossible_de_diagnostiquer_la_verification_des"));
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
      if (unixDesktop) {
        try {
          await invoke("restart_after_update");
        } catch {
          active.current = false;
          dismiss();
          setMessage("Mise à jour installée. Relancez Roomify pour terminer.");
        }
      }
    } catch (error) {
      const reason = String(error);
      setMessage(
        installing
          ? uiText("impossible_de_lancer_l_installation")
          : /signature|verify|minisign|public key/i.test(reason)
            ? uiText("signature_invalide_installation_annulee")
            : /sending request|connect|dns/i.test(reason)
              ? network
              : uiText("telechargement_interrompu_ou_incomplet"),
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
          ? uiText("recherche_en_cours")
          : message && message !== none
            ? uiText("reessayer")
            : uiText("rechercher_des_mises_a_jour")}
      </Button>
      {message && !update && <Toast>{message}</Toast>}
    </div>
  );
  return (
    <>
      {settings && (host ? createPortal(controls, host) : controls)}
      {update && (
        <Modal
          title={uiText("installer_roomify") + update.version + " ?"}
          locked={busy}
          onClose={dismiss}
        >
          <h3>{uiText("notes_de_version")}</h3>
          <div className="prose" data-update>
            {update.body}
          </div>
          {phase === "download" && <Liquid percent={percent} />}
          {message && <Toast>{message}</Toast>}
          <div className="wrap">
            <Button disabled={busy} onClick={dismiss}>
              {uiText("plus_tard")}
            </Button>
            <Glow disabled={busy} className="primary" onClick={install}>
              <Download />
              {phase === "download"
                ? percent === undefined
                  ? uiText("telechargement")
                  : percent + " %"
                : phase === "install"
                  ? uiText("installation")
                  : message
                    ? uiText("reessayer")
                    : uiText("mettre_a_jour")}
            </Glow>
          </div>
        </Modal>
      )}
    </>
  );
}
