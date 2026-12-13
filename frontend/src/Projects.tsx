import { motion } from "motion/react";
import { useInspection } from "./features/accounts/store";
import { Round } from "./components/uiverse/Round";
import { Glass } from "./components/uiverse/Glass";
import { CardMenu } from "./components/uiverse/CardMenu";
import { Pyramid } from "./components/uiverse/Pyramid";
import { Glow } from "./components/uiverse/Glow";
import { Clip } from "./ui";
import { Choice } from "./Choice";

import { useMetadata } from "./features/accounts/metadata";
import { useMode } from "./Conversation";
import {
  X,
  Folder,
  FolderPlus,
  FolderOpen,
  Pin,
  Plus,
  Search,
  MessageSquare,
  Settings,
  Trash,
  UserPlus,
  Command,
  ArrowDownAZ,
  Pencil,
} from "lucide-react";
import { sound } from "./sound";
export function fuzzy(text: string, q: string) {
  let i = 0;
  for (const c of text.toLowerCase()) if (c === q.toLowerCase()[i]) i++;
  return i === q.length;
}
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
export function useProjects(
  navigate: (page: "settings" | "chat" | "accounts" | "about") => void,
  expand = () => {},
) {
  const { t } = useTranslation();
  const { accounts, statuses, providers } = useAccounts();
  const [data, setData] = useState<Data>({ projects: [], chats: [] });
  const [menu, contextual] = useState<"project" | "chat">();
  const [pid, setPid] = useState("");
  const [cid, setCid] = useState("");
  const [modal, open] = useState("");
  const [guide, guideSet] = useState(
    () => !localStorage.getItem("roomify.guide"),
  );
  const [proposed, propose] = useState("");
  const [pattern, setPattern] = useState("");
  function show(title: string) {
    setPattern("");
    propose(project?.account ?? "");
    fail("");
    open(title);
  }
  const model = useMode((s) => (s.id === cid ? s.model : "")) || chatModel();
  function chatModel() {
    return data.chats.find((c) => c.id === cid)?.model || "Modèle à déterminer";
  }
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
  const meta = useMetadata(),
    checking = useAccounts((s) => s.checking);
  const [picks, pick] = useState<Record<string, string>>({});
  const owner = chat?.owner
    ? accounts.find((a) => a.id === chat.owner)
    : ([picks[cid], project?.account, localStorage.getItem("roomify.recent")]
        .map((id) => connected.find((a) => a.id === id))
        .find(Boolean) ??
      connected
        .slice()
        .sort((a, b) =>
          (b.lastUsedAt ?? "").localeCompare(a.lastUsedAt ?? ""),
        )[0]);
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
      if (
        kind === "edit" &&
        next.projects.find((p) => p.id === pid)?.account !== project?.account
      )
        sound("compte");
      else if (kind !== "open") sound("succès");
      if (kind === "create" || kind === "open") {
        setPid(next.selected!);
        setCid("");
        search("");
        setFilter("");
        navigate("chat");
      }
      if (kind === "forget") {
        setPid("");
        setCid("");
      }
      if (kind === "delete") setCid("");
      if (kind === "new") {
        navigate("chat");
        setCid(next.selected!);
        search("");
      }
      show("");
    } catch (e) {
      sound("erreur");
      const f = failure(e);
      details(f.code);
      if (modal && modal !== "Commandes" && modal !== "Raccourcis")
        fail(f.message);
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
  const add = () => {
    useAccounts.getState().openAssistant();
    navigate("accounts");
  };
  const help = () => show("Raccourcis");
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
        expand();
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
    ["/", "Raccourcis", help],
    ["1", "Comptes", () => navigate("accounts")],
    ["2", "Ajouter un compte", add],
    ["3", "À propos et mises à jour", () => navigate("about")],
    ["e", "Modifier le projet", () => show("Modifier le projet")],
    ["r", "Renommer", () => show("Renommer")],
    [
      "i",
      chat?.pinned ? "Désépingler" : "Épingler",
      () => void run("pin", { id: cid }),
    ],
    [
      "j",
      "Joindre un fichier",
      () => {
        navigate("chat");
        window.requestAnimationFrame(() =>
          window.dispatchEvent(
            new CustomEvent("roomify-pick", {
              detail: { chat: cid, folder: false },
            }),
          ),
        );
      },
    ],
    [
      "d",
      "Joindre un dossier",
      () => {
        navigate("chat");
        window.requestAnimationFrame(() =>
          window.dispatchEvent(
            new CustomEvent("roomify-pick", {
              detail: { chat: cid, folder: true },
            }),
          ),
        );
      },
    ],
    [
      "Backspace",
      "Supprimer la conversation",
      () => show("Supprimer la conversation"),
    ],
    ["Delete", "Retirer le projet", () => show("Retirer le projet")],
  ] as const;
  function disabled(k: string) {
    return (
      (["n", "e", "Delete"].includes(k) && !project) ||
      (["i", "r", "j", "d", "Backspace"].includes(k) && !chat)
    );
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !e.ctrlKey ||
        e.repeat ||
        busy ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        e.target instanceof HTMLElement &&
        e.target.closest("input,textarea")
      )
        return;
      const item = commands.find(
        (c) => c[0].toLowerCase() === e.key.toLowerCase(),
      );
      if (item) {
        e.preventDefault();
        if (!disabled(item[0])) item[2]();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const projects = (
    <>
      <input
        type="search"
        ref={project ? undefined : find}
        placeholder="Rechercher un projet"
        aria-label="Rechercher un projet"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      {data.projects
        .filter((p) => fuzzy(p.name, filter))
        .map((p) => (
          <div key={p.id} className="branch">
            <Glass
              onContextMenu={(e) => {
                e.preventDefault();
                if (p === project) contextual("project");
                else
                  void run("open", { id: p.id }).then(() =>
                    contextual("project"),
                  );
              }}
              title={displayPath(p.folder)}
              disabled={busy}
              aria-expanded={p === project}
              onClick={() => void run("open", { id: p.id })}
            >
              {p === project ? <FolderOpen /> : <Folder />}
              <Clip text={p.name} />
              <small className="count">
                {data.chats.filter((c) => c.project === p.id).length}
              </small>
            </Glass>
            {p === project && modal !== "Changer de projet" && (
              <div className="tree stack">
                <div className="row">
                  <input
                    type="search"
                    aria-label="Historique"
                    placeholder="Titre ou message"
                    value={query}
                    ref={find}
                    onChange={(e) => search(e.target.value)}
                  />
                  <Button
                    aria-label="Tri alphabétique"
                    title="Tri alphabétique"
                    aria-pressed={alpha}
                    onClick={() => sort(!alpha)}
                  >
                    <ArrowDownAZ />
                  </Button>
                </div>
                {chats.map((c, i) => (
                  <motion.div
                    key={c.id}
                    layout="position"
                    transition={{ duration: 0.18 }}
                    className="twig"
                  >
                    {(!i || !!chats[i - 1].pinned !== !!c.pinned) && (
                      <small>{c.pinned ? "Épinglées" : "Conversations"}</small>
                    )}
                    <div className="row">
                      <Button
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setCid(c.id);
                          contextual("chat");
                        }}
                        aria-pressed={chat === c}
                        onClick={() => {
                          navigate("chat");
                          setCid(c.id);
                        }}
                      >
                        {c.pinned ? <Pin /> : <MessageSquare />}
                        <Clip text={c.title} />
                      </Button>
                      <Button
                        className="pin"
                        title={
                          c.pinned ? "Désépingler le fil" : "Épingler le fil"
                        }
                        aria-label={
                          c.pinned ? "Désépingler le fil" : "Épingler le fil"
                        }
                        onClick={() => void run("pin", { id: c.id })}
                      >
                        <Pin />
                      </Button>
                    </div>
                  </motion.div>
                ))}
                {!chats.length && <small>Aucune conversation</small>}
              </div>
            )}
          </div>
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
    <>
      <div className="tools stack">
        <Button onClick={() => show("Commandes")} title="Commandes · Ctrl+K">
          <Command />
          <span className="grow">Commandes</span>
          <kbd>Ctrl K</kbd>
        </Button>
        <Button
          disabled={busy}
          title="Nouveau projet"
          onClick={() => void run("create")}
        >
          <FolderPlus />
          <span>Nouveau projet</span>
        </Button>
        <Button
          className="primary"
          title="Nouvelle conversation"
          disabled={!project || busy}
          onClick={commands[2][2]}
        >
          <Plus />
          <span>Nouvelle conversation</span>
        </Button>
      </div>
      <div className="treeScroll">
        <h3>Projets récents</h3>
        {projects}
        {busy && (
          <div className="skeleton">
            <Pyramid />
            Chargement…
          </div>
        )}
      </div>
      {menu && project && (
        <Modal
          title={(menu === "chat" ? chat?.title : project.name) ?? "Projet"}
          onClose={() => contextual(undefined)}
        >
          <CardMenu>
            {(menu === "chat"
              ? [commands[11], commands[12], commands[15]]
              : [commands[2], commands[10]]
            )
              .filter(Boolean)
              .map(([k, title, fn]) => (
                <Button
                  key={k}
                  onClick={() => {
                    contextual(undefined);
                    fn();
                  }}
                >
                  {title}
                </Button>
              ))}
            {menu === "project" && (
              <Button
                className="danger"
                onClick={() => {
                  contextual(undefined);
                  show("Retirer le projet");
                }}
              >
                Retirer le projet
              </Button>
            )}
          </CardMenu>
        </Modal>
      )}
      {modal && (
        <Modal
          title={modal}
          locked={busy}
          onClose={() => {
            show("");
            fail("");
          }}
        >
          {modal === "Commandes" || modal === "Raccourcis" ? (
            <>
              {modal === "Commandes" && (
                <label className="row">
                  <Search />
                  <input
                    data-initial
                    aria-label="Commande"
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value)}
                  />
                </label>
              )}
              {commands
                .filter(([, title]) => fuzzy(title, pattern))
                .map(([k, title, fn]) => (
                  <Button
                    key={k}
                    disabled={disabled(k)}
                    onClick={() => {
                      show("");
                      fn();
                    }}
                  >
                    <span className="grow">{title}</span>
                    <kbd>Ctrl + {k.toUpperCase()}</kbd>
                  </Button>
                ))}
              {modal === "Raccourcis" && (
                <p>
                  Ctrl + Entrée pour envoyer. Échap pour fermer un dialogue.
                </p>
              )}
            </>
          ) : modal === "Changer de projet" ? (
            projects
          ) : (
            <form
              className="stack"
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
                    <input type="hidden" name="account" value={proposed} />
                    <Choice
                      label="Compte par défaut"
                      value={proposed}
                      onChange={propose}
                      items={[
                        { value: "", label: "Aucun" },
                        ...accounts
                          .filter(
                            (a) =>
                              connected.includes(a) ||
                              a.id === project?.account,
                          )
                          .map((a) => ({
                            value: a.id,
                            label:
                              a.displayName +
                              (connected.includes(a) ? "" : " (à vérifier)"),
                          })),
                      ]}
                    />
                  </label>
                  <p>Les conversations déjà liées gardent leur compte.</p>
                </>
              )}
              <button
                type="submit"
                className={forget || remove ? "btn danger" : "btn primary"}
                disabled={busy}
              >
                {remove || forget ? "Confirmer" : "Enregistrer"}
              </button>
            </form>
          )}

          {alert}
        </Modal>
      )}
    </>
  );
  const body = (
    <div className="desk">
      {actionError && (
        <div role="alert">
          {actionError}
          {technical}
          <Button onClick={() => actionFail("")}>Fermer</Button>
        </div>
      )}
      {project && (
        <header className="thread">
          <div className="row">
            <FolderOpen />
            <Clip text={project.name} />
            <Button
              title="Modifier le projet"
              onClick={() => show("Modifier le projet")}
            >
              <Settings />
              Modifier le projet
            </Button>
            <Button
              title="Retirer le projet"
              aria-label="Retirer le projet"
              onClick={() => show("Retirer le projet")}
            >
              <Trash />
            </Button>
          </div>
          {chat && (
            <div className="row">
              <h2 className="grow">
                <Clip text={chat.title} />
              </h2>
              <Button onClick={() => show("Renommer")}>
                <Pencil />
                Renommer
              </Button>
              <Button
                title={chat.pinned ? "Désépingler" : "Épingler"}
                aria-pressed={!!chat.pinned}
                onClick={() => void run("pin", { id: cid })}
              >
                <Pin />
              </Button>
              <Button
                title="Supprimer la conversation"
                onClick={() => show("Supprimer la conversation")}
              >
                <Trash />
              </Button>
            </div>
          )}
        </header>
      )}
      {!project || !chat ? (
        <div className="empty">
          <span className="welcomeMark">R</span>
          <h1>
            {project ? "Commencer une conversation" : t("projects.empty")}
          </h1>
          <p>
            {project
              ? displayPath(project.folder)
              : "Ouvrez un dossier local pour retrouver ses conversations."}
          </p>
          {guide && (
            <div className="steps row">
              <span data-done={!!accounts.length}>1 · Connecter un compte</span>
              →<span data-done={!!project}>2 · Ouvrir un dossier</span>→
              <span>3 · Envoyer un message</span>
              <Button
                title="Masquer les étapes"
                aria-label="Masquer les étapes"
                onClick={() => {
                  guideSet(false);
                  localStorage.setItem("roomify.guide", "hidden");
                }}
              >
                <X />
              </Button>
            </div>
          )}
          <div className="wrap">
            {!accounts.length && (
              <Glow onClick={add}>
                <UserPlus />
                Ajouter un compte
              </Glow>
            )}
            <Button
              className="primary"
              onClick={project ? commands[2][2] : commands[1][2]}
            >
              {project ? <Plus /> : <FolderOpen />}
              {project ? "Nouvelle conversation" : t("projects.open")}
            </Button>
          </div>
        </div>
      ) : (
        <Conversation
          projectId={pid}
          key={cid}
          accountPicker={(locked: boolean) => (
            <Choice
              label="Compte"
              icon={<UserPlus />}
              disabled={locked}
              value={owner?.id ?? ""}

              items={accounts.map((a) => ({
                value: a.id,
                group: a.providerId,
                label:
                  a.displayName +
                  " · " +
                  (a.lastCheckedAt
                    ? localDate(a.lastCheckedAt)
                    : "Jamais vérifié") +
                  " · " +
                  (checking[a.id]
                    ? "Vérification…"
                    : connected.includes(a)
                      ? "Connecté"
                      : "Indisponible") +
                  (meta[a.id]?.windows[0]
                    ? " · " + meta[a.id].windows[0].remaining + " %"
                    : ""),
                disabled:
                  !connected.includes(a) ||
                  (!!chat.owner && a.id !== chat.owner),
              }))}
              onChange={(v) => pick((old) => ({ ...old, [cid]: v }))}
            >
              {chat.owner && (
                <small>
                  Fil lié à ce compte. Ouvrez une nouvelle conversation pour
                  changer.
                </small>
              )}
              <Button
                disabled={!ready || busy || project.account === owner?.id}
                onClick={() =>
                  void run("edit", {
                    id: pid,
                    name: project.name,
                    instructions: project.instructions,
                    account: owner?.id,
                  })
                }
              >
                Utiliser par défaut pour ce projet
              </Button>
            </Choice>
          )}
          id={cid}
          model={chat.model}
          account={owner?.displayName}
          accountId={owner?.id}
          ready={ready}
          contextKey={JSON.stringify(chat.context)}

          context={
            <>
              <p>{project.instructions || "Aucune instruction"}</p>
              <small>
                Références uniquement. Codex peut lire ces fichiers avec ses
                outils.
              </small>
              {chat.context.map((name) => (
                <Round
                  key={name}
                  label={name}
                  value
                  change={() => void run("detach", { id: cid, name })}
                />
              ))}{" "}
            </>
          }
          details={
            <>
              <p>{displayPath(project.folder)}</p>
              <p>Créé le {localDate(project.created)}</p>
              <p>Ouvert le {localDate(project.opened)}</p>
            </>
          }
          refresh={() =>
            void workspace<Data>("list")
              .then(setData)
              .catch(() => actionFail(t("projects.failure")))
          }
        />
      )}
    </div>
  );
  return {
    palette: () => show("Commandes"),
    path: project?.name,
    sidebar,
    body,
    owner,
    model,
    help,
    canPick: !!project,
    pick: (id: string) => {
      navigate("chat");
      show("Modifier le projet");
      propose(id);
    },
    inspect: (id: string) => useInspection.setState({ id }),
  };
}
