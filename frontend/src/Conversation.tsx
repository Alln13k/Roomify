import { ProviderLogo } from "./ProviderLogo";

import { unixDesktop } from "./platform";
import { locale } from "./i18n";
import { glossary } from "./strings";
import { labelText } from "./i18n";
import { type Diagnostic } from "./BuildDiagnostic";
import { uiText } from "./i18n";
import {
  TransferDialog,
  exhausted,
  automatic,
  type Packet,
} from "./Continuity";
import { Quota } from "./Quota";
import { Choice } from "./Choice";
import { RefreshCw } from "lucide-react";
import { useAttachments } from "./Attachments";
import { refreshCatalog } from "./features/accounts/service";
import { recheck, useAccounts } from "./features/accounts/store";
import { memo, useLayoutEffect, useMemo } from "react";
import { WrapText, RotateCcw } from "lucide-react";
import { Inspector } from "./Inspector";

import { AI } from "./Orb";
import { Cubes } from "./components/uiverse/Cubes";
import { Generating } from "./components/uiverse/Generating";
import { MessageBox } from "./components/uiverse/MessageBox";
import { sound } from "./sound";
import { localDate } from "./display";
import { Clip } from "./ui";
import { create } from "zustand";
import {
  ArrowDown,
  ArrowUp,
  PanelRight,
  Plus,
  FolderPlus,
  Square,
  ShieldAlert,
  Copy,
  Bot,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
export const useMode = create(() => ({
  automatic: localStorage.getItem("roomify.policy") === "auto",
  activeWrite: false,
  incident: "",
  technical: "",
  id: "",
  model: "",
}));
import { useMetadata } from "./features/accounts/metadata";
import { displayPath, failure } from "./display";
import { useTranslation } from "react-i18next";
import { Channel, invoke } from "@tauri-apps/api/core";
import { useEffect, useRef, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import gfm from "remark-gfm";
import { Button, Modal } from "./ui";

import { Activity, PictureView, type Picture, type Log } from "./Activity";
type Message = {
  activity?: Log;
  messageId?: number;
  mode?: string;
  model?: string;
  session?: number;
  account?: string;
  provider?: string;
  providerId?: string;
  reason?: string;
  role: string;
  body: string;
  created?: string;
};
type Frame = {
  activity?: Log;
  previews?: Picture[];
  diagnostic?: Diagnostic;
  temporary?: boolean;
  contextWindow?: number;
  windows?: import("./features/accounts/metadata").Metadata["windows"];
  plan?: string;
  ticket?: string;
  questions?: {
    id: string;
    question: string;
    options?: { label: string; description: string }[];
  }[];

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
  const [highlight, set] = useState<{
    source: string;
    language: string;
    lines: { content: string; color?: string }[][];
  }>();
  const lines =
    highlight?.source === source && highlight.language === language
      ? highlight.lines
      : undefined;
  const [wrap, wrapLines] = useState(false);
  const [copied, copy] = useState<string>();
  useEffect(() => {
    let active = true;
    if (source.length < 65536 && language)
      void import("shiki/bundle/web")
        .then(async (shiki) => {
          if (!active || !Object.hasOwn(shiki.bundledLanguages, language))
            return;
          const { createJavaScriptRegexEngine } =
            await import("shiki/engine/javascript");
          if (!active) return;
          const highlighter = await shiki.createHighlighter({
            langs: [language as keyof typeof shiki.bundledLanguages],
            themes: ["github-dark"],
            engine: createJavaScriptRegexEngine(),
          });
          try {
            if (!active) return;
            const tokens = highlighter.codeToTokens(source, {
              lang: language as keyof typeof shiki.bundledLanguages,
              theme: "github-dark",
            });
            set({ source, language, lines: tokens.tokens });
          } finally {
            highlighter.dispose();
          }
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [source, language]);
  return (
    <section className="code">
      <div className="row">
        <small className="grow">{language || uiText("texte")}</small>
        <Button
          title={uiText("retour_a_la_ligne")}
          aria-label={uiText("retour_a_la_ligne")}
          aria-pressed={wrap}
          onClick={() => wrapLines(!wrap)}
        >
          <WrapText />
        </Button>
        <Button
          onClick={() =>
            void navigator.clipboard
              .writeText(source)
              .then(() => copy(source))
              .catch(() => copy(undefined))
          }
        >
          <Copy />
          {copied === source ? uiText("copie") : uiText("copier")}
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
const markdownComponents: Components = {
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
};
export const Answer = memo(function Answer({ body }: { body: string }) {
  return (
    <Markdown skipHtml remarkPlugins={[gfm]} components={markdownComponents}>
      {body}
    </Markdown>
  );
});
// Measure once on insertion. Keep the occupied height when expensive Markdown
// and activity nodes leave the viewport. Never unmount a focused control.
export function HistoryRow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, reserve] = useState<number>();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !node.isConnected) return;
        if (entry.isIntersecting) reserve(undefined);
        else if (
          !node.contains(document.activeElement) &&
          entry.boundingClientRect.height > 0
        )
          reserve(entry.boundingClientRect.height);
      },
      { root: node.closest(".messages"), rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ display: "flow-root", height }}>
      {height === undefined && children}
    </div>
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
    commande: uiText("commande"),
    dossier: uiText("dossier"),
    motif: uiText("motif_donne_par_codex"),
    réseau: uiText("acces_reseau_demande"),
    changements: uiText("modifications_de_fichiers"),
    permissions: uiText("permissions_demandees"),
  };
  const rename =
    typeof info.commande === "string" && /\bRename-Item\b/i.test(info.commande);
  return (
    <>
      <h3 className="row">
        <ShieldAlert />
        {rename
          ? uiText("codex_veut_renommer_un_element")
          : frame.action?.includes("commandExecution")
            ? uiText("executer_une_commande")
            : frame.action?.includes("fileChange")
              ? uiText("modifier_des_fichiers")
              : uiText("etendre_les_permissions_du_tour")}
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
          ? uiText("build_accepter_autorise_cette_action_une")
          : uiText("plan_les_extensions_de_permission_sont")}
      </div>
      <details>
        <summary>{uiText("details_techniques")}</summary>
        <pre>
          {frame.policy} · {frame.sandbox}
        </pre>
      </details>
    </>
  );
}
export function ContextSettings() {
  return <small>{uiText("fichiers_et_dossiers_joints_par_reference")}</small>;
}
export function Protection() {
  const automatic = useMode((s) => s.automatic);
  return (
    <section>
      <Choice
        label={uiText("autorisations")}
        value={automatic ? "auto" : "ask"}
        items={[
          { value: "ask", label: uiText("demander_avant_d_agir") },
          { value: "auto", label: uiText("automatique") },
        ]}
        onChange={(v) => {
          localStorage.setItem("roomify.policy", v);
          useMode.setState({ automatic: v === "auto" });
        }}
      />
      <p>{uiText("en_mode_automatique_codex_peut_executer")}</p>
    </section>
  );
}
export function Conversation({
  projectId,
  id,
  account,
  origin,
  instructions = "",
  references = [],
  destination,
  selectAccount,
  accountPicker,
  accountId,
  model,
  contextKey,
  ready,
  refresh,

  details,
  context,
}: {
  projectId?: string;
  id: string;
  account?: string;
  origin?: string;
  instructions?: string;
  references?: string[];
  destination?: string;
  selectAccount?: (v: string) => void;
  accountPicker?: (select: (v: string) => void) => ReactNode;
  accountId?: string;
  model?: string;
  ready: boolean;
  contextKey?: string;
  refresh: () => void;

  details?: ReactNode;
  context?: ReactNode;
}) {
  const { t } = useTranslation();
  const activeProvider = useAccounts((s) =>
    s.providers.find(
      (p) => p.id === s.accounts.find((a) => a.id === accountId)?.providerId,
    ),
  );
  const supportsAgent = !!activeProvider?.capabilities?.projectAgent;
  const engineReady = useAccounts((s) =>
    s.providers.some((p) => p.available && p.capabilities.agentRuntime),
  );
  const [agentProfile, setAgentProfile] = useState<string>();
  const agentActive =
    supportsAgent && engineReady && !!accountId && agentProfile === accountId;
  const textOnly = !!activeProvider?.capabilities?.textOnly && !agentActive;
  const reviewMode = textOnly && activeProvider?.capabilities?.documents;
  const requiresModel = activeProvider?.capabilities?.modelRequired;
  const textMode = activeProvider?.description || labelText("text_only");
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
  const [capacity, measure] = useState<{ key: string; limit: number }>();
  const [history, set] = useState<Message[]>([]);
  const [more, hasMore] = useState(false);
  const [fetching, fetchingPage] = useState(false);
  const generation = useRef(0);
  const anchor = useRef<{ height: number; top: number } | null>(null);
  const [text, edit] = useState("");
  const [pending, start] = useState("");
  const [loading, loaded] = useState(true);
  const [answer, append] = useState("");
  const channelOwner = useRef<Channel<Frame> | undefined>(undefined);
  const streamPaint = useRef<number | undefined>(undefined);
  const [temporary, keepUntilNextTurn] = useState("");
  const [error, fail] = useState("");
  const [frame, update] = useState<Frame>({});
  const [approval, ask] = useState<Frame>();
  const [preview, setPreview] = useState<{
    files: number;
    bytes: number;
    tokens: number;
  }>();
  const [revision, reload] = useState(0);
  const files = useAttachments(id, !!pending, fail, refresh);
  const live = useRef(false);
  const [target, request] = useState("");
  const [transfer, stage] = useState<Packet>();
  const switching = !!origin && origin !== accountId;
  const limit = exhausted(meta);
  const { accounts, providers } = useAccounts();
  const suggested = useRef("");
  const [waiting, waitFor] = useState("");
  function selectDestination(v: string) {
    if (live.current) {
      waitFor(v);
      return;
    }
    if (origin && v !== origin) request(v);
    else {
      stage(undefined);
      selectAccount?.(v);
    }
  }
  useEffect(() => {
    if (!pending && waiting) {
      if (origin) request(waiting);
      else selectAccount?.(waiting);
      waitFor("");
    }
  }, [pending, waiting, origin, selectAccount]);
  useEffect(() => {
    if (!limit) {
      suggested.current = "";
      return;
    }
    if (
      !pending &&
      !blockedForSuggestion() &&
      origin &&
      origin === accountId &&
      destination &&
      !target &&
      !waiting &&
      automatic() &&
      suggested.current !== origin
    ) {
      suggested.current = origin;
      let active = true;
      void invoke<boolean>("workspace", { action: { kind: "suggest", id } })
        .then((ok) => {
          if (active && ok && !live.current) request(destination);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
    function blockedForSuggestion() {
      return (
        live.current ||
        !!frame.diagnostic?.cause ||
        frame.diagnostic?.sandbox === "workspaceWrite"
      );
    }
  }, [
    limit,
    origin,
    accountId,
    destination,
    pending,
    target,
    waiting,
    id,
    frame,
  ]);
  useEffect(() => {
    update({});
    diagnose(undefined);
    authorize(undefined);
    confirmFull(false);
    setAgentProfile(undefined);
    enable(false);
    setPlan("");
    showGuide(false);
  }, [accountId, id]);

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
  const [plan, setPlan] = useState(""),
    [executing, execute] = useState(false),
    [questions, query] = useState<Frame>(),
    [answers, respond] = useState<string[]>([]);
  const buildKey = "roomify.build." + (projectId ?? id);
  function changeMode(mode: string) {
    execute(false);
    if (mode === labelText("full_access")) {
      confirmFull(true);
      return;
    }
    authorize(undefined);
    if (mode === uiText("plan")) enable(false);
    else if (localStorage.getItem(buildKey) === "yes") enable(true);
    else promptWrite(true);
  }
  const [enabled, enable] = useState(false),
    [confirmWrite, promptWrite] = useState(false);
  const write = !textOnly && enabled;
  const [full, authorize] = useState<string>();
  const [confirming, confirmFull] = useState(false);
  const [granting, grant] = useState(false);
  useEffect(() => {
    if (!full || !accountId) return;
    return () => {
      void invoke("full_access", {
        id,
        account: accountId,
        enable: false,
      }).catch(() => {});
    };
  }, [full, id, accountId]);
  async function activate() {
    grant(true);
    try {
      const token = await invoke<string | null>("full_access", {
        id,
        account: accountId,
        enable: true,
      });
      if (token) {
        authorize(token);
        enable(true);
      }
    } catch {
      fail(labelText("activation_refused_check_the_account"));
    } finally {
      grant(false);
      confirmFull(false);
    }
  }
  const [diagnostic, diagnose] = useState<Frame["diagnostic"]>();
  const effective =
    write &&
    frame.diagnostic?.sandbox === "workspaceWrite" &&
    !frame.diagnostic.cause;
  const [guide, showGuide] = useState(false);
  const [panel, toggle] = useState(
    () => innerWidth >= 1200 && localStorage.getItem("roomify.open") === "yes",
  );
  const [tab, select] = useState(2);
  const [copied, mark] = useState(-1);
  const [up, setUp] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroll.current;
    if (el && anchor.current) {
      el.scrollTop =
        anchor.current.top + el.scrollHeight - anchor.current.height;
      anchor.current = null;
    }
  }, [history]);
  function replaceHistory(page: Message[]) {
    generation.current++;
    fetchingPage(false);
    hasMore(page.length === 50);
    set(page);
  }
  async function earlier() {
    const before = history[0]?.messageId;
    if (!before || fetching) return;
    const current = generation.current;
    fetchingPage(true);
    try {
      const page = await invoke<Message[]>("workspace", {
        action: { kind: "earlier", id, before },
      });
      const el = scroll.current;
      if (!el || generation.current !== current) return;
      anchor.current = { height: el.scrollHeight, top: el.scrollTop };
      setUp(true);
      hasMore(page.length === 50);
      set([...page, ...history]);
    } catch {
      if (current === generation.current) fail(t("conversation.history"));
    } finally {
      if (current === generation.current) fetchingPage(false);
    }
  }
  const current = textOnly
    ? textMode
    : choice ||
      frame.model ||
      model ||
      meta?.automatic ||
      uiText("modele_inconnu_avant_le_prochain_echange");
  useEffect(() => {
    useMode.setState({
      id,
      model:
        (choice || current) +
        (levels?.length
          ? " · " + (effort || uiText("par_defaut_du_modele"))
          : ""),
      activeWrite: effective,
    });
    return () => useMode.setState({ id: "", activeWrite: false });
  }, [id, current, choice, levels, effort, effective]);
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
      fail(uiText("action_expiree")),
    );
  }
  useEffect(() => {
    let active = true;
    void invoke<Message[]>("workspace", { action: { kind: "history", id } })
      .then((m) => {
        if (active) replaceHistory(m);
      })
      .catch(() => fail(t("conversation.history")))
      .finally(() => {
        if (active) loaded(false);
      });
    return () => {
      active = false;
      generation.current++;
      channelOwner.current = undefined;
      window.clearTimeout(streamPaint.current);
      streamPaint.current = undefined;
      if (live.current)
        void invoke("control", { id, ticket: null, accept: false }).catch(
          () => {},
        );
    };
  }, [id, t]);
  async function send(message = text, build = write) {
    if (files.busy || unavailable || !ready || live.current || !message.trim())
      return;
    if (
      textOnly &&
      !reviewMode &&
      (files.files.length ||
        (references.length && !(switching && transfer && !transfer.references)))
    ) {
      fail(labelText("text_only"));
      return;
    }
    if (!preview && !(switching && transfer && !transfer.references)) {
      fail(uiText("verifiez_le_contexte_avant_l_envoi"));
      return;
    }
    if (switching && !transfer) {
      request(accountId ?? "");
      return;
    }
    if (requiresModel && !choice) {
      fail("Choisissez un modèle avant l’envoi.");
      return;
    }
    const sent = message;
    let proposed = "";
    let received = "";
    keepUntilNextTurn("");
    edit("");

    live.current = true;
    sound("envoi");
    setUp(false);
    useMode.setState({ incident: "" });
    start(sent);
    fail("");
    append("");
    update({});
    const events = new Channel<Frame>();
    let first = true;
    channelOwner.current = events;
    events.onmessage = (f) => {
      if (channelOwner.current !== events) return;
      if (f.activity) update((prev) => ({ ...prev, activity: f.activity }));
      if (f.diagnostic) {
        diagnose(f.diagnostic);
        const d = f.diagnostic;
        useMode.setState({
          technical: [
            d.version,
            d.policy,
            d.temporaryMxc ? labelText("mxc_requested") : "",
            d.readiness,
            d.sandbox,
          ].join(" · "),
        });
        if (f.diagnostic.cause) enable(false);
      }
      if (f.temporary) {
        keepUntilNextTurn(received);
        return;
      }
      if (f.contextWindow) measure({ key, limit: f.contextWindow });
      if (f.plan) proposed = f.plan;
      if (f.windows?.length && accountId) {
        useMetadata.setState((s) => ({
          [accountId]: {
            ...(s[accountId] ?? { models: [] }),
            windows: f.windows!,
            updated: Date.now(),
          },
        }));
        return;
      }
      if (f.questions) {
        respond(f.questions.map(() => ""));
        query(f);
        return;
      }
      if (f.delta) {
        if (first) {
          sound("début");
          first = false;
        }
        received += f.delta;
        // Preserve every chunk immediately for persistence and temporary replies.
        // Markdown only needs to be laid out once per short burst.
        if (received.length === f.delta.length) append(received);
        else if (streamPaint.current === undefined) {
          streamPaint.current = window.setTimeout(() => {
            streamPaint.current = undefined;
            append(received);
          }, 40);
        }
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
        write: build,
        options: {
          ...(switching ? { transfer } : {}),
          ...(agentActive ? { project_agent: true } : {}),
          automatic: !agentActive && !textOnly && useMode.getState().automatic,
          ...(build && full ? { full } : {}),
          ...(localStorage.getItem("roomify.output")
            ? { output_limit: Number(localStorage.getItem("roomify.output")) }
            : {}),
          model: choice || null,
          account: accountId,
          effort: effort || null,
          attachments: files.files.map((f) => f.id),
        },
      });
      setPlan(proposed);
      if (choice) localStorage.setItem(preference + ".accepted", choice);
      files.clear();
      if (accountId) localStorage.setItem("roomify.recent", accountId);

      sound("fin");
      edit("");
    } catch (e) {
      if (typeof e === "string" && /^Modèle (refusé|indisponible)/.test(e)) {
        const previous = localStorage.getItem(preference + ".accepted");
        save(
          preference,
          previous && previous !== choice && models?.includes(previous)
            ? previous
            : "",
        );
      }
      if (build) {
        authorize(undefined);
        enable(false);
        execute(false);
      }
      if (
        accountId &&
        typeof e === "string" &&
        e.includes(glossary.compte_deconnecte)
      )
        void recheck(accountId);

      if (
        accountId &&
        typeof e === "string" &&
        e.startsWith("Limite d’utilisation atteinte")
      )
        useMetadata.setState((s) => ({
          [accountId]: { ...s[accountId], limited: true },
        }));
      useMode.setState({
        incident:
          typeof e === "string" && e.startsWith("Limite d’utilisation")
            ? labelText("limit_reported")
            : build
              ? labelText("build_turn_failed")
              : labelText("exchange_interrupted_or_refused"),
      });
      sound("erreur");
      edit(sent);
      reload((v) => v + 1);
      fail(typeof e === "string" ? e : t("conversation.offline"));
    } finally {
      query(undefined);
      live.current = false;
      channelOwner.current = undefined;
      window.clearTimeout(streamPaint.current);
      streamPaint.current = undefined;
      ask(undefined);
      start("");
      append("");
      try {
        replaceHistory(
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
  const mode =
    full && write
      ? labelText("full_access")
      : write
        ? uiText("build")
        : uiText("plan");
  const count = (preview?.files ?? 0) + files.files.length;
  const bytes =
    (preview?.bytes ?? 0) +
    files.files.reduce((sum, f) => sum + (f.bytes ?? 0), 0);
  const estimate = Math.ceil(
    (bytes + new TextEncoder().encode(text).length) / 4,
  );
  const summary = preview && (
    <small>
      {count} {uiText("fichier")}
      {count === 1 ? "" : "s"} · {bytes} {uiText("octets_de_references")}{" "}
      {estimate}{" "}
      {estimate === 1
        ? "jeton hors images (estimation approximative)"
        : uiText("jetons_hors_images_estimation_approximative")}
      {capacity?.key === key && estimate > capacity.limit && (
        <strong role="alert">
          {uiText("contextWarning")} {capacity.limit}
        </strong>
      )}
    </small>
  );
  // Keep the entire history stable on each keystroke or streaming delta.
  const retryDisabled = !!pending || !!text;
  const dates = useMemo(
    () => history.map((m) => localDate(m.created)),
    [history],
  );
  const historyItems = useMemo(() => {
    return history.map((m, i) => (
      <HistoryRow key={m.messageId ?? i}>
        {m.created &&
          (!i ||
            !history[i - 1].created ||
            dates[i - 1].slice(0, 10) !== dates[i].slice(0, 10)) && (
            <div className="dateRule">{dates[i].slice(0, 10)}</div>
          )}
        {i > 0 && m.session !== history[i - 1].session && (
          <div className="dateRule">
            {labelText("switched")}{" "}
            {history[i - 1].account ?? labelText("previous_account")} →{" "}
            {m.account} · {history[i - 1].reason}
          </div>
        )}
        <article className={m.role}>
          <h3 className="row">
            {m.role === "user" ? (
              <>
                <UserRound />
                {uiText("vous")}
              </>
            ) : (
              <>
                <ProviderLogo id={m.providerId} />
                <Clip text={m.account || account || uiText("codex")} />
              </>
            )}
            <small>
              {m.role === "user" && m.account ? m.account + " · " : ""}
              {m.provider ??
                providers.find((p) => p.id === m.providerId)?.name ??
                labelText("unknown_provider")}{" "}
              · {m.created && dates[i].slice(11)}
            </small>
            <span className="messageActions row">
              <Button
                title={uiText("copier_le_message")}
                aria-label={uiText("copier_le_message")}
                onClick={() =>
                  void navigator.clipboard
                    .writeText(m.body)
                    .then(() => mark(m.messageId ?? i))
                    .catch(() => fail(uiText("copie_impossible")))
                }
              >
                {copied === (m.messageId ?? i) ? uiText("copie") : <Copy />}
              </Button>
              {m.role === "user" && (
                <Button
                  title={uiText("reessayer_reprendre_dans_le_brouillon")}
                  aria-label={uiText("reessayer")}
                  disabled={retryDisabled}
                  onClick={() => {
                    edit(m.body);
                    document
                      .querySelector<HTMLTextAreaElement>(".composer textarea")
                      ?.focus();
                  }}
                >
                  <RotateCcw />
                </Button>
              )}
            </span>
          </h3>
          {m.mode === "text"
            ? m.model && <small>{m.model}</small>
            : m.mode && (
                <small>
                  {m.mode} · {m.model}
                </small>
              )}
          {m.role === "assistant" ? (
            <>
              <Activity log={m.activity} message={m.messageId} />
              <Answer body={m.body} />
            </>
          ) : (
            <div className="prose">{m.body}</div>
          )}
        </article>
      </HistoryRow>
    ));
  }, [history, dates, retryDisabled, account, copied, providers]);
  return (
    <div className="stage" onPaste={files.paste}>
      {files.overlay}
      <div className="chat">
        {full && (
          <div role="alert" className="accessWarning">
            {labelText("full_access_active_commands_can_run")}
            <Button
              disabled={!!pending}
              onClick={() => {
                authorize(undefined);
                enable(true);
              }}
            >
              {labelText("return_to_build")}
            </Button>
          </div>
        )}
        {confirming && (
          <Modal
            title={labelText("full_project_access")}
            locked={granting}
            onClose={() => confirmFull(false)}
          >
            <p>{labelText("allowed_commands_edits_and_deletions_in")}</p>
            <Button disabled={granting} onClick={() => confirmFull(false)}>
              {labelText("cancel")}
            </Button>
            <Button
              className="danger"
              disabled={granting}
              onClick={() => void activate()}
            >
              {labelText("i_understand_the_risks_and_want")}
            </Button>
          </Modal>
        )}
        <header className="row chatHeading">
          {!unixDesktop && diagnostic?.cause && (
            <details>
              <summary>{labelText("technical_information")}</summary>
              <Button onClick={() => showGuide(!guide)}>
                {labelText("build_diagnostics")}
              </Button>
              {guide && (
                <small>
                  {diagnostic.readiness} · {diagnostic.sandbox}
                </small>
              )}
            </details>
          )}
          <Clip
            text={
              (account || uiText("choisissez_un_compte")) +
              " · " +
              (write && !effective
                ? labelText("writing_requested_unconfirmed")
                : mode) +
              " · " +
              current
            }
          />
          <span className="grow" />
          <Button
            aria-pressed={panel}
            title={uiText("fichiers_commandes_et_contexte")}
            onClick={() => show(!panel)}
          >
            <PanelRight />
            {frame.diff
              ? uiText("diff")
              : frame.output
                ? uiText("sortie")
                : uiText("inspecter")}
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
          {loading && (
            <div className="historyLoad" role="status">
              <Cubes />
              {uiText("ouverture_de_la_conversation")}
            </div>
          )}
          {!loading && !history.length && !pending && (
            <div className="empty">
              {activeProvider ? (
                <ProviderLogo id={activeProvider.id} size={30} />
              ) : (
                <Bot />
              )}
              <h2>{uiText("nouvelle_conversation")}</h2>
              <p>{uiText("decrivez_votre_demande_et_joignez_les")}</p>
            </div>
          )}
          {more && (
            <Button disabled={fetching} onClick={() => void earlier()}>
              {uiText("earlierMessages")}
            </Button>
          )}
          {historyItems}
          {!pending &&
            frame.previews?.map((pic, i) => (
              <PictureView key={i} index={i} initial={pic} />
            ))}
          {!pending && temporary && (
            <article className="assistant">
              <small>{uiText("temporaryResponse")}</small>
              <Answer body={temporary} />
            </article>
          )}
          {pending && (
            <>
              <article className="user prose">{pending}</article>
              <article className="prose typing">
                <Activity live log={frame.activity} output={frame.output} />
                {!answer ? (
                  <div className="thinking" role="status">
                    <AI plain />
                    <Generating />
                  </div>
                ) : (
                  <Answer body={answer} />
                )}
              </article>
            </>
          )}
        </div>
        {up && (
          <Button className="bottom glass" onClick={() => setUp(false)}>
            <ArrowDown />
            {uiText("aller_en_bas")}
          </Button>
        )}
        {waiting && pending && (
          <Modal title={labelText("generating")} onClose={() => waitFor("")}>
            <Button onClick={() => waitFor("")}>
              {labelText("wait_and_stay_here")}
            </Button>
            <Button onClick={() => void control()}>
              {labelText("stop_and_switch")}
            </Button>
          </Modal>
        )}
        {target && origin && (
          <TransferDialog
            key={target}
            id={id}
            source={origin}
            target={target}
            refs={references}
            initial={instructions}
            draft={text}
            limited={!!exhausted(useMetadata.getState()[origin])}
            previous={target === accountId ? transfer : undefined}
            close={() => request("")}
            accept={(p) => {
              stage({
                ...p,
                reason:
                  useAccounts.getState().statuses[origin] === "disconnected"
                    ? "offline"
                    : error
                      ? "error"
                      : "manual",
              });
              selectAccount?.(target);
              request("");
            }}
          />
        )}
        <MessageBox>
          {!!limit && (
            <div role="status">
              {account} {labelText("limit_reached")}{" "}
              {limit.minutes === 300
                ? "5 h"
                : limit.minutes === 10080
                  ? "7 j"
                  : limit.minutes
                    ? limit.minutes + " min"
                    : ""}{" "}
              {limit.reset
                ? " " +
                  labelText("resets") +
                  " " +
                  new Date(limit.reset * 1000).toLocaleString(locale)
                : ""}{" "}
              {destination && (
                <Button
                  disabled={!!pending}
                  onClick={() => selectDestination(destination)}
                >
                  {labelText("switch_to")}{" "}
                  {accounts.find((a) => a.id === destination)?.displayName}
                </Button>
              )}
            </div>
          )}
          {switching && (
            <div role="status">
              {labelText("ready_to_resume")} {account}{" "}
              <Button
                disabled={!!pending}
                onClick={() => request(accountId ?? "")}
              >
                {labelText("review_summary")}
              </Button>
              <Button
                disabled={!!pending}
                onClick={() => selectDestination(origin)}
              >
                {labelText("cancel_switch")}
              </Button>
            </div>
          )}
          {supportsAgent &&
            (engineReady ? (
              <>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={agentActive}
                    disabled={!!pending || !ready}
                    onChange={(e) => {
                      setAgentProfile(e.target.checked ? accountId : undefined);
                      authorize(undefined);
                      enable(false);
                      setPlan("");
                      update({});
                    }}
                  />
                  {locale === "en-US"
                    ? "Project agent via Codex CLI"
                    : "Agent de projet via Codex CLI"}
                </label>
                {agentActive && (
                  <small>
                    {locale === "en-US"
                      ? "Requires Responses and tool support. Each turn starts a new session. The approved Codex CLI receives your API key if needed. Project data can reach the selected provider."
                      : "Le modèle doit accepter Responses et les outils. Une session par tour. La CLI Codex approuvée reçoit votre clé API si nécessaire. Des données du projet peuvent être transmises au fournisseur choisi."}
                  </small>
                )}
              </>
            ) : (
              <small>
                {locale === "en-US"
                  ? "Approve Codex CLI in Accounts to use the project agent."
                  : "Vérifiez la CLI Codex dans Comptes pour activer l’agent de projet."}
              </small>
            ))}
          {textOnly && <small>{textMode}</small>}
          {reviewMode && (
            <small>
              {locale === "en-US"
                ? "Only confirmed file copies are sent. Up to 12 items, 128 KiB of UTF-8 text. No folder or write access."
                : "Seules les copies confirmées sont envoyées. 12 fichiers maximum, 128 Kio de texte UTF-8. Aucun dossier ni écriture."}{" "}
              {activeProvider?.capabilities.inlineImages &&
                (locale === "en-US"
                  ? "Up to four image previews."
                  : "Jusqu’à quatre aperçus d’images.")}
            </small>
          )}
          {!textOnly && !full && (
            <small>
              {write
                ? labelText("build_approvals")
                : labelText("plan_read_only")}
            </small>
          )}
          <div className="chips">
            {accountPicker?.(selectDestination)}
            <Quota id={accountId} />
            {textOnly &&
              (models?.length ? (
                <Choice
                  label={uiText("modele_de_cette_conversation")}
                  disabled={!!pending || checking}
                  value={choice}
                  onChange={(v) => save(preference, v)}
                  items={[
                    { value: "", label: "Choisir un modèle" },
                    ...models.map((value) => ({ value, label: value })),
                  ]}
                />
              ) : (
                <small>
                  {requiresModel
                    ? "Catalogue indisponible · vérifiez le compte"
                    : "Modèle géré par l’outil"}
                </small>
              ))}
            {!textOnly && (
              <>
                {" "}
                <Choice
                  label={uiText("modele_de_cette_conversation")}
                  disabled={!!pending || !ready || checking || !models?.length}
                  value={choice}
                  onChange={(v) => save(preference, v)}
                  items={[
                    ...(requiresModel
                      ? []
                      : [{ value: "", label: uiText("automatique") }]),
                    ...(models ?? []).map((value) => ({
                      value,
                      label: value,
                      detail: meta?.images?.includes(value)
                        ? uiText("texte_et_images")
                        : uiText("modele_du_compte"),
                      badge:
                        value === meta?.automatic
                          ? uiText("par_defaut")
                          : undefined,
                    })),
                    ...(choice && !models?.includes(choice)
                      ? [
                          {
                            label: choice + uiText("indisponible"),
                            value: choice,
                            disabled: true,
                          },
                        ]
                      : []),
                  ]}
                >
                  {!agentActive &&
                  models?.length &&
                  !models.includes("gpt-6.3-astra") ? (
                    <small>{uiText("gpt_6_3_astra_absent_sur")}</small>
                  ) : null}
                </Choice>
                {!!levels?.length && (
                  <Choice
                    label={uiText("reflexion")}
                    value={effort}
                    disabled={!!pending}
                    items={[
                      { value: "", label: uiText("par_defaut_du_modele") },
                      ...levels.map((value) => ({ value, label: value })),
                    ]}
                    onChange={(v) => save(key, v)}
                  />
                )}
                <Choice
                  label={uiText("mode")}
                  value={mode}
                  disabled={!!pending}
                  items={[
                    {
                      value: uiText("plan"),
                      label: uiText("plan"),
                      detail: uiText("explorer_et_proposer_sans_modifier"),
                    },
                    {
                      value: uiText("build"),
                      label:
                        write && !effective
                          ? labelText("build_requested")
                          : uiText("build"),
                      detail: uiText("modifier_le_projet"),
                    },
                    ...(!unixDesktop && !agentActive
                      ? [
                          {
                            value: labelText("full_access"),
                            label: labelText("full_access"),
                            detail: labelText("project_no_individual_prompts"),
                            disabled: !accountId || !ready,
                          },
                        ]
                      : []),
                  ]}
                  onChange={changeMode}
                />
              </>
            )}
          </div>
          {plan && !pending && (
            <Button
              disabled={!!text || !ready || files.busy}
              onClick={() => {
                execute(true);
                promptWrite(true);
              }}
            >
              {uiText("executer_ce_plan")}
            </Button>
          )}
          {confirmWrite && (
            <Modal
              title={uiText("activer_build")}
              onClose={() => promptWrite(false)}
            >
              <p>{uiText("codex_pourra_modifier_les_fichiers_du")}</p>
              <Button
                className="danger"
                onClick={() => {
                  localStorage.setItem(buildKey, "yes");
                  enable(true);
                  promptWrite(false);
                  if (executing) {
                    execute(false);
                    void send(glossary.execute_ce_plan + plan, true);
                  }
                }}
              >
                {uiText("confirmer_build")}
              </Button>
            </Modal>
          )}
          {unavailable && !checking && (
            <small>{uiText("modele_ou_effort_indisponible_modifiez_la")}</small>
          )}
          {!ready && (
            <small>
              {textOnly
                ? labelText("verify_manual")
                : account
                  ? uiText("verifiez_le_compte_et_codex_0")
                  : uiText("aucun_compte_connecte_disponible")}
            </small>
          )}
          {error && <div role="alert">{error}</div>}
          {textOnly && (
            <details>
              <summary>
                {reviewMode
                  ? locale === "en-US"
                    ? "The provider receives your message, these instructions and any confirmed file copies."
                    : "Le fournisseur reçoit le message, ces instructions et les copies de fichiers confirmées."
                  : labelText("text_review")}
              </summary>
              <pre>{switching ? transfer?.instructions : instructions}</pre>
            </details>
          )}
          <div className="row">{summary}</div>
          {files.strip}
          <textarea
            disabled={!ready || !!pending}
            aria-label={uiText("message")}
            value={text}
            rows={1}
            placeholder={
              (textOnly && !reviewMode
                ? labelText("text_prompt")
                : t("conversation.message")) + uiText("ctrl_entree")
            }
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === "Enter") void send();
            }}
            onChange={(e) => edit(e.target.value)}
          />
          <div className="row">
            {reviewMode && (
              <Button
                className="attachPlus"
                aria-label={
                  locale === "en-US"
                    ? "Attach files for review"
                    : "Joindre des fichiers pour la revue"
                }
                disabled={!!pending || files.busy}
                onClick={files.pick}
              >
                <Plus />
              </Button>
            )}
            {!textOnly && (
              <>
                {" "}
                <Button
                  className="attachPlus"
                  aria-label={uiText("joindre_des_documents_ou_images")}
                  title={uiText("joindre_par_reference_ctrl_j")}
                  disabled={!!pending || files.busy}
                  onClick={files.pick}
                >
                  <Plus />
                </Button>
                <Button
                  disabled={!!pending || files.busy}
                  title={uiText("joindre_un_dossier")}
                  aria-label={uiText("joindre_un_dossier")}
                  onClick={files.folders}
                >
                  <FolderPlus />
                </Button>
                <Button
                  aria-label={uiText("actualiser_les_modeles")}
                  title={uiText("actualiser_les_modeles")}
                  disabled={!accountId || checking || !!pending}
                  onClick={() => accountId && void refreshCatalog(accountId)}
                >
                  <RefreshCw />
                </Button>
              </>
            )}
            <span className="grow" />
            {pending && answer && <AI small plain />}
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
        </MessageBox>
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
              {files.files.map((f) => (
                <Clip key={f.id} text={f.name} />
              ))}
              {context}
            </>
          }
          diff={frame.diff}
          output={frame.output}
        />
      )}
      {questions?.questions && (
        <Modal
          title={uiText("questions_de_codex")}
          onClose={() => void control()}
        >
          {questions.questions.map((q, i) => (
            <fieldset key={q.id}>
              <legend>{q.question}</legend>
              {q.options?.map((o) => (
                <Button
                  key={o.label}
                  title={o.description}
                  aria-pressed={answers[i] === o.label}
                  onClick={() =>
                    respond(answers.map((a, j) => (i === j ? o.label : a)))
                  }
                >
                  {o.label}
                </Button>
              ))}
              <input
                aria-label={q.question}
                value={answers[i]}
                onChange={(e) =>
                  respond(answers.map((a, j) => (i === j ? e.target.value : a)))
                }
              />
            </fieldset>
          ))}
          <Button
            disabled={answers.some((a) => !a.trim())}
            onClick={() =>
              void invoke("control", {
                id,
                ticket: questions.ticket,
                accept: false,
                answers,
              })
                .then(() => query(undefined))
                .catch(() => fail(uiText("question_expiree")))
            }
          >
            {uiText("repondre")}
          </Button>
        </Modal>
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
            {(write ? [false, true] : [false]).map((ok) => (
              <Button
                data-initial={!ok ? "" : undefined}
                className={ok ? "" : "primary"}
                key={String(ok)}
                onClick={() => {
                  void control(approval.approval, ok);
                  ask(undefined);
                }}
              >
                {ok
                  ? uiText("accepter_une_fois")
                  : uiText("refuser_cette_demande")}
              </Button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
