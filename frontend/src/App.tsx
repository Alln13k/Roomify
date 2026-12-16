import { ProviderLogo } from "./ProviderLogo";
import roomifyLogo from "./logos/roomify.svg";

import { mac, unixDesktop } from "./platform";
import { Choice } from "./Choice";
import { glossary } from "./strings";
import { labelText, locale } from "./i18n";
import { uiText } from "./i18n";
import { effectProfile } from "./effectProfile";
import { Sky } from "./Sky";
import { Tabs } from "./components/uiverse/Tabs";
import { Vertical } from "./components/uiverse/Vertical";
import { Toggle } from "./components/uiverse/Toggle";
import { Bell } from "./components/uiverse/Bell";
import { AI } from "./Orb";
import { Star } from "./components/uiverse/Star";
import { credits } from "./components/uiverse/credits";
import { CardMenu } from "./components/uiverse/CardMenu";
import { useTheme } from "./Appearance";
import { Room, RoomStop } from "./Room";
import { Search, Users, Network } from "lucide-react";
import { OutputLimit } from "./Activity";
import { ContinuitySettings } from "./Continuity";
import { tools } from "./Tools";
import { localDate } from "./display";
import { Quota } from "./Quota";
import { Appearance, appearance, tone } from "./Appearance";
import { Tools, ToolMonitor } from "./Tools";

import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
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
import {
  useMetadata,
  remaining,
  footerQuota,
} from "./features/accounts/metadata";
import { Updates } from "./Update";
import { Protection, ContextSettings, useMode } from "./Conversation";
import { useProjects } from "./Projects";
import { Button, Clip, Modal, Toast } from "./ui";
import { mix, sound, unlock, tones, type Cue } from "./sound";
import { channel } from "./display";
declare const __VERSION__: string;
const AccountsPage = lazy(async () => ({
  default: (await import("./features/accounts/AccountsPage")).AccountsPage,
}));

