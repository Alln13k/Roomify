import { Choice } from "./Choice";
import { RefreshCw, FilePlus } from "lucide-react";
import { useAttachments } from "./Attachments";
import { recheck, useAccounts } from "./features/accounts/store";
import { Fragment } from "react";
import { WrapText, RotateCcw } from "lucide-react";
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
  write: localStorage.getItem("roomify.writeGate") === "yes",
  activeWrite: false,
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
  const [wrap, wrapLines] = useState(false);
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
          title="Retour à la ligne"
          aria-label="Retour à la ligne"
          aria-pressed={wrap}
          onClick={() => wrapLines(!wrap)}
        >
          <WrapText />
        </Button>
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
      <pre className={wrap ? "wrapCode" : ""}>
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
export function ContextSettings() {
  return (
    <small>
      Fichiers du projet par référence. Pièces jointes temporaires transmises
      intégralement au prochain envoi. Estimation approximative hors images et
      historique.
    </small>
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
              "roomify.writeGate",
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
  accountPicker,
  accountId,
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
  accountPicker?: (locked: boolean) => ReactNode;
  accountId?: string;
  model?: string;
  ready: boolean;
  contextKey?: string;
  refresh: () => void;
  attach?: (folder: boolean) => void;
  details?: ReactNode;
  context?: ReactNode;
}) {
  const { t } = useTranslation();
  const meta = useMetadata((s) => s[accountId ?? ""]);
  const models = meta?.models;
  const checking = useAccounts((s) => s.checking[accountId ?? ""]);
  const preference = "roomify.model." + accountId + "." + id;
  const [choices, choose] = useState<Record<string, string>>({});
  const choice = choices[preference] ?? localStorage.getItem(preference) ?? "";
  const key = preference + ".effort." + choice;
  const levels = choice ? meta?.efforts?.[choice] : undefined;
  const effort = choices[key] ?? localStorage.getItem(key) ?? "";
  function save(k: string, v: string) {
    localStorage.setItem(k, v);
    choose((old) => ({ ...old, [k]: v }));
  }
  const unavailable =
    !!choice &&
    (!models?.includes(choice) || (!!effort && !levels?.includes(effort)));
  const [history, set] = useState<Message[]>([]);
  const [text, edit] = useState("");
  const [pending, start] = useState("");
  const [pulse, setPulse] = useState<"success" | "error">();
  const [answer, append] = useState("");
  const [error, fail] = useState("");
  const [frame, update] = useState<Frame>({});
  const [approval, ask] = useState<Frame>();
  const [preview, setPreview] = useState<{
    files: number;
    bytes: number;
    tokens: number;
  }>();
  const [revision, reload] = useState(0);
  const files = useAttachments(id, !!pending, fail);
  const live = useRef(false);
  useEffect(() => {
    if (!ready) return;
    let active = true;

    setPreview(undefined);
    void invoke<{
      files: number;
      bytes: number;
      tokens: number;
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
  const gate = useMode((s) => s.write);
  const [enabled, enable] = useState(false),
    [confirmWrite, promptWrite] = useState(false);
  const write = enabled && gate;
  const [panel, toggle] = useState(
    () => innerWidth >= 1200 && localStorage.getItem("roomify.open") === "yes",
  );
  const [tab, select] = useState(2);
  const [copied, mark] = useState(-1);
  const [up, setUp] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const current =
    frame.model || model || "modèle inconnu avant le prochain échange";
  useEffect(() => {
    useMode.setState({
      id,
      model:
        (choice || current) +
        (levels?.length ? " · " + (effort || "Par défaut du modèle") : ""),
      activeWrite: write,
    });
    return () => useMode.setState({ activeWrite: false });
  }, [id, current, choice, levels, effort, write]);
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
  async function send() {
    if (files.busy || unavailable || !ready || live.current || !text.trim())
      return;
    if (!preview) {
      fail("Vérifiez le contexte avant l’envoi.");
      return;
    }
    const sent = text;
    edit("");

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
          model: choice || null,
          account: accountId,
          effort: effort || null,
          attachments: files.files.map((f) => f.id),
        },
      });
      files.clear();
      if (accountId) localStorage.setItem("roomify.recent", accountId);
      setPulse("success");
      sound("fin");
      edit("");
    } catch (e) {
      setPulse("error");
      sound("erreur");
      edit(sent);
      reload((v) => v + 1);
      fail(typeof e === "string" ? e : t("conversation.offline"));
    } finally {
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
      octets de références ·{" "}
      {preview.tokens +
        Math.ceil(
          (new TextEncoder().encode(text).length +
            files.files.reduce((s, f) => s + (f.image ? 0 : f.size), 0)) /
            4,
        )}{" "}
      jetons hors images (estimation approximative)
    </small>
  );
  return (
    <div className="stage" onPaste={files.paste}>
      {files.overlay}
      <div className="chat">
        <header className="row">
          <Clip
            text={
              (account || "Choisissez un compte") +
              " · " +
              mode +
              " · " +
              current
            }
          />
          <span className="grow" />
          <Button
            aria-pressed={panel}
            title="Fichiers, commandes et contexte"
            onClick={() => show(!panel)}
          >
            <PanelRight />
            {frame.diff ? "Diff" : frame.output ? "Sortie" : "Inspecter"}
          </Button>
        </header>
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
            <Fragment key={i}>
              {m.created &&
                (!i ||
                  !history[i - 1].created ||
                  localDate(history[i - 1].created!).slice(0, 10) !==
                    localDate(m.created).slice(0, 10)) && (
                  <div className="dateRule">
                    {localDate(m.created).slice(0, 10)}
                  </div>
                )}
              <article className={m.role}>
                <h3 className="row">
                  {m.role === "user" ? (
                    <>
                      <UserRound />
                      Vous
                    </>
                  ) : (
                    <>
                      <Bot />
                      <Clip text={account || "Codex"} />
                    </>
                  )}
                  <small>{m.created && localDate(m.created).slice(11)}</small>
                  <span className="messageActions row">
                    <Button
                      title="Copier le message"
                      aria-label="Copier le message"
                      onClick={() =>
                        void navigator.clipboard
                          .writeText(m.body)
                          .then(() => mark(i))
                          .catch(() => fail("Copie impossible."))
                      }
                    >
                      {copied === i ? "Copié" : <Copy />}
                    </Button>
                    {m.role === "user" && (
                      <Button
                        title="Réessayer · reprendre dans le brouillon"
                        aria-label="Réessayer"
                        disabled={!!pending || !!text}
                        onClick={() => {
                          edit(m.body);
                          document
                            .querySelector<HTMLTextAreaElement>(
                              ".composer textarea",
                            )
                            ?.focus();
                        }}
                      >
                        <RotateCcw />
                      </Button>
                    )}
                  </span>
                </h3>
                {m.role === "assistant" ? (
                  <Answer body={m.body} />
                ) : (
                  <div className="prose">{m.body}</div>
                )}
              </article>
            </Fragment>
          ))}
          {pending && (
            <>
              <article className="user prose">{pending}</article>
              <article className="prose typing">
                <div className="row">
                  <Crystal small state="thinking" />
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
        <section className="composer stack glass">
          <div className="chips">
            {accountPicker?.(!!pending)}
            <Choice
              label="Modèle de cette conversation"
              disabled={!!pending || !ready || checking}
              value={choice}
              onChange={(v) => save(preference, v)}
              items={[
                { value: "", label: "Automatique (choix de Codex)" },
                ...(models ?? []).map((value) => ({ value, label: value })),
                ...(choice && !models?.includes(choice)
                  ? [
                      {
                        label: choice + " · indisponible",
                        value: choice,
                        disabled: true,
                      },
                    ]
                  : []),
              ]}
            >
              {models?.length && !models.includes("gpt-6.3-astra") ? (
                <small>
                  gpt-6.3-astra absent ? Sur 0.173.0, ce modèle nécessite une
                  version plus récente de Codex. Consultez la mise à jour des
                  outils. Accès selon le compte.
                </small>
              ) : null}
            </Choice>
            {!!levels?.length && (
              <Choice
                label="Effort"
                value={effort}
                disabled={!!pending}
                items={[
                  { value: "", label: "Par défaut du modèle" },
                  ...levels.map((value) => ({ value, label: value })),
                ]}
                onChange={(v) => save(key, v)}
              />
            )}
            <Choice
              label="Mode"
              value={mode}
              disabled={!!pending}
              items={[
                { value: "Lecture seule", label: "Lecture seule" },
                { value: "Écriture", label: "Écriture", disabled: !gate },
              ]}
              onChange={(v) =>
                v === "Écriture" ? promptWrite(true) : enable(false)
              }
            >
              {!gate && (
                <small>
                  Activation dans Paramètres → Sécurité et autorisations
                </small>
              )}
            </Choice>
          </div>
          {confirmWrite && (
            <Modal
              title="Activer l’écriture"
              onClose={() => promptWrite(false)}
            >
              <p>
                Codex pourra modifier les fichiers du projet sans nouvelle
                confirmation dans cette conversation.
              </p>
              <Button
                className="danger"
                onClick={() => {
                  enable(true);
                  promptWrite(false);
                }}
              >
                Confirmer l’écriture
              </Button>
            </Modal>
          )}
          {unavailable && !checking && (
            <small>Modèle ou effort indisponible. Modifiez la sélection.</small>
          )}
          {!ready && (
            <small>
              {account
                ? "Vérifiez le compte et Codex 0.173.0 ou ultérieur."
                : "Aucun compte connecté disponible."}
            </small>
          )}
          {error && <div role="alert">{error}</div>}
          <div className="row">
            {pulse && !pending && <Crystal small state={pulse} />}
            {summary}
          </div>
          {files.strip}
          <textarea
            disabled={!ready || !!pending}
            aria-label="Message"
            value={text}
            placeholder={t("conversation.message") + " · Ctrl + Entrée"}
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === "Enter") void send();
            }}
            onChange={(e) => edit(e.target.value)}
          />
          <div className="row">
            <Button
              aria-label="Joindre des documents ou images"
              title="Pièces jointes temporaires · texte, PNG, JPEG, GIF, WebP"
              disabled={!!pending || files.busy}
              onClick={files.pick}
            >
              <Paperclip />
            </Button>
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
                  {folder ? <FolderPlus /> : <FilePlus />}
                </Button>
              ))}
            <Button
              aria-label="Actualiser les modèles"
              title="Actualiser les modèles"
              disabled={!accountId || checking || !!pending}
              onClick={() => accountId && void recheck(accountId)}
            >
              <RefreshCw />
            </Button>
            <span className="grow" />
            {pending ? (
              <Button className="danger" onClick={() => void control()}>
                <Square />
                {t("conversation.stop")}
              </Button>
            ) : (
              <Button
                className="primary"
                disabled={
                  files.busy ||
                  checking ||
                  !ready ||
                  unavailable ||
                  !text.trim()
                }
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
