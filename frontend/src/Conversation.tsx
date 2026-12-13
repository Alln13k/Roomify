import { Resume, Limit, type Transfer } from "./Resume";
import { Inspector } from "./Inspector";
import { Crystal } from "./Art";
import { sound } from "./sound";
import { localDate } from "./display";
import { Clip } from "./ui";
import { create } from "zustand";
import {
  ArrowDown,
  ArrowUp,
  PanelRight,
  Paperclip,
  FolderPlus,
  Square,
  ShieldAlert,
  Copy,
  Bot,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
export const useMode = create(() => ({
  write: localStorage.getItem("roomify.write") === "yes",
  id: "",
  model: "",
}));
import { useMetadata } from "./features/accounts/metadata";
import { displayPath, failure } from "./display";
import { useTranslation } from "react-i18next";
import { Channel, invoke } from "@tauri-apps/api/core";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { Button, Modal } from "./ui";

type Message = { role: string; body: string; created?: string };
type Frame = {
  model?: string;
  action?: string;
  info?: Record<string, unknown>;
  policy?: string;
  sandbox?: string;
  delta?: string;
  output?: string;
  diff?: string;
  approval?: string;
  detail?: string;
  thread?: string;
};
function Code({ source, language }: { source: string; language: string }) {
  const [lines, set] = useState<{ content: string; color?: string }[][]>();
  const [copied, copy] = useState(false);
  useEffect(() => {
    let active = true;
    if (source.length < 65536 && language)
      void import("shiki/bundle/web")
        .then(async (shiki) => {
          if (!Object.hasOwn(shiki.bundledLanguages, language)) return;
          const { createJavaScriptRegexEngine } =
            await import("shiki/engine/javascript");
          const highlighter = await shiki.createHighlighter({
            langs: [language as keyof typeof shiki.bundledLanguages],
            themes: ["github-dark"],
            engine: createJavaScriptRegexEngine(),
          });
          const tokens = highlighter.codeToTokens(source, {
            lang: language as keyof typeof shiki.bundledLanguages,
            theme: "github-dark",
          });
          highlighter.dispose();
          if (active) set(tokens.tokens);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [source, language]);
  return (
    <section className="code">
      <div className="row">
        <small className="grow">{language || "Texte"}</small>
        <Button
          onClick={() =>
            void navigator.clipboard
              .writeText(source)
              .then(() => copy(true))
              .catch(() => copy(false))
          }
        >
          <Copy />
          {copied ? "Copié" : "Copier"}
        </Button>
      </div>
      <pre>
        <code>
          {(
            lines ??
            source.split("\n").map((content) => [{ content, color: undefined }])
          ).map((line, i) => (
            <span className="line" key={i}>
              {line.map((token, j) => (
                <span key={j} style={{ color: token.color }}>
                  {token.content}
                </span>
              ))}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </section>
  );
}
export function Answer({ body }: { body: string }) {
  return (
    <Markdown
      skipHtml
      remarkPlugins={[gfm]}
      components={{
        img: () => null,
        a: ({ children }) => <span>{children}</span>,
        pre: ({ node }) => {
          const child = node?.children[0];
          if (child?.type !== "element" || child.children[0]?.type !== "text")
            return null;
          const language = String(child.properties.className ?? "").replace(
            "language-",
            "",
          );
          return <Code source={child.children[0].value} language={language} />;
        },
      }}
    >
      {body}
    </Markdown>
  );
}
function readable(v: unknown): string {
  if (Array.isArray(v)) return v.map(readable).join("\n");
  if (v && typeof v === "object")
    return Object.entries(v)
      .filter(([, x]) => x != null)
      .map(([k, x]) => k + " · " + readable(x))
      .join("\n");
  return displayPath(String(v))
    .replaceAll("\\\\?\\UNC\\", "\\\\")
    .replaceAll("\\\\?\\", "");
}
export function ApprovalDetail({ frame }: { frame: Frame }) {
  const info = frame.info ?? {};
  const labels: Record<string, string> = {
    commande: "Commande",
    dossier: "Dossier",
    motif: "Motif donné par Codex",
    réseau: "Accès réseau demandé",
    changements: "Modifications de fichiers",
    permissions: "Permissions demandées",
  };
  const rename =
    typeof info.commande === "string" && /\bRename-Item\b/i.test(info.commande);
  return (
    <>
      <h3 className="row">
        <ShieldAlert />
        {rename
          ? "Codex veut renommer un élément"
          : frame.action?.includes("commandExecution")
            ? "Exécuter une commande"
            : frame.action?.includes("fileChange")
              ? "Modifier des fichiers"
              : "Étendre les permissions du tour"}
      </h3>
      {Object.entries(info)
        .filter(([, v]) => v != null)
        .map(([k, v]) => (
          <section key={k}>
            <strong>{labels[k] ?? k}</strong>
            <pre>{readable(v)}</pre>
          </section>
        ))}
      <div role="note">
        {frame.sandbox === "workspace-write"
          ? "Écriture dans le projet"
          : "Lecture seule"}{" "}
        · Roomify ne garantit pas que la commande reste dans le bac à sable. Une
        autorisation peut permettre une écriture hors de ses restrictions.
      </div>
      <p>
        Refuser bloque cette demande. Accepter autorise cette action une seule
        fois. Une extension de permissions dure jusqu’à la fin du tour.
      </p>
      <details>
        <summary>Détails techniques</summary>
        <pre>
          {frame.policy} · {frame.sandbox}
          {"\n"}
          {frame.detail}
        </pre>
      </details>
    </>
  );
}
type ContextLimits = { files: number; bytes: number; confirmTokens: number };
export function ContextSettings() {
  const [limits, set] = useState<ContextLimits>();
  const [error, fail] = useState("");
  useEffect(() => {
    void invoke<ContextLimits>("workspace", { action: { kind: "limits" } })
      .then(set)
      .catch(() => fail("Paramètres de contexte indisponibles."));
  }, []);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        void invoke("workspace", { action: { kind: "saveLimits", limits } })
          .then(() => {
            sound("succès");
            fail("Seuil enregistré.");
          })
          .catch((e) => fail(failure(e).message));
      }}
    >
      <small>
        Contexte joint · estimation approximative à quatre octets par jeton.
      </small>
      {limits && (
        <>
          <label>
            Confirmer au-delà de cette estimation de jetons
            <input
              required
              type="number"
              min={1}
              max={524288}
              value={limits.confirmTokens}
              onChange={(e) =>
                set({ ...limits, confirmTokens: Number(e.target.value) })
              }
            />
          </label>
          <Button type="submit">Enregistrer le seuil</Button>
        </>
      )}
      {error && <p>{error}</p>}
    </form>
  );
}
export function Protection() {
  const write = useMode((s) => s.write);
  return (
    <section>
      <label>
        <input
          type="checkbox"
          checked={write}
          onChange={(e) => {
            localStorage.setItem(
              "roomify.write",
              e.target.checked ? "yes" : "no",
            );
            useMode.setState({ write: e.target.checked });
          }}
        />
        Autoriser l’écriture dans tous les projets
      </label>
      <p>
        Réglage global immédiat. En écriture, Codex peut modifier des fichiers
        sans confirmation. Même en lecture seule, certaines commandes de
        confiance sont automatiques.
      </p>
    </section>
  );
}
export function Conversation({
  id,
  account,
  accountId,
  linked,
  model,
  contextKey,
  ready,
  refresh,
  attach,
  details,
  context,
}: {
  id: string;
  account?: string;
  accountId?: string;
  linked?: boolean;
  model?: string;
  ready: boolean;
  contextKey?: string;
  refresh: () => void;
  attach?: (folder: boolean) => void;
  details?: ReactNode;
  context?: ReactNode;
}) {
  const { t } = useTranslation();
  const models = useMetadata((s) =>
    accountId ? s[accountId]?.models : undefined,
  );
  const preference = "roomify.model." + accountId + "." + id;
  const [choice, choose] = useState(
    () => localStorage.getItem(preference) ?? "",
  );
  const unavailable = !!choice && !models?.includes(choice);
  const [history, set] = useState<Message[]>([]);
  const [text, edit] = useState("");
  const [pending, start] = useState("");
  const [answer, append] = useState("");
  const [error, fail] = useState("");
  const [frame, update] = useState<Frame>({});
  const [approval, ask] = useState<Frame>();
  const [preview, setPreview] = useState<{
    files: number;
    bytes: number;
    tokens: number;
    threshold: number;
    digest: string;
  }>();
  const [revision, reload] = useState(0);
  const [confirmed, confirm] = useState(false);
  const live = useRef(false);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    confirm(false);
    setPreview(undefined);
    void invoke<{
      files: number;
      bytes: number;
      tokens: number;
      threshold: number;
      digest: string;
    }>("workspace", { action: { kind: "preview", id } })
      .then((v) => {
        if (active) setPreview(v);
      })
      .catch((e) => {
        if (active) fail(failure(e).message);
      });
    return () => {
      active = false;
    };
  }, [id, ready, contextKey, revision]);
  const write = useMode((s) => s.write);
  const [panel, toggle] = useState(
    () => innerWidth >= 1200 && localStorage.getItem("roomify.open") === "yes",
  );
  const [tab, select] = useState(2);
  const [up, setUp] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const current =
    frame.model || model || "modèle inconnu avant le prochain échange";
  useEffect(() => {
    useMode.setState({ id, model: current });
  }, [id, current]);
  useEffect(() => {
    function resize() {
      if (innerWidth < 1200) toggle(false);
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const el = scroll.current;
    if (el && !up) el.scrollTop = el.scrollHeight;
  }, [answer, pending, history, up]);
  function show(value: boolean) {
    toggle(value);
    localStorage.setItem("roomify.open", value ? "yes" : "no");
  }

  function control(ticket?: string, accept = false) {
    return invoke("control", { id, ticket: ticket ?? null, accept }).catch(() =>
      fail("Action expirée."),
    );
  }
  useEffect(() => {
    let active = true;
    void invoke<Message[]>("workspace", { action: { kind: "history", id } })
      .then((m) => {
        if (active) set(m);
      })
      .catch(() => fail(t("conversation.history")));
    return () => {
      active = false;
      if (live.current)
        void invoke("control", { id, ticket: null, accept: false }).catch(
          () => {},
        );
    };
  }, [id, t]);
  const [recipient, setRecipient] = useState("");
  async function send(transfer?: Transfer) {
    if (live.current) return;
    if (!transfer) {
      if (unavailable || !ready || live.current || !text.trim()) return;
      if (!preview) {
        fail("Vérifiez le contexte avant l’envoi.");
        return;
      }
      if (preview.tokens > preview.threshold && !confirmed) {
        fail("Confirmez l’envoi du contexte volumineux.");
        return;
      }
    }
    const sent = transfer?.message ?? text;
    setRecipient(transfer?.name ?? "");
    edit("");
    confirm(false);
    live.current = true;
    sound("envoi");
    setUp(false);
    start(sent);
    fail("");
    append("");
    update({});
    const events = new Channel<Frame>();
    let first = true;
    events.onmessage = (f) => {
      if (f.delta) {
        if (first) {
          sound("début");
          first = false;
        }
        append((v) => v + f.delta);
      } else if (f.approval) {
        sound("autorisation");
        ask(f);
      } else update((prev) => ({ ...prev, ...f }));
    };
    try {
      await invoke("ask", {
        id,
        message: sent,
        events,
        write,
        options: {
          model: transfer ? null : choice || null,
          consent:
            transfer?.attachments ?? (confirmed ? preview?.digest : null),
          ...(transfer
            ? {
                resume: {
                  target: transfer.target,
                  digest: transfer.digest,
                },
              }
            : {}),
        },
      });
      if (transfer) sound("compte");
      sound("fin");
      edit("");
    } catch (e) {
      sound("erreur");
      if (!transfer) edit(sent);
      else update({});
      reload((v) => v + 1);
      const reason = typeof e === "string" ? e : t("conversation.offline");
      const detail =
        reason ===
        "Codex indique une limite d’utilisation. Réessayez plus tard."
          ? (transfer?.name || account || "Codex") + " · " + reason
          : reason;
      fail(
        transfer
          ? "Reprise interrompue avec " +
              transfer.name +
              ". Vérifiez l’historique avant une nouvelle demande. " +
              detail
          : detail,
      );
    } finally {
      setRecipient("");
      live.current = false;
      ask(undefined);
      start("");
      append("");
      try {
        set(
          await invoke<Message[]>("workspace", {
            action: { kind: "history", id },
          }),
        );
      } catch {
        fail(t("conversation.history"));
      }
      refresh();
    }
  }
  const mode = write ? "Écriture" : "Lecture seule";
  const summary = preview && (
    <small>
      {preview.files} fichier{preview.files === 1 ? "" : "s"} · {preview.bytes}{" "}
      octets · {preview.tokens} jetons (estimation approximative)
    </small>
  );
  return (
    <div className="stage">
      <div className="chat">
        <header className="row">
          <Clip
            text={
              (account || "Choisissez un compte dans Modifier le projet") +
              " · " +
              mode +
              " · " +
              current
            }
          />
          <span className="grow" />
          {linked && accountId && !pending && !text && (
            <Resume
              id={id}
              source={accountId}
              write={write}
              submit={(v) => void send(v)}
            />
          )}
          <Button
            aria-pressed={panel}
            title="Fichiers, commandes et contexte"
            onClick={() => show(!panel)}
          >
            <PanelRight />
            {frame.diff ? "Diff" : frame.output ? "Sortie" : "Inspecter"}
          </Button>
        </header>
        {recipient ? (
          <div className="row">
            <Crystal small />
            Reprise avec {recipient}
          </div>
        ) : (
          accountId && account && <Limit id={accountId} name={account} />
        )}
        <div
          className="messages"
          ref={scroll}
          onScroll={(e) => {
            const el = e.currentTarget;
            setUp(el.scrollHeight - el.scrollTop - el.clientHeight > 50);
          }}
        >
          {!history.length && !pending && (
            <div className="empty">
              <Bot />
              <h2>Nouvelle discussion</h2>
              <p>Décrivez votre demande et joignez les fichiers utiles.</p>
            </div>
          )}
          {history.map((m, i) => (
            <article key={i} className={m.role}>
              <h3 className="row">
                {m.role === "user" ? (
                  <>
                    <UserRound />
                    Vous
                  </>
                ) : (
                  <>
                    <Bot />
                    Codex
                  </>
                )}
                <small>{m.created && localDate(m.created)}</small>
              </h3>
              {m.role === "assistant" ? (
                <Answer body={m.body} />
              ) : (
                <div className="prose">{m.body}</div>
              )}
            </article>
          ))}
          {pending && (
            <>
              <article className="user prose">{pending}</article>
              <article className="prose">
                <div className="row">
                  <Crystal small />
                  {t("conversation.wait")}
                </div>
                {answer}
              </article>
            </>
          )}
        </div>
        {up && (
          <Button className="bottom glass" onClick={() => setUp(false)}>
            <ArrowDown />
            Aller en bas
          </Button>
        )}
        <section className="composer stack">
          {!ready && (
            <small>
              {account
                ? "Vérifiez le compte et Codex 0.173.0 ou ultérieur."
                : "Associez un compte au projet."}
            </small>
          )}
          {error && <div role="alert">{error}</div>}
          {summary}
          {preview && preview.tokens > preview.threshold && (
            <label>
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => confirm(e.target.checked)}
              />
              Confirmer l’envoi de ce contexte volumineux
            </label>
          )}
          <textarea
            disabled={!ready || !!pending}
            aria-label="Message"
            value={text}
            placeholder={t("conversation.message")}
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === "Enter") void send();
            }}
            onChange={(e) => edit(e.target.value)}
          />
          <div className="row">
            {attach &&
              [false, true].map((folder) => (
                <Button
                  disabled={!!pending}
                  title={folder ? "Joindre un dossier" : "Joindre un fichier"}
                  key={String(folder)}
                  onClick={() => {
                    select(2);
                    show(true);
                    attach(folder);
                  }}
                >
                  {folder ? <FolderPlus /> : <Paperclip />}
                </Button>
              ))}
            {ready &&
              (models?.length || choice ? (
                <select
                  className="model"
                  title={choice || "Choix de Codex"}
                  aria-label="Modèle de cette conversation"
                  disabled={!!pending}
                  value={choice}
                  onChange={(e) => {
                    choose(e.target.value);
                    localStorage.setItem(preference, e.target.value);
                  }}
                >
                  <option value="">Choix de Codex</option>
                  {unavailable && (
                    <option disabled value={choice}>
                      Modèle indisponible
                    </option>
                  )}
                  {models?.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              ) : (
                <small>Catalogue indisponible</small>
              ))}
            <small className="grow">{mode}</small>
            {pending ? (
              <Button className="danger" onClick={() => void control()}>
                <Square />
                {t("conversation.stop")}
              </Button>
            ) : (
              <Button
                className="primary"
                disabled={!ready || unavailable || !text.trim()}
                onClick={() => void send()}
              >
                <ArrowUp />
                {error ? t("conversation.retry") : t("conversation.send")}
              </Button>
            )}
          </div>
        </section>
      </div>
      {panel && (
        <Inspector
          tab={tab}
          select={select}
          close={() => show(false)}
          details={details}
          context={
            <>
              {summary}
              {context}
            </>
          }
          diff={frame.diff}
          output={frame.output}
        />
      )}
      {approval && (
        <Modal
          title={t("conversation.authorization")}
          onClose={() => {
            void control(approval.approval);
            ask(undefined);
          }}
        >
          <ApprovalDetail frame={approval} />
          <div className="wrap">
            {[false, true].map((ok) => (
              <Button
                data-initial={!ok ? "" : undefined}
                className={ok ? "" : "primary"}
                key={String(ok)}
                onClick={() => {
                  void control(approval.approval, ok);
                  ask(undefined);
                }}
              >
                {ok ? "Accepter une fois" : "Refuser cette demande"}
              </Button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
