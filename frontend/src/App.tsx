import { Sky } from "./Sky";
import { Tabs } from "./components/uiverse/Tabs";
import { Vertical } from "./components/uiverse/Vertical";
import { Toggle } from "./components/uiverse/Toggle";
import { Bell } from "./components/uiverse/Bell";
import { AI } from "./components/uiverse/AI";
import { Star } from "./components/uiverse/Star";
import { credits } from "./components/uiverse/credits";
import { CardMenu } from "./components/uiverse/CardMenu";
import { useTheme } from "./Appearance";
import { Search, Users } from "lucide-react";
import { tools } from "./Tools";
import { localDate } from "./display";
import { Quota } from "./Quota";
import { Appearance, appearance, tone } from "./Appearance";
import { Tools, ToolMonitor } from "./Tools";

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
  ChevronsUpDown,
  CircleUserRound,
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
      <Toggle
        label="Activer les sons"
        value={audio.enabled}
        change={(enabled) => mix.setState({ enabled })}
      />{" "}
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
        <Toggle
          label="Numéros de ligne dans le code"
          value={lines}
          change={(lines) => options.setState({ lines })}
        />,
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
            <Toggle
              label="Animations réduites"
              value={reduce}
              change={(reduce) => display.setState({ reduce })}
            />
            <Toggle
              label="Aucune animation"
              value={off}
              change={(off) => options.setState({ off })}
            />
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
      {section("Projets et pièces jointes", <ContextSettings />)}
      {section("Sécurité et autorisations", <Protection />)}
    </>
  );
}
export function App() {
  const useLoaded = useAccounts((s) => s.loaded);
  const theme = useTheme();
  const { accent, compact: dense } = appearance();
  const [page, go] = useState<"chat" | "accounts" | "settings" | "about">(
    "chat",
  );
  const [mini, fold] = useState(() => innerWidth < 1100),
    [menu, toggle] = useState(false),
    [error, fail] = useState(false),
    [query, filter] = useState("");
  const { t } = useTranslation();
  const { accounts, providers, statuses, checking, refresh } = useAccounts(),
    meta = useMetadata();
  const projects = useProjects(go, () => fold(false));
  const active = projects.owner;
  const [bell, notify] = useState(false),
    [section, choose] = useState("Thèmes et densité"),
    [update, notice] = useState("");
  const tool = tools((s) => s.notice);
  const count = accounts.filter(
    (a) => a.enabled && !checking[a.id] && statuses[a.id] !== "connected",
  ).length;
  const notifications = [
    update,
    tool,
    active && meta[active.id]?.windows.some((w) => w.remaining === 0)
      ? "Quota épuisé · " + active.displayName
      : "",
  ].filter(Boolean);
  useEffect(() => {
    const resize = () => fold(innerWidth < 1100);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) =>
        e.target.toggleAttribute("data-away", !e.isIntersecting),
      ),
    );
    const observe = () =>
      document
        .querySelectorAll(
          ".rmx-Peg,.rmx-AI,.rmx-Pyramid,.rmx-Liquid,.rmx-Cubes,.rmx-Generating",
        )
        .forEach((el) => observer.observe(el));
    const updates = new MutationObserver(observe);
    updates.observe(document.body, { subtree: true, childList: true });
    observe();
    return () => {
      observer.disconnect();
      updates.disconnect();
    };
  }, []);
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
  const names = [
    "Thèmes et densité",
    "Apparence",
    "Sons",
    "Animations et performances",
    "Outils · Codex",
    "Projets et pièces jointes",
    "Sécurité et autorisations",
    "Mises à jour",
    "À propos",
  ].filter((v) => v.toLowerCase().includes(q));
  function jump(title: string) {
    choose(title);
    document
      .getElementById(
        title === "Mises à jour" ? "update-host" : "pref-" + title,
      )
      ?.scrollIntoView?.({ block: "start" });
  }
  const avatar = (
    <Button
      className="avatar"
      aria-label="Compte actif"
      title={active?.displayName ?? "Comptes"}
      onClick={() => toggle(true)}
    >
      {active?.displayName.slice(0, 1).toUpperCase() || <CircleUserRound />}
    </Button>
  );
  return (
    <MotionConfig
      reducedMotion={
        off || system || reduce || profile === "Minimale" ? "always" : "user"
      }
    >
      <div
        className="app"
        data-theme={theme}
        style={{ "--accent": tone(accent, theme) } as React.CSSProperties}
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
            sound(
              (node as HTMLInputElement).checked ? "activer" : "désactiver",
            );
          else if (node.closest("button"))
            sound(
              node.closest("dialog .primary,button[type=submit]")
                ? "valider"
                : "clic",
            );
        }}
      >
        <div className="skyHost">
          <Sky />
        </div>
        <header className="title">
          <div className="row brand">
            <Button
              className="mark"
              aria-label="Rail latéral"
              title="Réduire ou étendre le rail"
              onClick={() => fold(!mini)}
            >
              R
            </Button>
            <strong>Roomify</strong>
            <span className="drag grow" data-tauri-drag-region="">
              {projects.path && <Clip text={"/ " + projects.path} />}
            </span>
          </div>
          <Tabs
            label="Navigation"
            items={[
              { name: "Conversation", icon: <MessageSquare /> },
              { name: "Comptes", count, icon: <Users /> },
              { name: "Paramètres", icon: <Settings /> },
            ]}
            index={page === "chat" ? 0 : page === "accounts" ? 1 : 2}
            onChange={(i) => {
              filter("");
              go((["chat", "accounts", "settings"] as const)[i]);
            }}
          />
          <div className="row actionsTop">
            <Button
              title="Commandes · Ctrl+K"
              aria-label="Rechercher"
              onClick={projects.palette}
            >
              <Search />
              <span>Rechercher</span>
              <kbd>Ctrl K</kbd>
            </Button>
            <Bell
              key={notifications.length}
              aria-label="Notifications"
              title="Notifications"
              onClick={() => notify(true)}
            >
              {!!notifications.length && <b>{notifications.length}</b>}
            </Bell>
            <Quota id={active?.id} />
            {avatar}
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
          </div>
        </header>
        {bell && (
          <Modal title="Notifications" onClose={() => notify(false)}>
            <CardMenu>
              {!notifications.length ? (
                <p>Aucune notification</p>
              ) : (
                notifications.map((v) => (
                  <Button
                    key={v}
                    onClick={() => {
                      notify(false);
                      go(
                        v === tool
                          ? "settings"
                          : v === update
                            ? "about"
                            : "accounts",
                      );
                      if (v === tool)
                        requestAnimationFrame(() => jump("Outils · Codex"));
                    }}
                  >
                    {v}
                  </Button>
                ))
              )}
            </CardMenu>
          </Modal>
        )}
        <aside className="rail">
          <Button
            title="Afficher ou masquer les projets"
            aria-label="Afficher ou masquer les projets"
            className="railToggle"
            onClick={() => fold(!mini)}
          >
            <PanelLeft />
          </Button>
          <MotionConfig
            reducedMotion={
              off || system || reduce || profile === "Minimale"
                ? "always"
                : "user"
            }
          >
            {projects.sidebar}
          </MotionConfig>
          <div className="railAccount">
            <Button
              className="identity"
              title={status}
              aria-label="Sélectionner un compte"
              onClick={() => toggle(true)}
            >
              <CircleUserRound />
              <span className="grow">
                <Clip text={active?.displayName ?? "Compte"} />
                <small>{status}</small>
              </span>
              <ChevronsUpDown />
            </Button>
            <Quota id={active?.id} />
          </div>
        </aside>
        <main>
          <div className="stack toastStack" id="notices" />
          {error && <Toast>Commande de fenêtre indisponible</Toast>}
          {!useLoaded && (
            <div className="startup">
              <AI />
            </div>
          )}
          <div className="workspace" hidden={page !== "chat"}>
            {projects.body}
          </div>
          {page === "accounts" && <AccountsPage />}
          {(about || settings) && (
            <div className="settingsLayout" data-about={about}>
              {settings && (
                <nav className="prefNav stack">
                  <input
                    type="search"
                    placeholder="Rechercher une section"
                    aria-label="Rechercher une section"
                    value={query}
                    onChange={(e) => filter(e.target.value)}
                  />
                  <Vertical
                    options={names}
                    label="Sections"
                    value={section}
                    choose={jump}
                  />
                </nav>
              )}
              <div className="page stack preferences">
                {settings && (
                  <>
                    <Tabs
                      label="Réglages"
                      items={[
                        { name: "Interface" },
                        { name: "Outils" },
                        { name: "Sécurité" },
                      ]}
                      index={
                        section.includes("Outils")
                          ? 1
                          : section.includes("Sécurité")
                            ? 2
                            : 0
                      }
                      onChange={(i) =>
                        jump(
                          [
                            "Thèmes et densité",
                            "Outils · Codex",
                            "Sécurité et autorisations",
                          ][i],
                        )
                      }
                    />
                    <Preferences query={q} go={() => go("accounts")} />
                  </>
                )}
                <section id="update-host" hidden={!"mises à jour".includes(q)}>
                  <h2>Mises à jour</h2>
                  <p>Vérification au démarrage puis toutes les six heures.</p>
                </section>
                {"à propos".includes(q) && (
                  <section id="pref-À propos" className="stack">
                    <div className="row">
                      <AI calm />
                      <div>
                        <h2>À propos de Roomify</h2>
                        <p>{version} · Alln13k · Licence MIT</p>
                      </div>
                    </div>
                    <Star />
                    <p>Inter et JetBrains Mono · SIL OFL 1.1</p>
                    <details>
                      <summary>Composants Uiverse · Licence MIT</summary>
                      {credits.map(([name, author, url]) => (
                        <p key={name} title={url}>
                          {name} · {author} · MIT
                        </p>
                      ))}
                    </details>
                  </section>
                )}
              </div>
            </div>
          )}
          <Updates
            announce={notice}
            settings={(settings || about) && "mises à jour".includes(q)}
          />
        </main>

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
          <Modal
            title="Comptes"
            className="picker"
            onClose={() => toggle(false)}
          >
            <CardMenu>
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
                          {state(a)} ·{" "}
                          {a.lastCheckedAt
                            ? localDate(a.lastCheckedAt)
                            : "Jamais vérifié"}{" "}
                          · {quota(a)} ·{" "}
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
            </CardMenu>
          </Modal>
        )}
      </div>
    </MotionConfig>
  );
}
