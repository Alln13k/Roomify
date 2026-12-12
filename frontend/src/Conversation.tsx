import { useMetadata } from "./features/accounts/metadata";
import { displayPath, failure } from "./display";
import { useTranslation } from "react-i18next";
import { Channel, invoke } from "@tauri-apps/api/core";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { Button, Modal } from "./ui";

type Message = { role: string; body: string };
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
    <div>
      <Button
        onClick={() =>
          void navigator.clipboard
            .writeText(source)
            .then(() => copy(true))
            .catch(() => copy(false))
        }
      >
        {copied ? "Copié" : "Copier"}
      </Button>
      <pre>
        <code>
          {lines
            ? lines.map((l, i) => (
                <span key={i}>
                  {l.map((t, j) => (
                    <span style={{ color: t.color }} key={j}>
                      {t.content}
                    </span>
                  ))}
                  {"\n"}
                </span>
              ))
            : source}
        </code>
      </pre>
    </div>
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
  return displayPath(String(v));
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
  return (
    <>
      <p>
        {frame.action?.includes("commandExecution")
          ? "Codex demande d’exécuter une commande."
          : frame.action?.includes("fileChange")
            ? "Codex demande de modifier des fichiers."
            : "Codex demande des permissions pour ce tour."}
      </p>
      {Object.entries(info)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => (
          <div key={k}>
            <strong>{labels[k] ?? k}</strong>
            <pre>
              {typeof v === "string"
                ? k === "commande"
                  ? v
                  : displayPath(v)
                : readable(v)}
            </pre>
          </div>
        ))}
      <p>
        Politique transmise {frame.policy} · Mode transmis {frame.sandbox}. Ces
        valeurs ne prouvent pas le backend Windows actif.
      </p>
      <p role="note">
        Roomify ne peut pas garantir que cette commande reste dans le bac à
        sable de lecture seule.
      </p>
      <p>
        Autoriser concerne cette demande uniquement, sans accord pour toute la
        session. Refuser rejette cette demande. Les permissions éventuellement
        accordées sont limitées au tour.
      </p>
      <details>
        <summary>Détails techniques</summary>
        <pre>{frame.detail}</pre>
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
    <section>
      <h2>Contexte joint</h2>
      <p>
        Le seuil s’applique au contexte joint. Estimation approximative de
        quatre octets par jeton.
      </p>
      {limits && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void invoke("workspace", { action: { kind: "saveLimits", limits } })
              .then(() => fail("Paramètres enregistrés."))
              .catch((e) => fail(failure(e).message));
          }}
        >
          <label>
            Confirmer au-delà de cette estimation de jetons
            <input
              type="number"
              min={1}
              max={524288}
              required
              value={limits.confirmTokens}
              onChange={(e) =>
                set({ ...limits, confirmTokens: Number(e.target.value) })
              }
            />
          </label>
          <Button type="submit">Enregistrer le seuil</Button>
        </form>
      )}
      {error && <p role="status">{error}</p>}
    </section>
  );
}
export function Protection() {
  const [write, set] = useState(
    localStorage.getItem("roomify.write") === "yes",
  );
  return (
    <>
      <h2 className="section">Autorisations Codex</h2>
      <label>
        <input
          type="checkbox"
          checked={write}
          onChange={(e) => {
            localStorage.setItem(
              "roomify.write",
              e.target.checked ? "yes" : "no",
            );
            set(e.target.checked);
          }}
        />{" "}
        Autoriser l’écriture dans le projet
      </label>
      <p>
        Par défaut, lecture seule. En écriture, Codex peut modifier des fichiers
        sans demander chaque fois. Les commandes de confiance peuvent aussi
        s’exécuter sans confirmation. Toute demande supplémentaire sera
        présentée pour décision.
      </p>
    </>
  );
}
export function Conversation({
  id,
  account,
  accountId,
  model,
  contextKey,
  ready,
  refresh,
}: {
  id: string;
  account?: string;
  accountId?: string;
  model?: string;
  ready: boolean;
  contextKey?: string;
  refresh: () => void;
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
  const write = localStorage.getItem("roomify.write") === "yes";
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
    if (unavailable || !ready || live.current || !text.trim()) return;
    if (!preview) {
      fail("Vérifiez le contexte avant l’envoi.");
      return;
    }
    if (preview.tokens > preview.threshold && !confirmed) {
      fail("Confirmez l’envoi du contexte volumineux.");
      return;
    }
    const sent = text;
    edit("");
    confirm(false);
    live.current = true;
    start(sent);
    fail("");
    append("");
    update({});
    const events = new Channel<Frame>();
    events.onmessage = (f) => {
      if (f.delta) append((v) => v + f.delta);
      else if (f.approval) ask(f);
      else update((prev) => ({ ...prev, ...f }));
    };
    try {
      await invoke("ask", {
        id,
        message: sent,
        events,
        write,
        options: {
          model: choice || null,
          consent: confirmed ? preview.digest : null,
        },
      });
      edit("");
    } catch (e) {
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
  return (
    <div className="chat">
      {history.map((m, i) => (
        <article key={i}>
          <strong>{m.role === "user" ? "Vous" : "Codex"}</strong>
          {m.role === "assistant" ? <Answer body={m.body} /> : <p>{m.body}</p>}
        </article>
      ))}
      {pending && (
        <>
          <p>{pending}</p>
          <p style={{ whiteSpace: "pre-wrap" }}>
            {answer || t("conversation.wait")}
          </p>
        </>
      )}
      {frame.output && (
        <details>
          <summary>Sortie des commandes · 64 Kio max.</summary>
          <pre>{frame.output}</pre>
        </details>
      )}
      {frame.diff && (
        <details open>
          <summary>Modifications · lecture seule</summary>
          <pre>
            {frame.diff.split("\n").map((l, i) => (
              <div
                key={i}
                style={{
                  background: l.startsWith("+")
                    ? "#234333"
                    : l.startsWith("-")
                      ? "#502b2b"
                      : "",
                }}
              >
                {l}
              </div>
            ))}
          </pre>
        </details>
      )}
      <p>
        {account || "Choisissez un compte dans Modifier le projet"} ·{" "}
        {write ? "Écriture dans le projet" : "Lecture seule"}{" "}
        {frame.model || model || "modèle inconnu avant le prochain échange"}
      </p>
      {ready &&
        (models?.length || choice ? (
          <label>
            Modèle de cette conversation
            <select
              disabled={!!pending}
              value={choice}
              onChange={(e) => {
                choose(e.target.value);
                localStorage.setItem(preference, e.target.value);
              }}
            >
              <option value="">Laisser Codex choisir</option>
              {unavailable && (
                <option disabled value={choice}>
                  Modèle indisponible
                </option>
              )}
              {models?.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p>
            Liste des modèles indisponible. Utilisez Vérifier dans Comptes pour
            actualiser.
          </p>
        ))}
      {!ready && account && (
        <p>
          Vérifiez la connexion dans Comptes. Les conversations nécessitent
          Codex 0.173.0 ou ultérieur.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {preview && (
        <p>
          {preview.files} fichiers · {preview.bytes} octets · {preview.tokens}{" "}
          jetons (estimation approximative)
        </p>
      )}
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
        onChange={(e) => edit(e.target.value)}
      />
      {pending ? (
        <Button onClick={() => void control()}>{t("conversation.stop")}</Button>
      ) : (
        <Button
          disabled={!ready || unavailable || !text.trim()}
          onClick={() => void send()}
        >
          {error ? t("conversation.retry") : t("conversation.send")}
        </Button>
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
          {[false, true].map((ok) => (
            <Button
              key={String(ok)}
              onClick={() => {
                void control(approval.approval, ok);
                ask(undefined);
              }}
            >
              {ok ? "Autoriser cette demande" : "Refuser cette demande"}
            </Button>
          ))}
        </Modal>
      )}
    </div>
  );
}
