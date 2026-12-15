import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import { Button, Modal } from "../../ui";
import { locale } from "../../i18n";
import type { Account } from "./service";

type Review = {
  name: string;
  description: string;
  hash: string;
  ticket: string;
  files: Record<string, string>;
};
type Skill = {
  name: string;
  description: string;
  enabled: boolean;
  owned: boolean;
  scope: string;
};
type Library = { entries: Skill[]; incomplete: boolean };
const labels =
  locale === "en-US"
    ? {
        title: "Codex skills",
        folder: "Folder",
        zip: "ZIP archive",
        load: "Review GitHub repository",
        refresh: "Refresh",
        view: "Review files",
        disable: "Disable",
        active: "Enabled",
        inactive: "Disabled",
        shared: "Outside this account · read only",
        empty: "No skills reported.",
        incomplete: "Codex reported discovery errors.",
        error:
          "Check the CLI, package and account. Refresh the list before trying again.",
        confirm: "Enable on this account",
        warning:
          "Skills contain third-party instructions and may include scripts. Check every file before enabling. No scripts run during installation.",
        read: "I have reviewed all files and trust this content.",
        cancel: "Cancel",
        source: "Public GitHub repository URL",
        builtins: ["Concise answers", "Code review", "Test design"],
        included: "Roomify templates",
        missing: "Choose an active Codex account.",
        script: "Script",
        loading: "Loading…",
        account: "Account",
        hint: "Single skill at the root, UTF-8 text files only. No overwrite. Review expires in 15 minutes.",
      }
    : {
        title: "Skills Codex",
        folder: "Dossier",
        zip: "Archive ZIP",
        load: "Examiner le dépôt GitHub",
        refresh: "Actualiser",
        view: "Examiner les fichiers",
        disable: "Désactiver",
        active: "Activé",
        inactive: "Désactivé",
        shared: "Hors de ce compte · lecture seule",
        empty: "Aucun skill signalé.",
        incomplete: "Codex a signalé des erreurs de découverte.",
        error:
          "Vérifiez la CLI, le paquet et le compte. Actualisez la liste avant de réessayer.",
        confirm: "Activer sur ce compte",
        warning:
          "Un skill contient des instructions tierces et peut inclure des scripts. Vérifiez chaque fichier avant activation. Aucun script exécuté à l’installation.",
        read: "J’ai examiné tous les fichiers et je fais confiance à ce contenu.",
        cancel: "Annuler",
        source: "URL du dépôt public GitHub",
        builtins: ["Réponses concises", "Revue de code", "Écriture de tests"],
        included: "Modèles Roomify",
        missing: "Choisissez un compte Codex actif.",
        script: "Script",
        loading: "Chargement…",
        account: "Compte",
        hint: "Un seul skill à la racine, fichiers texte UTF-8 uniquement. Aucun écrasement. La revue expire après 15 minutes.",
      };
