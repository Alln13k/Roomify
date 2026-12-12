import { useTranslation } from "react-i18next";
import { Channel, invoke } from "@tauri-apps/api/core";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { Button, Modal } from "./ui";

type Message = { role: string; body: string };
type Frame = {
  model?: string;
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
  ready,
  refresh,
}: {
  id: string;
  account?: string;
  ready: boolean;
  refresh: () => void;
}) {
  const { t } = useTranslation();
  const [history, set] = useState<Message[]>([]);
  const [text, edit] = useState("");
  const [pending, start] = useState("");
  const [answer, append] = useState("");
  const [error, fail] = useState("");
  const [frame, update] = useState<Frame>({});
  const [approval, ask] = useState<Frame>();
  const live = useRef(false);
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
    if (!ready || live.current || !text.trim()) return;
    live.current = true;
    start(text);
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
      await invoke("ask", { id, message: text, events, write });
      edit("");
    } catch (e) {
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
        {write ? "Écriture dans le projet" : "Lecture seule"} {frame.model}
      </p>
      {!ready && account && (
        <p>
          Vérifiez la connexion dans Comptes. Les conversations nécessitent
          Codex 0.173.0 ou ultérieur.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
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
        <Button disabled={!ready || !text.trim()} onClick={() => void send()}>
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
          <pre>{approval.detail}</pre>
          {[false, true].map((ok) => (
            <Button
              key={String(ok)}
              onClick={() => {
                void control(approval.approval, ok);
                ask(undefined);
              }}
            >
              {ok ? t("conversation.approve") : t("conversation.decline")}
            </Button>
          ))}
        </Modal>
      )}
    </div>
  );
}
