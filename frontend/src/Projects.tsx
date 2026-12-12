import { displayPath, localDate, failure } from "./display";
import { Conversation } from "./Conversation";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAccounts } from "./features/accounts/store";
import { Button, Modal } from "./ui";

type Project = {
  id: string;
  name: string;
  folder: string;
  account: string | null;
  instructions: string;
  created: string;
  opened: string;
};
type Chat = {
  id: string;
  title: string;
  project: string;
  pinned: number;
  context: string[];
  owner: string | null;
  model?: string;
};
type Data = { projects: Project[]; chats: Chat[]; selected?: string };
export const workspace = <T,>(kind: string, args: object = {}) =>
  invoke<T>("workspace", { action: { kind, ...args } });
export function useProjects(navigate: (page: "settings" | "chat") => void) {
  const { t } = useTranslation();
  const { accounts, statuses, providers } = useAccounts();
  const [data, setData] = useState<Data>({ projects: [], chats: [] });
  const [pid, setPid] = useState("");
  const [cid, setCid] = useState("");
  const [modal, show] = useState("");
  const [error, fail] = useState("");
  const [detail, details] = useState("");
  const [actionError, actionFail] = useState("");
  const [busy, wait] = useState(false);
  const [query, search] = useState("");
  const [matches, setMatches] = useState<string[] | null>(null);
  const [filter, setFilter] = useState("");
  const [alpha, sort] = useState(false);
  const find = useRef<HTMLInputElement>(null);
  const project = data.projects.find((p) => p.id === pid);
  const chats = data.chats.filter(
    (c) => c.project === pid && (!matches || matches.includes(c.id)),
  );
  if (alpha)
    chats.sort((a, b) => b.pinned - a.pinned || a.title.localeCompare(b.title));
  const chat = data.chats.find((c) => c.project === pid && c.id === cid);
  const connected = accounts.filter(
    (a) => a.enabled && statuses[a.id] === "connected",
  );
  const owner = accounts.find(
    (a) => a.id === (chat?.owner ?? project?.account),
  );
  const ready =
    !!owner &&
    connected.includes(owner) &&
    providers.some(
      (p) => p.id === owner.providerId && p.capabilities.streaming,
    );
  async function run(kind: string, args: object = {}) {
    wait(true);
    fail("");
    actionFail("");
    try {
      const next = await workspace<Data | null>(kind, args);
      if (!next) return;
      setData(next);
      if (kind === "create" || kind === "open") {
        setPid(next.selected!);
        setCid("");
        search("");
        setFilter("");
        navigate("chat");
      }
      if (kind === "new") {
        setCid(next.selected!);
        search("");
      }
      show("");
    } catch (e) {
      const f = failure(e);
      details(f.code);
      if (modal) fail(f.message);
      else actionFail(f.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (isTauri())
      void workspace<Data>("list")
        .then(setData)
        .catch(() => actionFail(t("projects.failure")));
  }, [t]);
  useEffect(() => {
    let active = true;
    if (query)
      void workspace<string[]>("search", { query })
        .then((ids) => {
          if (active) setMatches(ids);
        })
        .catch(() => actionFail(t("projects.failure")));
    else setMatches(null);
    return () => {
      active = false;
    };
  }, [query, data, t]);
  const commands = [
    ["k", "Commandes", () => show("Commandes")],
    ["o", "Ouvrir un dossier", () => void run("create")],
    [
      "n",
      "Nouvelle conversation",
      () => {
        navigate("chat");
        show("Nouvelle conversation");
      },
    ],
    [
      "f",
      "Rechercher",
      () => {
        show("");
        navigate("chat");
        requestAnimationFrame(() => find.current?.focus());
      },
    ],
    ["p", "Changer de projet", () => show("Changer de projet")],
    [
      ",",
      "Paramètres",
      () => {
        show("");
        navigate("settings");
      },
    ],
  ] as const;
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !e.ctrlKey ||
        e.repeat ||
        busy ||
        document.querySelector("dialog[open]")
      )
        return;
      const item = commands.find((c) => c[0] === e.key.toLowerCase());
      if (item) {
        e.preventDefault();
        if (item[0] !== "n" || project) item[2]();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const projects = (
    <>
      <input
        ref={project ? undefined : find}
        type="search"
        aria-label="Rechercher un projet"
        placeholder="Projets récents"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      {data.projects
        .filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()))
        .map((p) => (
          <Button
            key={p.id}
            title={displayPath(p.folder)}
            onClick={() => void run("open", { id: p.id })}
          >
            {p.name}
          </Button>
        ))}
    </>
  );
  const technical = (
    <details>
      <summary>Détails techniques</summary>
      <p>Code {detail}</p>
    </details>
  );
  const alert = error && (
    <div role="alert">
      {error}
      {technical}
    </div>
  );
  const forget = modal === "Retirer le projet",
    remove = modal === "Supprimer la conversation",
    edit = modal === "Modifier le projet",
    rename = modal === "Renommer";
  const sidebar = (
    <div className="projects">
      <Button onClick={() => show("Commandes")}>Ctrl+K · Commandes</Button>
      <Button disabled={busy} onClick={() => void run("create")}>
        + {t("projects.open")}
      </Button>
      {projects}
      {busy && <small role="status">Chargement…</small>}

      {modal && (
        <Modal
          title={modal}
          locked={busy}
          onClose={() => {
            show("");
            fail("");
          }}
        >
          {modal === "Commandes" ? (
            commands.slice(1).map(([key, title, act]) => (
              <Button
                key={key}
                disabled={key === "n" && !project}
                onClick={act}
              >
                {title} · Ctrl+{key.toUpperCase()}
              </Button>
            ))
          ) : modal === "Changer de projet" ? (
            projects
          ) : (
            <form
              className="account-form"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const name = String(f.get("name") ?? "");
                if (forget || remove)
                  void run(forget ? "forget" : "delete", {
                    id: forget ? pid : cid,
                  });
                else if (edit)
                  void run("edit", {
                    id: pid,
                    name,
                    instructions: f.get("instructions"),
                    account: f.get("account") || null,
                  });
                else
                  void run(rename ? "rename" : "new", {
                    id: rename ? cid : pid,
                    title: name,
                  });
              }}
            >
              {forget || remove ? (
                <p>
                  {forget
                    ? "Retirer ce projet et son historique local ? Les fichiers du dossier seront conservés."
                    : "Supprimer définitivement cette conversation de Roomify ?"}
                </p>
              ) : (
                <label>
                  Nom
                  <input
                    required
                    name="name"
                    maxLength={100}
                    defaultValue={
                      edit ? project?.name : rename ? chat?.title : ""
                    }
                  />
                </label>
              )}
              {edit && (
                <>
                  <label>
                    Instructions du projet
                    <textarea
                      name="instructions"
                      maxLength={8000}
                      defaultValue={project?.instructions}
                    />
                  </label>
                  <label>
                    Compte par défaut
                    <select
                      name="account"
                      defaultValue={project?.account ?? ""}
                    >
                      <option value="">Aucun</option>
                      {accounts
                        .filter(
                          (a) =>
                            connected.includes(a) || a.id === project?.account,
                        )
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.displayName}
                            {connected.includes(a) ? "" : " (à vérifier)"}
                          </option>
                        ))}
                    </select>
                  </label>
                  <p>
                    Utilisez Vérifier dans Comptes pour actualiser les choix.
                    Les conversations déjà liées gardent leur compte.
                  </p>
                </>
              )}
              <button type="submit" className="button primary" disabled={busy}>
                {remove || forget ? "Confirmer" : "Enregistrer"}
              </button>
            </form>
          )}
          {alert}
        </Modal>
      )}
    </div>
  );
  const body = (
    <div className="projects work">
      {actionError && (
        <div role="alert">
          {actionError}
          {technical}
        </div>
      )}
      {!project ? (
        <>
          <h2>{t("projects.empty")}</h2>
          <p>
            Choisissez un dossier local avec Ctrl+O ou ouvrez un projet récent.
          </p>
        </>
      ) : (
        <>
          <h2>{project.name}</h2>
          <small>
            {displayPath(project.folder)} · Créé le {localDate(project.created)}{" "}
            · Ouvert le {localDate(project.opened)}
          </small>
          <div>
            <Button onClick={() => show("Modifier le projet")}>
              Modifier le projet
            </Button>
            <Button onClick={() => show("Retirer le projet")}>
              Retirer le projet
            </Button>
          </div>
          <div>
            <Button onClick={() => show("Nouvelle conversation")}>
              + Nouvelle conversation
            </Button>
            <input
              type="search"
              ref={find}
              aria-label="Historique"
              placeholder="Titre ou message"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <Button onClick={() => sort(!alpha)}>
              {alpha ? "A → Z" : "Récentes"}
            </Button>
          </div>
          <div className="threads">
            {chats.map((c) => (
              <Button
                aria-pressed={c.id === cid}
                key={c.id}
                onClick={() => setCid(c.id)}
              >
                {c.pinned ? "★ " : ""}
                {c.title}
              </Button>
            ))}
            {!chats.length && <p>Aucune conversation</p>}
          </div>
          {chat && (
            <>
              <h3>{chat.title}</h3>
              <div>
                <Button onClick={() => show("Renommer")}>Renommer</Button>
                <Button onClick={() => void run("pin", { id: cid })}>
                  {chat.pinned ? "Désépingler" : "Épingler"}
                </Button>
                <Button onClick={() => show("Supprimer la conversation")}>
                  Supprimer
                </Button>
              </div>
              <details>
                <summary>
                  Contexte à envoyer · {chat.context.length} fichiers
                </summary>
                <p>
                  {project.instructions || "Aucune instruction"} · Fichiers
                  texte uniquement. Le contenu courant des fichiers listés sera
                  joint.
                </p>
                {[false, true].map((folder) => (
                  <Button
                    key={String(folder)}
                    onClick={() => void run("attach", { id: cid, folder })}
                  >
                    {folder ? "+ Dossier" : "+ Fichier"}
                  </Button>
                ))}
                {chat.context.map((name) => (
                  <Button
                    key={name}
                    onClick={() => void run("detach", { id: cid, name })}
                  >
                    Retirer {name}
                  </Button>
                ))}
              </details>
              <Conversation
                key={cid + ":" + owner?.id}
                id={cid}
                model={chat.model}
                contextKey={JSON.stringify(chat.context)}
                account={owner?.displayName}
                accountId={owner?.id}
                ready={ready}
                refresh={() =>
                  void workspace<Data>("list")
                    .then(setData)
                    .catch(() => actionFail(t("projects.failure")))
                }
              />
            </>
          )}
        </>
      )}
    </div>
  );
  return { sidebar, body };
}
