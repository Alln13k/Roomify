import { useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { Button, Modal, Toast } from "./ui";
import { RefreshCw } from "lucide-react";

export function UpdateButton() {
  const [notice, setNotice] = useState("");
  const [update, setUpdate] = useState<Update | null>(null);
  const [busy, setBusy] = useState(false);
  async function lookup() {
    if (!isTauri()) {
      setNotice("Vérification disponible dans l’application Windows.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const result = await check({ timeout: 15000 });
      if (result) setUpdate(result);
      else setNotice("Roomify est à jour.");
    } catch {
      setNotice("Vérification impossible. Vérifiez la connexion et réessayez.");
    } finally {
      setBusy(false);
    }
  }
  async function dismiss() {
    if (busy) return;
    setUpdate(null);
    await update
      ?.close()
      .catch(() => setNotice("Impossible de libérer la mise à jour."));
  }
  async function install() {
    if (!update) return;
    setBusy(true);
    setNotice("");
    try {
      await update.downloadAndInstall();
    } catch {
      setNotice(
        "Échec du téléchargement, de la signature ou de l’installation. Réessayez.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button className="primary" disabled={busy} onClick={lookup}>
        <RefreshCw />
        {busy ? "Vérification…" : "Rechercher des mises à jour"}
      </Button>
      {notice && !update && <Toast>{notice}</Toast>}
      {update && (
        <Modal
          title={"Nouvelle version disponible · " + update.version}
          onClose={dismiss}
        >
          <p>{update.body}</p>
          {notice && <Toast>{notice}</Toast>}
          <Button disabled={busy} onClick={dismiss}>
            Me le rappeler plus tard
          </Button>
          <Button disabled={busy} className="primary" onClick={install}>
            {busy ? "Installation…" : "Mettre à jour"}
          </Button>
        </Modal>
      )}
    </>
  );
}
