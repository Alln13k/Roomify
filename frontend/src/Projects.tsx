import { ProviderLogo } from "./ProviderLogo";

import { AI } from "./Orb";
import { labelText, locale } from "./i18n";
import { uiText } from "./i18n";
import { motion } from "motion/react";
import { useInspection } from "./features/accounts/store";
import { Round } from "./components/uiverse/Round";
import { Glass } from "./components/uiverse/Glass";
import { CardMenu } from "./components/uiverse/CardMenu";
import { Pyramid } from "./components/uiverse/Pyramid";
import { Glow } from "./components/uiverse/Glow";
import { Clip } from "./ui";
import { Choice } from "./Choice";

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
import { exhausted } from "./Continuity";
import { useMetadata } from "./features/accounts/metadata";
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
    return (
      data.chats.find((c) => c.id === cid)?.model ||
      uiText("modele_a_determiner")
    );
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
  const checking = useAccounts((s) => s.checking);
  const [picks, pick] = useState<Record<string, string>>({});
  const metadata = useMetadata();
  // Request/response APIs deliver a complete message without a token stream.
  const supportsConversation = (id: string) =>
    providers.some(
      (p) =>
        p.id === id &&
        (p.capabilities.streaming || (p.available && p.capabilities.textOnly)),
    );
  const candidates = connected.filter(
    (a) =>
      !checking[a.id] &&
      !exhausted(metadata[a.id]) &&
      supportsConversation(a.providerId),
  );
  const owner = picks[cid]
    ? accounts.find((a) => a.id === picks[cid])
    : chat?.owner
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
    supportsConversation(owner.providerId);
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
      else if (kind !== "open") sound(uiText("succes"));
      if (kind === "create" || kind === "open") {
        setPid(next.selected!);
        if (kind === "open") contextual(undefined);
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
      return true;
    } catch (e) {
      sound("erreur");
      const f = failure(e);
      details(f.code);
      if (
        modal &&
        modal !== uiText("commandes") &&
        modal !== uiText("raccourcis")
      )
        fail(f.message);
      else actionFail(f.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!isTauri()) return;
    const reloadProjects = () =>
      void workspace<Data>("list")
        .then(setData)
        .catch(() => actionFail(t("projects.failure")));
    reloadProjects();
    window.addEventListener("roomify-restored", reloadProjects);
    return () => window.removeEventListener("roomify-restored", reloadProjects);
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
  const help = () => show(uiText("raccourcis"));
  async function exportChat() {
    if (!chat || busy) return;
    const english = locale === "en-US";
    actionFail("");
    wait(true);
    try {
      await invoke("export_markdown", { id: chat.id, english });
    } catch {
      actionFail(
        english
          ? "Export refused. Check for sensitive content, empty history, size (16 MiB) or an existing file."
          : "Export refusé. Vérifiez le contenu sensible, l’historique vide, la taille (16 Mio) ou l’existence du fichier.",
      );
    } finally {
      wait(false);
    }
  }
  const commands = [
    ["k", uiText("commandes"), () => show(uiText("commandes"))],
    ["o", uiText("ouvrir_un_dossier"), () => void run("create")],
    [
      "n",
      uiText("nouvelle_conversation"),
      () => {
        navigate("chat");
        show(uiText("nouvelle_conversation"));
      },
    ],
    [
      "f",
      uiText("rechercher"),
      () => {
        show("");
        navigate("chat");
        expand();
        requestAnimationFrame(() => find.current?.focus());
      },
    ],
    ["p", uiText("changer_de_projet"), () => show(uiText("changer_de_projet"))],
    [
      ",",
      uiText("parametres"),
      () => {
        show("");
        navigate("settings");
      },
    ],
    ["/", uiText("raccourcis"), help],
    ["1", uiText("comptes"), () => navigate("accounts")],
    ["2", uiText("ajouter_un_compte"), add],
    ["3", uiText("a_propos_et_mises_a_jour"), () => navigate("about")],
    [
      "e",
      uiText("modifier_le_projet"),
      () => show(uiText("modifier_le_projet")),
    ],
    ["r", uiText("renommer"), () => show(uiText("renommer"))],
    [
      "i",
      chat?.pinned ? uiText("desepingler") : uiText("epingler"),
      () => void run("pin", { id: cid }),
    ],
    [
      "j",
      uiText("joindre_un_fichier"),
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
      uiText("joindre_un_dossier"),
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
      uiText("supprimer_la_conversation"),
      () => show(uiText("supprimer_la_conversation")),
    ],
    [
      "Delete",
      uiText("retirer_le_projet"),
      () => show(uiText("retirer_le_projet")),
    ],
    [
      "m",
      locale === "en-US"
        ? "Export conversation as Markdown"
        : "Exporter la conversation en Markdown",
      () => void exportChat(),
    ],
  ] as const;
  function disabled(k: string) {
    return (
      (["n", "e", "Delete"].includes(k) && !project) ||
      (["i", "r", "j", "d", "m", "Backspace"].includes(k) && !chat)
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
        placeholder={uiText("rechercher_un_projet")}
        aria-label={uiText("rechercher_un_projet")}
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
                  void run("open", { id: p.id }).then((ok) => {
                    if (ok) contextual("project");
                  });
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
            {p === project && modal !== uiText("changer_de_projet") && (
              <div className="tree stack">
                <div className="row">
                  <input
                    type="search"
                    aria-label={uiText("historique")}
                    placeholder={uiText("titre_ou_message")}
                    value={query}
                    ref={find}
                    onChange={(e) => search(e.target.value)}
                  />
                  <Button
                    aria-label={uiText("tri_alphabetique")}
                    title={uiText("tri_alphabetique")}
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
                    transition={{ duration: 0.22 }}
                    className="twig"
                  >
                    {(!i || !!chats[i - 1].pinned !== !!c.pinned) && (
                      <small>
                        {c.pinned
                          ? uiText("epinglees")
                          : uiText("conversations")}
                      </small>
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
                          c.pinned
                            ? uiText("desepingler_le_fil")
                            : uiText("epingler_le_fil")
                        }
                        aria-label={
                          c.pinned
                            ? uiText("desepingler_le_fil")
                            : uiText("epingler_le_fil")
                        }
                        onClick={() => void run("pin", { id: c.id })}
                      >
                        <Pin />
                      </Button>
                    </div>
                  </motion.div>
                ))}
                {!chats.length && (
                  <small>{uiText("aucune_conversation")}</small>
                )}
              </div>
            )}
          </div>
        ))}
    </>
  );
  const technical = (
    <details>
      <summary>{uiText("details_techniques")}</summary>
      <p>
        {uiText("code")}
        {detail}
      </p>
    </details>
  );
  const alert = error && (
    <div role="alert">
      {error}
      {technical}
    </div>
  );
  const forget = modal === uiText("retirer_le_projet"),
    remove = modal === uiText("supprimer_la_conversation"),
    edit = modal === uiText("modifier_le_projet"),
    rename = modal === uiText("renommer");
  const sidebar = (
    <>
      <div className="tools stack">
        <Button
          onClick={() => show(uiText("commandes"))}
          title={uiText("commandes_ctrl_k")}
        >
          <Command />
          <span className="grow">{uiText("commandes")}</span>
          <kbd>{uiText("ctrl_k")}</kbd>
        </Button>
        <Button
          disabled={busy}
          title={uiText("nouveau_projet")}
          onClick={() => void run("create")}
        >
          <FolderPlus />
          <span>{uiText("nouveau_projet")}</span>
        </Button>
        <Button
          className="primary"
          title={uiText("nouvelle_conversation")}
          disabled={!project || busy}
          onClick={commands[2][2]}
        >
          <Plus />
          <span>{uiText("nouvelle_conversation")}</span>
        </Button>
      </div>
      <div className="treeScroll">
        <h3>{uiText("projets_recents")}</h3>
        {projects}
        {busy && (
          <div className="skeleton">
            <Pyramid />
            {uiText("chargement")}
          </div>
        )}
      </div>
      {menu && project && (
        <Modal
          title={
            (menu === "chat" ? chat?.title : project.name) ?? uiText("projet")
          }
          onClose={() => contextual(undefined)}
        >
          <CardMenu>
            {(menu === "chat"
              ? [commands[11], commands[12], commands[17], commands[15]]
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
                  show(uiText("retirer_le_projet"));
                }}
              >
                {uiText("retirer_le_projet")}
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
          {modal === uiText("commandes") || modal === uiText("raccourcis") ? (
            <>
              {modal === uiText("commandes") && (
                <label className="row">
                  <Search />
                  <input
                    data-initial
                    aria-label={uiText("commande")}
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
                    <kbd>
                      {uiText("ctrl")}
                      {k.toUpperCase()}
                    </kbd>
                  </Button>
                ))}
              {modal === uiText("raccourcis") && (
                <p>{uiText("ctrl_entree_pour_envoyer_echap_pour")}</p>
              )}
            </>
          ) : modal === uiText("changer_de_projet") ? (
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
                    ? uiText("retirer_ce_projet_et_son_historique")
                    : uiText(
                        "supprimer_definitivement_cette_conversation_de_roomify",
                      )}
                </p>
              ) : (
                <label>
                  {uiText("nom")}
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
                    {uiText("instructions_du_projet")}
                    <textarea
                      name="instructions"
                      maxLength={8000}
                      defaultValue={project?.instructions}
                    />
                  </label>
                  <label>
                    {uiText("compte_par_defaut")}
                    <input type="hidden" name="account" value={proposed} />
                    <Choice
                      label={uiText("compte_par_defaut")}
                      value={proposed}
                      onChange={propose}
                      items={[
                        { value: "", label: uiText("aucun") },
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
                              (connected.includes(a)
                                ? ""
                                : uiText("a_verifier")),
                          })),
                      ]}
                    />
                  </label>
                  <p>{uiText("les_conversations_deja_liees_gardent_leur")}</p>
                </>
              )}
              <button
                type="submit"
                className={forget || remove ? "btn danger" : "btn primary"}
                disabled={busy}
              >
                {remove || forget ? uiText("confirmer") : uiText("enregistrer")}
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
          <Button onClick={() => actionFail("")}>{uiText("fermer")}</Button>
        </div>
      )}
      {project && (
        <header className="thread">
          <div className="row">
            <FolderOpen />
            <Clip text={project.name} />
            <Button
              title={uiText("modifier_le_projet")}
              onClick={() => show(uiText("modifier_le_projet"))}
            >
              <Settings />
              {uiText("modifier_le_projet")}
            </Button>
            <Button
              title={uiText("retirer_le_projet")}
              aria-label={uiText("retirer_le_projet")}
              onClick={() => show(uiText("retirer_le_projet"))}
            >
              <Trash />
            </Button>
          </div>
          {chat && (
            <div className="row">
              <h2 className="grow">
                <Clip text={chat.title} />
              </h2>
              <Button onClick={() => show(uiText("renommer"))}>
                <Pencil />
                {uiText("renommer")}
              </Button>
              <Button
                title={chat.pinned ? uiText("desepingler") : uiText("epingler")}
                aria-pressed={!!chat.pinned}
                onClick={() => void run("pin", { id: cid })}
              >
                <Pin />
              </Button>
              <Button
                title={uiText("supprimer_la_conversation")}
                onClick={() => show(uiText("supprimer_la_conversation"))}
              >
                <Trash />
              </Button>
            </div>
          )}
        </header>
      )}
      {!project || !chat ? (
        <div className="empty">
          <AI plain />
          <h1>
            {project
              ? uiText("commencer_une_conversation")
              : t("projects.empty")}
          </h1>
          <p>
            {project
              ? displayPath(project.folder)
              : uiText("ouvrez_un_dossier_local_pour_retrouver")}
          </p>
          {guide && (
            <div className="steps row">
              <Button data-done={!!connected.length} onClick={add}>
                {uiText("1_connecter_un_compte")}
              </Button>
              →
              <Button data-done={!!project} onClick={commands[1][2]}>
                {uiText("2_ouvrir_un_dossier")}
              </Button>
              →
              <Button
                disabled={!project || !connected.length}
                onClick={commands[2][2]}
              >
                {uiText("3_envoyer_un_message")}
              </Button>
              <Button
                title={uiText("masquer_les_etapes")}
                aria-label={uiText("masquer_les_etapes")}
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
                {uiText("ajouter_un_compte")}
              </Glow>
            )}
            <Button
              className="primary"
              onClick={project ? commands[2][2] : commands[1][2]}
            >
              {project ? <Plus /> : <FolderOpen />}
              {project ? uiText("nouvelle_conversation") : t("projects.open")}
            </Button>
          </div>
        </div>
      ) : (
        <Conversation
          projectId={pid}
          key={cid}
          origin={chat.owner ?? undefined}
          instructions={project.instructions}
          references={chat.context}
          destination={
            candidates
              .filter((a) => a.id !== owner?.id)
              .sort(
                (a, b) =>
                  Number(b.providerId === owner?.providerId) -
                  Number(a.providerId === owner?.providerId),
              )[0]?.id
          }
          selectAccount={(v) => pick((old) => ({ ...old, [cid]: v }))}
          accountPicker={(select) => (
            <Choice
              label={uiText("compte")}
              icon={
                owner ? (
                  <ProviderLogo id={owner.providerId} size={16} />
                ) : (
                  <UserPlus />
                )
              }
              value={owner?.id ?? ""}

              items={[...accounts]
                .sort(
                  (a, b) =>
                    Number(b.providerId === owner?.providerId) -
                    Number(a.providerId === owner?.providerId),
                )
                .map((a) => ({
                  value: a.id,
                  group:
                    providers
                      .find((p) => p.id === a.providerId)
                      ?.name.replace(/^OpenAI /, "") ?? uiText("providerLabel"),
                  label: a.displayName,
                  icon: <ProviderLogo id={a.providerId} size={16} />,
                  detail: a.lastUsedAt
                    ? localDate(a.lastUsedAt).slice(0, 16)
                    : a.lastCheckedAt
                      ? labelText("checked") +
                        " " +
                        localDate(a.lastCheckedAt).slice(0, 16)
                      : labelText("never_used"),
                  badge: exhausted(metadata[a.id])
                    ? labelText("limited")
                    : checking[a.id]
                      ? uiText("verification")
                      : connected.includes(a)
                        ? uiText("connecte")
                        : uiText("indisponible_2"),
                  disabled:
                    !connected.includes(a) ||
                    !!checking[a.id] ||
                    !!exhausted(metadata[a.id]) ||
                    (!!chat.owner && !candidates.includes(a)),
                }))}
              onChange={select}
            >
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
                {uiText("utiliser_par_defaut_pour_ce_projet")}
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
              <p>{project.instructions || uiText("aucune_instruction")}</p>
              <small>
                {uiText("references_uniquement_codex_peut_lire_ces")}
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
              <p>
                {uiText("cree_le")}
                {localDate(project.created)}
              </p>
              <p>
                {uiText("ouvert_le")}
                {localDate(project.opened)}
              </p>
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
    palette: () => show(uiText("commandes")),
    path: project?.name,
    sidebar,
    body,
    owner,
    model,
    help,
    canPick: !!project,
    pick: (id: string) => {
      navigate("chat");
      show(uiText("modifier_le_projet"));
      propose(id);
    },
    inspect: (id: string) => useInspection.setState({ id }),
  };
}
