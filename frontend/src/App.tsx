import { Quota } from "./Quota";
import { Appearance, appearance, tone } from "./Appearance";
import { Tools, ToolMonitor } from "./Tools";
import { Crystal } from "./Art";
import { useEffect, useState, type ReactNode } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MotionConfig, useReducedMotion } from "motion/react";
import {
  Minus,
  Square,
  X,
  PanelLeft,
  Settings,
  Volume2,
  VolumeX,
  Play,
  Keyboard,
  ChevronsUpDown,
  CircleUserRound,
  Layers,
  MessageSquare,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAccounts } from "./features/accounts/store";
import { useMetadata, remaining } from "./features/accounts/metadata";
import { AccountsPage } from "./features/accounts/AccountsPage";
import { Updates } from "./Update";
import { Protection, ContextSettings, useMode } from "./Conversation";
import { useProjects } from "./Projects";
import { Button, Clip, Modal, Toast } from "./ui";
import { mix, sound, unlock, tones, type Cue } from "./sound";
import { channel } from "./display";
declare const __VERSION__: string;
const display = create(
  persist(() => ({ level: "Automatique", reduce: false }), {
    name: "roomify.display.v1",
  }),
);
const options = create(
  persist(() => ({ off: false, compact: false, lines: false }), {
    name: "roomify.layout.2",
  }),
);
function Audio() {
  const audio = mix();
  return (
    <div className="stack">
      <label>
        <input
          type="checkbox"
          checked={audio.enabled}
          onChange={() => mix.setState({ enabled: !audio.enabled })}
        />
        Activer les sons
      </label>
      <div className="grid">
        {(["master", "Interface", "Notifications", "Alertes"] as const).map(
          (k) => (
            <label key={k}>
              {k === "master" ? "Volume général" : k} · {audio[k]} %
              <input
                type="range"
                min="0"
                max="100"
                value={audio[k]}
                onChange={(e) => mix.setState({ [k]: Number(e.target.value) })}
              />
            </label>
          ),
        )}
      </div>
      <div className="wrap">
        {(Object.keys(tones) as Cue[]).map((k) => (
          <Button
            data-preview
            key={k}
            disabled={!audio.enabled}
            onClick={() => sound(k)}
          >
            <Play />
            {k === "miseÀJour" ? "mise à jour" : k}
          </Button>
        ))}
      </div>
    </div>
  );
}
function Preferences({ go, query }: { go: () => void; query: string }) {
  const { level, reduce } = display(),
    { off, lines } = options();
  function section(title: string, children: ReactNode) {
    return (
      title.toLowerCase().includes(query) && (
        <section id={"pref-" + title} className="stack">
          <h2>{title}</h2>
          {children}
        </section>
      )
    );
  }
  return (
    <>
      {section("Thèmes et densité", <Appearance />)}
      {section(
        "Apparence",
        <label>
          <input
            type="checkbox"
            checked={lines}
            onChange={() => options.setState({ lines: !lines })}
          />
          Numéros de ligne dans le code
        </label>,
      )}
      {section("Sons", <Audio />)}
      {section(
        "Animations et performances",
        <>
          <div className="wrap">
            {["Automatique", "Minimale", "Équilibrée", "Élevée"].map((l) => (
              <Button
                key={l}
                aria-pressed={l === level}
                onClick={() => display.setState({ level: l })}
              >
                {l}
              </Button>
            ))}
          </div>
          <div className="wrap">
            <Button
              role="switch"
              aria-checked={reduce}
              onClick={() => display.setState({ reduce: !reduce })}
            >
              Animations réduites · {reduce ? "oui" : "non"}
            </Button>
            <label>
              <input
                type="checkbox"
                checked={off}
                onChange={() => options.setState({ off: !off })}
              />
              Aucune animation
            </label>
          </div>
          <small>
            Animations complètes par défaut. La réduction demandée par Windows
            reste prioritaire.
          </small>
        </>,
      )}
      {section(
        "Comptes",
        <Button onClick={go}>
          Gérer les comptes
          <ArrowUpRight />
        </Button>,
      )}
      {section("Outils · Codex", <Tools />)}
      {section("Projets et contexte", <ContextSettings />)}
      {section("Sécurité et autorisations", <Protection />)}
    </>
  );
}
export function App() {
  const { theme, accent, compact: dense } = appearance();
  const [page, go] = useState<"chat" | "accounts" | "settings" | "about">(
    "chat",
  );
  const [mini, fold] = useState(false),
    [menu, toggle] = useState(false),
    [error, fail] = useState(false),
    [query, filter] = useState("");
  const { t } = useTranslation();
  const { accounts, providers, statuses, checking, refresh } = useAccounts(),
    meta = useMetadata();
  const projects = useProjects(go, () => fold(false));
  const active = projects.owner;
  const [transition, animate] = useState(false);
  useEffect(() => {
    if (!active) return;
    animate(true);
    const timer = setTimeout(() => animate(false), 260);
    return () => clearTimeout(timer);
  }, [active?.id]);
  const state = (a: (typeof accounts)[number]) =>
    t(
      "accounts." +
        (!a.enabled
          ? "disabled"
          : checking[a.id]
            ? "checking"
            : (statuses[a.id] ?? a.lifecycle)),
    );
  const quota = (a?: typeof active) =>
    a &&
    a.enabled &&
    statuses[a.id] === "connected" &&
    meta[a.id]?.windows.length
      ? remaining(meta[a.id])
      : "Quota non disponible";
  const { level, reduce } = display(),
    { off, lines } = options(),
    system = useReducedMotion();
  const profile =
    level === "Automatique"
      ? navigator.hardwareConcurrency <= 2
        ? "Minimale"
        : navigator.hardwareConcurrency >= 8
          ? "Élevée"
          : "Équilibrée"
      : level;
  const audio = mix(),
    write = useMode((s) => s.activeWrite);
  useEffect(() => {
    void refresh();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [refresh]);
  useEffect(() => {
    const change = () =>
      document.documentElement.toggleAttribute(
        "data-idle",
        document.hidden || !document.hasFocus(),
      );
    change();
    window.addEventListener("blur", change);
    window.addEventListener("focus", change);
    document.addEventListener("visibilitychange", change);
    return () => {
      window.removeEventListener("blur", change);
      window.removeEventListener("focus", change);
      document.removeEventListener("visibilitychange", change);
      document.documentElement.removeAttribute("data-idle");
    };
  }, []);
  const settings = page === "settings",
    about = page === "about";
  const version = "v" + __VERSION__ + " · " + channel(__VERSION__);
  const q = settings ? query.trim().toLowerCase() : "";
  const status = active ? state(active) : "Aucun compte sélectionné";
  return (
    <div
      className="app"
      data-theme={theme}
      style={{ "--accent": tone(accent, theme) } as React.CSSProperties}
      onPointerMove={(e) => {
        if (e.currentTarget.dataset.still === "true") return;
        const el = (e.target as Element).closest<HTMLElement>(".empty");
        if (el) {
          el.style.setProperty(
            "--px",
            String((e.clientX / innerWidth - 0.5) * 8) + "px",
          );
          el.style.setProperty(
            "--py",
            String((e.clientY / innerHeight - 0.5) * 8) + "px",
          );
        }
      }}
      data-mini={mini}
      data-level={profile}
      data-compact={dense}
      data-lines={lines}
      data-still={!!(off || system || reduce || profile === "Minimale")}
      data-off={off}
      onClickCapture={(e) => {
        const node = e.target as HTMLElement;
        if (node.closest("[data-preview]")) return;
        if (node.closest("input[type=checkbox]"))
          sound((node as HTMLInputElement).checked ? "activer" : "désactiver");
        else if (node.closest("button"))
          sound(
            node.closest("dialog .primary,button[type=submit]")
              ? "valider"
              : "clic",
          );
      }}
    >
      <header className="title row">
        <Button
          title="Réduire ou étendre le rail"
          aria-label="Rail latéral"
          onClick={() => fold(!mini)}
        >
          <PanelLeft />
        </Button>
        <Layers />
        <b>Roomify</b>
        {projects.path && (
          <div className="row trail">
            <span>/</span>
            <Clip text={projects.path} />
            {active && (
              <>
                <span>/</span>
                <Clip text={active.displayName} />
              </>
            )}
          </div>
        )}
        <div className="drag grow" data-tauri-drag-region="" />
        <Button title="Raccourcis · Ctrl+/" onClick={projects.help}>
          <Keyboard />
        </Button>
        {isTauri() &&
          (
            [
              ["Réduire", Minus, "minimize"],
              ["Agrandir ou restaurer", Square, "toggleMaximize"],
              ["Fermer la fenêtre", X, "close"],
            ] as const
          ).map(([label, Icon, k]) => (
            <Button
              key={k}
              title={label}
              aria-label={label}
              onClick={() => {
                const handle = getCurrentWindow();
                void handle[k]().catch(() => fail(true));
              }}
            >
              <Icon />
            </Button>
          ))}
      </header>
      <aside className="rail">
        <MotionConfig
          reducedMotion={
            off || system || reduce || profile === "Minimale"
              ? "always"
              : "user"
          }
        >
          {projects.sidebar}
        </MotionConfig>
        <nav className="stack">
          <Quota id={active?.id} />
          <Button
            title="Conversation"
            aria-current={page === "chat" ? "page" : undefined}
            onClick={() => go("chat")}
          >
            <MessageSquare />
            <span>Conversation</span>
          </Button>
          <Button
            title="Paramètres"
            aria-current={settings ? "page" : undefined}
            onClick={() => {
              filter("");
              go("settings");
            }}
          >
            <Settings />
            <span>Paramètres</span>
          </Button>
          <Button
            className="identity"
            title={status}
            onClick={() => toggle(true)}
          >
            {transition ? <Crystal small /> : <CircleUserRound />}
            <span className="grow">
              <Clip text={active?.displayName ?? "Comptes"} />
              <small>
                {status}
                {active &&
                  meta[active.id]?.windows[0] &&
                  statuses[active.id] === "connected" && (
                    <span className="quota">
                      {" "}
                      · {meta[active.id].windows[0].remaining} %
                    </span>
                  )}
              </small>
            </span>
            <ChevronsUpDown />
          </Button>
        </nav>
      </aside>
      <main>
        {error && <Toast>Commande de fenêtre indisponible</Toast>}
        {page === "chat" ? (
          projects.body
        ) : page === "accounts" ? (
          <AccountsPage />
        ) : (
          <div className={settings ? "page stack preferences" : "page stack"}>
            <h1>{about ? "À propos et mises à jour" : "Paramètres"}</h1>
            {settings && (
              <>
                <nav className="stack prefNav" aria-label="Sections">
                  {[
                    "Thèmes et densité",
                    "Apparence",
                    "Sons",
                    "Animations et performances",
                    "Comptes",
                    "Outils · Codex",
                    "Projets et contexte",
                    "Sécurité et autorisations",
                    "Mises à jour",
                  ]
                    .filter((t) => t.toLowerCase().includes(q))
                    .map((t) => (
                      <Button
                        key={t}
                        onClick={() =>
                          document
                            .getElementById(
                              t === "Mises à jour"
                                ? "update-host"
                                : "pref-" + t,
                            )
                            ?.scrollIntoView({ block: "start" })
                        }
                      >
                        {t}
                      </Button>
                    ))}
                </nav>
                <input
                  type="search"
                  placeholder="Rechercher une section"
                  aria-label="Rechercher une section"
                  value={query}
                  onChange={(e) => filter(e.target.value)}
                />
                <Preferences query={q} go={() => go("accounts")} />
              </>
            )}
            <div id="update-host" hidden={!"mises à jour".includes(q)}>
              <h2>Mises à jour</h2>
              <p>Contrôle au démarrage puis toutes les six heures.</p>
            </div>
            {settings && "langue".includes(q) && (
              <section>Langue · Français</section>
            )}
            {"à propos".includes(q) && (
              <section>
                <h2>À propos de Roomify</h2>
                <p>{version} · Alln13k · Licence MIT</p>
                <p>Inter et JetBrains Mono · SIL OFL 1.1</p>
              </section>
            )}
          </div>
        )}
        <Updates settings={(settings || about) && "mises à jour".includes(q)} />
      </main>
      <div className="stack toastStack" id="notices" />
      <ToolMonitor />
      <footer className="row">
        <ShieldCheck />
        <Clip text={(active?.displayName ?? "Comptes") + " · " + status} />
        <Clip text={projects.model} />
        <span>{write ? "Build" : "Plan"}</span>
        <div className="grow">
          <Clip text={quota(active)} />
        </div>
        <Button
          aria-label="Couper ou rétablir le son"
          aria-pressed={!audio.enabled}
          onClick={() => mix.setState({ enabled: !audio.enabled })}
        >
          {audio.enabled ? <Volume2 /> : <VolumeX />}
        </Button>
        <Button onClick={() => go("about")}>{version}</Button>
      </footer>
      {menu && (
        <Modal title="Comptes" className="picker" onClose={() => toggle(false)}>
          {providers.map((p) => (
            <div className="stack" key={p.id}>
              <strong>{p.name}</strong>
              {accounts
                .filter((a) => a.providerId === p.id)
                .map((a) => (
                  <Button
                    className="profile"
                    key={a.id}
                    onClick={() => {
                      toggle(false);
                      if (
                        projects.canPick &&
                        a.enabled &&
                        statuses[a.id] === "connected"
                      ) {
                        projects.pick(a.id);
                        return;
                      }
                      projects.inspect(a.id);
                      go("accounts");
                    }}
                  >
                    <CircleUserRound />
                    <Clip text={a.displayName} />
                    <small>
                      {state(a)} · {quota(a)} ·{" "}
                      {projects.canPick &&
                      a.enabled &&
                      statuses[a.id] === "connected"
                        ? "Proposer par défaut pour ce projet"
                        : "Détails"}
                    </small>
                  </Button>
                ))}
            </div>
          ))}
          <Button
            className="primary"
            onClick={() => {
              toggle(false);
              go("accounts");
            }}
          >
            Gérer les comptes
          </Button>
        </Modal>
      )}
    </div>
  );
}