export function AboutDocument({ kind }: { kind: "changes" | "licenses" }) {
  const [text, setText] = useState<string>();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    const doc =
      kind === "changes"
        ? import("../../CHANGELOG.md?raw")
        : import("../../THIRD_PARTY_NOTICES.md?raw");
    void doc.then(
      (module) => {
        if (active) setText(module.default);
      },
      () => {
        if (active) setText(uiText("unavailable"));
      },
    );
    return () => {
      active = false;
    };
  }, [open, kind]);
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{uiText(kind)}</summary>
      {open && <pre className="document">{text ?? uiText("chargement")}</pre>}
    </details>
  );
}
const display = create(
  persist(() => ({ level: glossary.automatique as string, reduce: false }), {
    name: "roomify.display.v1",
  }),
);
const options = create(
  persist(
    () => ({ size: "14", orb: true, off: false, compact: false, lines: false }),
    {
      name: "roomify.layout.2",
    },
  ),
);
function Audio() {
  const audio = mix();
  return (
    <div className="stack">
      <Toggle
        label={uiText("activer_les_sons")}
        value={audio.enabled}
        change={(enabled) => mix.setState({ enabled })}
      />{" "}
      <div className="grid">
        {(
          [
            "master",
            uiText("interface"),
            uiText("notifications"),
            glossary.alertes,
          ] as const
        ).map((k) => (
          <label key={k}>
            {k === "master"
              ? uiText("volume_general")
              : k === glossary.alertes
                ? uiText("alertes")
                : k}{" "}
            · {audio[k]} %
            <input
              type="range"
              min="0"
              max="100"
              value={audio[k]}
              onChange={(e) => mix.setState({ [k]: Number(e.target.value) })}
            />
          </label>
        ))}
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
            {k === "miseÀJour" ? uiText("mise_a_jour") : uiText(`cue_${k}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
function Reading() {
  const { size, orb } = options();
  const [language, choose] = useState(
    localStorage.getItem("roomify.language") || "fr",
  );
  return (
    <div className="wrap">
      <strong>{uiText("language")}</strong>
      <Choice
        label={uiText("language")}
        value={language}
        items={[
          { value: "fr", label: "Français" },
          { value: "en", label: "English" },
        ]}
        onChange={(value) => {
          localStorage.setItem("roomify.language", value);
          choose(value);
        }}
      />
      {document.documentElement.lang !== language && (
        <small role="status">{uiText("nextLaunch")}</small>
      )}
      <strong>{uiText("textSize")}</strong>
      <Choice
        label={uiText("textSize")}
        value={size}
        items={["14", "16", "18"].map((value) => ({
          value,
          label: value + " px",
        }))}
        onChange={(size) => options.setState({ size })}
      />
      <Toggle
        label={uiText("glassOrb")}
        value={orb}
        change={(orb) => options.setState({ orb })}
      />
    </div>
  );
}
export function BackupSettings() {
  const [busy, wait] = useState(false);
  const [status, report] = useState("");
  async function run(importing: boolean) {
    wait(true);
    report("");
    try {
      if (
        await invoke<boolean>("portable_archive", {
          importing,
          english: locale === "en-US",
        })
      ) {
        report(uiText(importing ? "importDone" : "exportDone"));
        if (importing) window.dispatchEvent(new Event("roomify-restored"));
      }
    } catch {
      report(uiText("archiveFailed"));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>{uiText("archiveHelp")}</p>
      <p>{uiText("importHelp")}</p>
      <div className="wrap">
        <Button disabled={busy} onClick={() => void run(false)}>
          {uiText("exportData")}
        </Button>
        <Button disabled={busy} onClick={() => void run(true)}>
          {uiText("importData")}
        </Button>
      </div>
      {status && <small role="status">{status}</small>}
    </>
  );
}
function Preferences({ go, query }: { go: () => void; query: string }) {
  const terminals = useAccounts((s) => s.providers).filter(
    (p) =>
      p.available &&
      ["anthropic.claude-code", "google.antigravity", "cursor.agent"].includes(
        p.id,
      ),
  );
  const [revokeError, setRevokeError] = useState(false);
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
      {section(
        uiText("themes_et_densite"),
        <>
          <Appearance />
          <Reading />
        </>,
      )}
      {section(
        uiText("apparence"),
        <Toggle
          label={uiText("numeros_de_ligne_dans_le_code")}
          value={lines}
          change={(lines) => options.setState({ lines })}
        />,
      )}
      {section(uiText("sons"), <Audio />)}
      {section(
        uiText("animations_et_performances"),
        <>
          <div className="wrap">
            {[
              glossary.automatique,
              glossary.minimale,
              glossary.equilibree,
              glossary.elevee,
            ].map((l) => (
              <Button
                key={l}
                aria-pressed={l === level}
                onClick={() => display.setState({ level: l })}
              >
                {l === glossary.minimale
                  ? uiText("minimale")
                  : l === glossary.elevee
                    ? uiText("elevee")
                    : l === glossary.equilibree
                      ? uiText("equilibree")
                      : uiText("automatique")}
              </Button>
            ))}
          </div>
          <div className="wrap">
            <Toggle
              label={uiText("animations_reduites")}
              value={reduce}
              change={(reduce) => display.setState({ reduce })}
            />
            <Toggle
              label={uiText("aucune_animation")}
              value={off}
              change={(off) => options.setState({ off })}
            />
          </div>
          <small>
            {uiText("animations_completes_par_defaut_la_reduction")}
          </small>
        </>,
      )}
      {section(
        uiText("comptes"),
        <Button onClick={go}>
          {uiText("gerer_les_comptes")}
          <ArrowUpRight />
        </Button>,
      )}
      {section(
        labelText("continuity"),
        <>
          <ContinuitySettings />
          <OutputLimit />
        </>,
      )}
      {section(
        uiText("outils_codex"),
        unixDesktop ? (
          <Button onClick={go}>{uiText("comptes")}</Button>
        ) : (
          <Tools />
        ),
      )}
      {section(uiText("projets_et_pieces_jointes"), <ContextSettings />)}
      {isTauri() &&
        terminals.length > 0 &&
        section(
          "Consentements des fournisseurs",
          <>
            <p>
              La révocation bloque les prochains lancements. Elle conserve tes
              comptes et laisse les opérations déjà lancées se terminer.
            </p>
            {terminals.map((p) => (
              <Button
                key={p.id}
                onClick={async () => {
                  try {
                    await invoke("revoke_terminal", { providerId: p.id });
                    await useAccounts.getState().refresh();
                  } catch {
                    setRevokeError(true);
                  }
                }}
              >
                Révoquer · {p.name}
              </Button>
            ))}
            {revokeError && (
              <p role="alert">
                Révocation impossible. Termine les opérations en cours et
                réessaie.
              </p>
            )}
          </>,
        )}
      {isTauri() && section(uiText("archiveTitle"), <BackupSettings />)}
      {section(uiText("securite_et_autorisations"), <Protection />)}
    </>
  );
}
export function App() {
  const useLoaded = useAccounts((s) => s.loaded);
  const theme = useTheme();
  const { accent, compact: dense, customBase, customAccent } = appearance();
  const [page, go] = useState<
    "chat" | "accounts" | "room" | "settings" | "about"
  >("chat");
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
    [section, choose] = useState<string>(uiText("themes_et_densite")),
    [update, notice] = useState("");
  const tool = tools((s) => s.notice);
  const count = accounts.filter(
    (a) => a.enabled && !checking[a.id] && statuses[a.id] !== "connected",
  ).length;
  const notifications = [
    update,
    tool,
    active && meta[active.id]?.windows.some((w) => w.remaining === 0)
      ? uiText("quota_epuise") + active.displayName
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
      : uiText("quota_non_disponible");
  const { level, reduce } = display(),
    { off, lines, size, orb } = options(),
    system = useReducedMotion();
  useEffect(() => {
    document.documentElement.style.fontSize = size + "px";
    return () => {
      document.documentElement.style.removeProperty("font-size");
    };
  }, [size]);
  const profile = effectProfile(level, mac, navigator.hardwareConcurrency);
  const still = !!(off || system || reduce || profile === glossary.minimale);
  const lightCompositing = mac && profile !== glossary.elevee;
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
  const [disclaimer, dismiss] = useState(
    () => isTauri() && localStorage.getItem("roomify.terms") !== "read",
  );
  const [copyState, feedback] = useState("");
  const technical = useMode((s) => s.technical);
  const incident = useMode((s) => s.incident);
  const version = "v" + __VERSION__ + " · " + channel(__VERSION__);
  const q = settings ? query.trim().toLowerCase() : "";
  const status = active ? state(active) : uiText("aucun_compte_selectionne");
  const names = [
    uiText("themes_et_densite"),
    uiText("apparence"),
    uiText("sons"),
    uiText("animations_et_performances"),
    labelText("continuity"),
    uiText("outils_codex"),
    uiText("projets_et_pieces_jointes"),
    ...(isTauri() ? [uiText("archiveTitle")] : []),
    uiText("securite_et_autorisations"),
    uiText("mises_a_jour"),
    uiText("about"),
  ].filter((v) => v.toLowerCase().includes(q));
  function jump(title: string) {
    choose(title);
    document
      .getElementById(
        title === uiText("mises_a_jour") ? "update-host" : "pref-" + title,
      )
      ?.scrollIntoView?.({ block: "start" });
  }
  const avatar = (
    <Button
      className="avatar"
      aria-label={uiText("compte_actif")}
      title={active?.displayName ?? uiText("comptes")}
      onClick={() => toggle(true)}
    >
      {active ? <ProviderLogo id={active.providerId} /> : <CircleUserRound />}
    </Button>
  );
  return (
    <MotionConfig
      reducedMotion={
        off || system || reduce || profile === glossary.minimale
          ? "always"
          : "user"
      }
    >
      <div
        className="app"
        data-orb={orb}
        data-theme={
          theme === "Personnalisé"
            ? parseInt(customBase.slice(1, 3), 16) * 0.299 +
                parseInt(customBase.slice(3, 5), 16) * 0.587 +
                parseInt(customBase.slice(5, 7), 16) * 0.114 >
              150
              ? "Ciel"
              : "Nuit"
            : theme
        }
        style={
          {
            "--accent":
              theme === "Personnalisé" ? customAccent : tone(accent, theme),
            ...(theme === "Personnalisé"
              ? {
                  "--base": customBase,
                  "--raised": customBase,
                  "--rail": customBase,
                  "--sky": customBase,
                }
              : {}),
          } as React.CSSProperties
        }
        data-mini={mini}
        data-level={profile}
        data-light-compositing={lightCompositing}
        data-compact={dense}
        data-lines={lines}
        data-still={
          !!(off || system || reduce || profile === glossary.minimale)
        }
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
          <Sky staticSky={still || lightCompositing} />
        </div>
        <header className="title">
          <div className="row brand">
            <Button
              className="mark"
              aria-label={uiText("rail_lateral")}
              title={uiText("reduire_ou_etendre_le_rail")}
              onClick={() => fold(!mini)}
            >
              <img
                className="roomifyMark"
                src={roomifyLogo}
                alt=""
                aria-hidden="true"
              />
            </Button>
            <strong>{uiText("roomify")}</strong>
            <span className="drag grow" data-tauri-drag-region="">
              {projects.path && <Clip text={"/ " + projects.path} />}
            </span>
          </div>
          <Tabs
            label={uiText("navigation")}
            items={[
              { name: uiText("conversation"), icon: <MessageSquare /> },
              { name: uiText("comptes"), count, icon: <Users /> },
              { name: "Roomify", icon: <Network /> },
              { name: uiText("parametres"), icon: <Settings /> },
            ]}
            index={
              page === "chat"
                ? 0
                : page === "accounts"
                  ? 1
                  : page === "room"
                    ? 2
                    : 3
            }
            onChange={(i) => {
              filter("");
              go((["chat", "accounts", "room", "settings"] as const)[i]);
            }}
          />
          <div className="row actionsTop">
            <Button
              title={uiText("commandes_ctrl_k")}
              aria-label={uiText("rechercher")}
              onClick={projects.palette}
            >
              <Search />
              <span>{uiText("rechercher")}</span>
              <kbd>{uiText("ctrl_k")}</kbd>
            </Button>
            <Bell
              key={notifications.length}
              aria-label={uiText("notifications")}
              title={uiText("notifications")}
              onClick={() => notify(true)}
            >
              {!!notifications.length && <b>{notifications.length}</b>}
            </Bell>
            <Quota id={active?.id} />
            {avatar}
            {isTauri() &&
              (
                [
                  [uiText("reduire"), Minus, "minimize"],
                  [uiText("agrandir_ou_restaurer"), Square, "toggleMaximize"],
                  [uiText("fermer_la_fenetre"), X, "close"],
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
          <Modal title={uiText("notifications")} onClose={() => notify(false)}>
            <CardMenu>
              {!notifications.length ? (
                <p>{uiText("aucune_notification")}</p>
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
                        requestAnimationFrame(() =>
                          jump(uiText("outils_codex")),
                        );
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
            title={uiText("afficher_ou_masquer_les_projets")}
            aria-label={uiText("afficher_ou_masquer_les_projets")}
            className="railToggle"
            onClick={() => fold(!mini)}
          >
            <PanelLeft />
          </Button>
          <MotionConfig
            reducedMotion={
              off || system || reduce || profile === glossary.minimale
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
              aria-label={uiText("selectionner_un_compte")}
              onClick={() => toggle(true)}
            >
              {active ? (
                <ProviderLogo id={active.providerId} />
              ) : (
                <CircleUserRound />
              )}
              <span className="grow">
                <Clip text={active?.displayName ?? uiText("compte")} />
                <small>{status}</small>
              </span>
              <ChevronsUpDown />
            </Button>
            <Quota id={active?.id} />
          </div>
        </aside>
        <main>
          <RoomStop />
          <div className="stack toastStack" id="notices" />
          {error && <Toast>{uiText("commande_de_fenetre_indisponible")}</Toast>}
          {!useLoaded && (
            <div className="startup">
              <AI />
            </div>
          )}
          <div className="workspace" hidden={page !== "chat"}>
            {projects.body}
          </div>
          {page === "room" && <Room />}
          {page === "accounts" && (
            <Suspense fallback={<p role="status">{uiText("chargement")}</p>}>
              <AccountsPage />
            </Suspense>
          )}
          {(about || settings) && (
            <div className="settingsLayout" data-about={about}>
              {settings && (
                <nav className="prefNav stack">
                  <input
                    type="search"
                    placeholder={uiText("rechercher_une_section")}
                    aria-label={uiText("rechercher_une_section")}
                    value={query}
                    onChange={(e) => filter(e.target.value)}
                  />
                  <Vertical
                    options={names}
                    label={uiText("sections")}
                    value={section}
                    choose={jump}
                  />
                </nav>
              )}
              <div className="page stack preferences">
                {settings && (
                  <>
                    <Tabs
                      label={uiText("reglages")}
                      items={[
                        { name: uiText("interface") },
                        { name: uiText("outils") },
                        { name: uiText("securite") },
                      ]}
                      index={
                        section.includes(uiText("outils"))
                          ? 1
                          : section.includes(uiText("securite"))
                            ? 2
                            : 0
                      }
                      onChange={(i) =>
                        jump(
                          [
                            uiText("themes_et_densite"),
                            uiText("outils_codex"),
                            uiText("securite_et_autorisations"),
                          ][i],
                        )
                      }
                    />
                    <Preferences query={q} go={() => go("accounts")} />
                  </>
                )}
                <section
                  id="update-host"
                  hidden={!uiText("mises_a_jour").toLowerCase().includes(q)}
                >
                  <h2>{uiText("mises_a_jour")}</h2>
                  <p>{uiText("verification_au_demarrage_puis_toutes_les")}</p>
                </section>
                {uiText("about").toLowerCase().includes(q) && (
                  <section id={"pref-" + uiText("about")} className="stack">
                    <div className="row">
                      <AI calm />
                      <div>
                        <h2>{uiText("a_propos_de_roomify")}</h2>
                        <p>
                          {version}
                          {uiText("alln13k_licence_mit")}
                        </p>
                      </div>
                    </div>
                    <Star />
                    <AboutDocument kind="changes" />
                    <AboutDocument kind="licenses" />
                    <details>
                      <summary>{labelText("advanced_settings")}</summary>
                      <Button
                        disabled={!technical}
                        onClick={() =>
                          void navigator.clipboard
                            .writeText(technical)
                            .then(() =>
                              feedback(labelText("information_copied")),
                            )
                            .catch(() =>
                              feedback(labelText("copy_unavailable")),
                            )
                        }
                      >
                        {labelText("copy_technical_information")}
                      </Button>
                    </details>
                    <div className="wrap">
                      <Button
                        onClick={() => {
                          const name = providers.find(
                            (p) => p.id === active?.providerId,
                          )?.name;
                          void navigator.clipboard
                            .writeText(
                              [
                                "Roomify " + version,
                                labelText("provider") +
                                  " " +
                                  (active?.providerId.startsWith("custom.")
                                    ? labelText("custom_profile")
                                    : (name ?? labelText("none_selected"))),
                                labelText("status") +
                                  " " +
                                  (incident ||
                                    (error
                                      ? labelText("interface_error")
                                      : labelText(
                                          "no_conversation_errors_reported",
                                        ))),
                              ].join("\n"),
                            )
                            .then(() =>
                              feedback(labelText("diagnostics_copied")),
                            )
                            .catch(() =>
                              feedback(labelText("copy_unavailable")),
                            );
                        }}
                      >
                        {labelText("copy_diagnostics")}
                      </Button>
                      <Button
                        onClick={() =>
                          void invoke("open_issues").catch(() =>
                            feedback(
                              "https://github.com/Alln13k/Roomify/issues",
                            ),
                          )
                        }
                      >
                        {labelText("report_on_github")}
                      </Button>
                      <small aria-live="polite">{copyState}</small>
                    </div>
                    <p>{uiText("inter_et_jetbrains_mono_sil_ofl")}</p>
                    <details>
                      <summary>
                        {uiText("composants_uiverse_licence_mit")}
                      </summary>
                      {credits.map(([name, author, url]) => (
                        <p key={name} title={url}>
                          {name} · {author}
                          {uiText("mit")}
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
            settings={
              (settings || about) &&
              uiText("mises_a_jour").toLowerCase().includes(q)
            }
          />
        </main>

        {disclaimer && (
          <Modal
            title={labelText("using_accounts")}
            onClose={() => dismiss(false)}
          >
            <p>
              {labelText("roomify_controls_official_tools_without_handling")}
            </p>
            <Button
              onClick={() => {
                localStorage.setItem("roomify.terms", "read");
                dismiss(false);
              }}
            >
              {labelText("understood")}
            </Button>
          </Modal>
        )}
        {!unixDesktop && <ToolMonitor />}
        <footer className="row">
          <ShieldCheck />
          <Clip
            text={(active?.displayName ?? uiText("comptes")) + " · " + status}
          />
          <Clip text={projects.model} />
          <span>{write ? uiText("build") : uiText("plan")}</span>
          <div className="grow">
            <span className="quotaFooter" title={quota(active)}>
              {active?.enabled &&
              statuses[active.id] === "connected" &&
              meta[active.id]?.windows.length
                ? footerQuota(meta[active.id])
                : quota(active)}
            </span>
          </div>
          <Button
            aria-label={uiText("couper_ou_retablir_le_son")}
            aria-pressed={!audio.enabled}
            onClick={() => mix.setState({ enabled: !audio.enabled })}
          >
            {audio.enabled ? <Volume2 /> : <VolumeX />}
          </Button>
          <Button onClick={() => go("about")}>{version}</Button>
        </footer>
        {menu && (
          <Modal
            title={uiText("comptes")}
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
                        <ProviderLogo id={a.providerId} />
                        <Clip text={a.displayName} />
                        <small>
                          {state(a)} ·{" "}
                          {a.lastCheckedAt
                            ? localDate(a.lastCheckedAt)
                            : uiText("jamais_verifie")}{" "}
                          · {quota(a)} ·{" "}
                          {projects.canPick &&
                          a.enabled &&
                          statuses[a.id] === "connected"
                            ? uiText("proposer_par_defaut_pour_ce_projet")
                            : uiText("details")}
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
                {uiText("gerer_les_comptes")}
              </Button>
            </CardMenu>
          </Modal>
        )}
      </div>
    </MotionConfig>
  );
}