export function Skills({ accounts }: { accounts: Account[] }) {
  const choices = accounts.filter(
    (a) =>
      a.enabled && a.lifecycle === "active" && a.providerId === "openai.codex",
  );
  const [open, show] = useState(false);
  const [id, choose] = useState("");
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const [url, setUrl] = useState("");
  const [library, set] = useState<Library>();
  const [review, inspect] = useState<Review>();
  const [accepted, approve] = useState(false);
  const [seen, mark] = useState<string[]>([]);
  if (!choices.length) return null;
  const user = choices.find((a) => a.id === id);
  async function run(action: string, value = "", account = id) {
    wait(true);
    fail(false);
    const request = <T,>(kind: string, arg = "") =>
      invoke<T>("manage_skills", { action: kind, value: arg, account });
    try {
      if (action === "list" || action === "disable" || action === "confirm") {
        if (action !== "list") await request(action, value);
        inspect(undefined);
        set(await request<Library>("list"));
      } else if (action === "cancel") {
        inspect(undefined);
        await request("cancel");
      } else {
        const candidate = await request<Review | null>(action, value);
        if (candidate) {
          inspect(candidate);
          approve(false);
          mark(["SKILL.md"]);
        }
      }
    } catch {
      fail(true);
      inspect(undefined);
      set(undefined);
    } finally {
      wait(false);
    }
  }
  function select(account: string) {
    choose(account);
    set(undefined);
    inspect(undefined);
    setUrl("");
    void run("list", "", account);
  }
  const ready =
    review && Object.keys(review.files).every((name) => seen.includes(name));
  return (
    <>
      <Button
        onClick={() => {
          show(true);
          select(choices[0].id);
        }}
      >
        {labels.title}
      </Button>
      {open && (
        <Modal
          title={labels.title}
          locked={busy}
          onClose={() => {
            if (review) void run("cancel");
            show(false);
          }}
        >
          <label>
            {labels.account}
            <select
              disabled={busy || !!review}
              value={id}
              onChange={(e) => select(e.target.value)}
            >
              {choices.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName}
                </option>
              ))}
            </select>
          </label>
          {failed && <p role="alert">{labels.error}</p>}
          {busy && <p role="status">{labels.loading}</p>}
          {!user ? (
            <p>{labels.missing}</p>
          ) : review ? (
            <div className="stack" style={{ overflowWrap: "anywhere" }}>
              <strong>
                {review.name} · {user.displayName}
              </strong>
              <p>{labels.warning}</p>
              <small>SHA-256 · {review.hash}</small>
              <strong>SKILL.md</strong>
              <pre className="document">{review.files["SKILL.md"]}</pre>
              {Object.entries(review.files)
                .filter(([name]) => name !== "SKILL.md")
                .map(([name, body]) => (
                  <details
                    key={name}
                    onToggle={(e) => {
                      if (e.currentTarget.open)
                        mark((previous) =>
                          previous.includes(name)
                            ? previous
                            : [...previous, name],
                        );
                    }}
                  >
                    <summary>
                      {/scripts\/|\.(ps1|py|sh|js|bat|cmd)$/i.test(name)
                        ? labels.script + " · "
                        : ""}
                      {name}
                    </summary>
                    <pre className="document">{body}</pre>
                  </details>
                ))}
              <label>
                <input
                  type="checkbox"
                  checked={accepted}
                  disabled={!ready || busy}
                  onChange={(e) => approve(e.target.checked)}
                />
                {labels.read}
              </label>
              <div className="wrap">
                <Button disabled={busy} onClick={() => void run("cancel")}>
                  {labels.cancel}
                </Button>
                <Button
                  disabled={!ready || !accepted || busy}
                  onClick={() => void run("confirm", review.ticket)}
                >
                  {labels.confirm}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <Button disabled={busy} onClick={() => void run("list")}>
                {labels.refresh}
              </Button>
              {library?.incomplete && <small>{labels.incomplete}</small>}
              {library?.entries.length === 0 && <small>{labels.empty}</small>}
              {library?.entries.map((s, i) => (
                <div
                  className="stack"
                  style={{ overflowWrap: "anywhere" }}
                  key={i}
                >
                  <strong>
                    {s.name} · {s.enabled ? labels.active : labels.inactive}
                  </strong>
                  <p>{s.description}</p>
                  {s.owned ? (
                    <div className="wrap">
                      <Button
                        disabled={busy}
                        onClick={() => void run("inspect", s.name)}
                      >
                        {labels.view}
                      </Button>
                      {s.enabled && (
                        <Button
                          disabled={busy}
                          onClick={() => void run("disable", s.name)}
                        >
                          {labels.disable}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <small>
                      {s.scope} · {labels.shared}
                    </small>
                  )}
                </div>
              ))}
              {library && (
                <>
                  <strong>{labels.included}</strong>
                  <div className="wrap">
                    {["concise", "review", "tests"].map((kind, i) => (
                      <Button
                        disabled={busy}
                        key={kind}
                        onClick={() => void run("original", kind)}
                      >
                        {labels.builtins[i]}
                      </Button>
                    ))}
                  </div>
                  <small>{labels.hint}</small>
                  <div className="wrap">
                    <Button disabled={busy} onClick={() => void run("folder")}>
                      {labels.folder}
                    </Button>
                    <Button disabled={busy} onClick={() => void run("zip")}>
                      {labels.zip}
                    </Button>
                  </div>
                  <input
                    type="url"
                    aria-label={labels.source}
                    placeholder={labels.source}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <Button
                    disabled={busy || !url.trim()}
                    onClick={() => void run("github", url.trim())}
                  >
                    {labels.load}
                  </Button>
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
