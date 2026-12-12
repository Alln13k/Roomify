import { useAccounts } from "./features/accounts/store";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MotionConfig, useReducedMotion } from "motion/react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  Settings,
  MessageSquare,
  Folder,
  Users,
  ArrowUp,
  Minus,
  Square,
  X,
  Layers,
  Wind,
} from "lucide-react";
import logo from "../../assets/branding/roomify.svg";

import { Button, Badge, Menu, Panel, Toast } from "./ui";
import { Updates } from "./Update";
import { AccountsPage } from "./features/accounts/AccountsPage";
import { useTranslation } from "react-i18next";
declare const __VERSION__: string;

const levels = ["Minimale", "Équilibrée", "Élevée"];
const usePreferences = create(
  persist(
    () => ({
      level: navigator.hardwareConcurrency <= 2 ? levels[0] : levels[1],
      reduce: false,
    }),
    { name: "roomify.display.v1" },
  ),
);

function TitleBar() {
  const [error, setError] = useState(false);
  const actions = [
    ["Réduire", Minus, "minimize"],
    ["Agrandir ou restaurer", Square, "toggleMaximize"],
    ["Fermer", X, "close"],
  ] as const;
  return (
    <header className="title">
      <div data-tauri-drag-region="">
        <img src={logo} alt="" />
        Roomify
      </div>
      {isTauri() &&
        actions.map(([label, Icon, command]) => (
          <Button
            key={label}
            aria-label={label}
            onClick={() => {
              const windowHandle = getCurrentWindow();
              return windowHandle[command]().catch(() => setError(true));
            }}
            title={label}
          >
            <Icon size={15} />
          </Button>
        ))}
      {error && <Toast>Commande de fenêtre indisponible.</Toast>}
    </header>
  );
}

function Appearance() {
  const { level, reduce } = usePreferences();
  return (
    <Panel>
      <div className="row">
        <Layers />
        <div>
          <h3>Effets visuels</h3>
          <small>Intensité du verre et des reflets</small>
        </div>
        <Menu
          label="Effets visuels"
          options={levels}
          selected={level}
          onSelect={(level) => usePreferences.setState({ level })}
        />
      </div>
      <div className="row">
        <Wind />
        <div>
          <h3>Réduire les animations</h3>
          <small>Le réglage de Windows reste prioritaire.</small>
        </div>
        <Button
          className="switch"
          role="switch"
          aria-label="Réduire les animations"
          aria-checked={reduce}
          onClick={() => usePreferences.setState({ reduce: !reduce })}
        />
      </div>
    </Panel>
  );
}

export function App() {
  const [page, setPage] = useState<"chat" | "settings" | "accounts">("chat");
  const { accounts, statuses, refresh } = useAccounts();
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const settings = page === "settings";
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const { level, reduce } = usePreferences();
  const system = useReducedMotion();
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const change = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const still = system || reduce || hidden || level === levels[0];
  return (
    <MotionConfig reducedMotion={still ? "always" : "never"}>
      <div className="app" data-level={level} data-still={!!still}>
        <TitleBar />
        <div className="layout">
          <aside className="glass">
            <div>
              <h3>
                <Folder /> Projets
              </h3>
              <small>Aucun projet</small>
              <Button
                className="side-accounts"
                onClick={() => setPage("accounts")}
              >
                <Users /> {t("accounts.title")}
              </Button>
              <div className="account-list">
                {!accounts.length && <small>{t("accounts.noAccount")}</small>}
                {accounts.map((a) => (
                  <Button
                    key={a.id}
                    title={a.displayName}
                    onClick={() => setPage("accounts")}
                  >
                    <Users />
                    <span>
                      {a.displayName}
                      <small>
                        {t(
                          "accounts." +
                            (!a.enabled
                              ? "disabled"
                              : (statuses[a.id] ?? a.lifecycle)),
                        )}
                      </small>
                    </span>
                  </Button>
                ))}
              </div>
              <Button
                onClick={() => {
                  useAccounts.setState({ catalog: true });
                  setPage("accounts");
                }}
              >
                + {t("accounts.add")}
              </Button>
            </div>
            <div className="side-bottom">
              <Button
                aria-current={page === "chat" ? "page" : undefined}
                onClick={() => setPage("chat")}
              >
                <MessageSquare /> Conversation
              </Button>
              <Button
                aria-current={settings ? "page" : undefined}
                onClick={() => setPage("settings")}
              >
                <Settings /> Paramètres
              </Button>
            </div>
          </aside>
          <main
            className={
              page === "accounts"
                ? "accounts-main"
                : settings
                  ? "preferences"
                  : "workspace"
            }
          >
            <header className="heading">
              {page !== "accounts" && (
                <h1>{settings ? "Paramètres" : "Conversation"}</h1>
              )}
              <Badge>v{__VERSION__}</Badge>
            </header>
            {page === "accounts" ? (
              <AccountsPage />
            ) : settings ? (
              <>
                <h2 className="section">Apparence</h2>
                <Appearance />
                <h2 className="section">Mises à jour</h2>
                <p>
                  Roomify recherche les nouvelles versions au lancement et
                  toutes les six heures.
                </p>
              </>
            ) : (
              <>
                <div className="empty">
                  <MessageSquare />
                  <h2>Nouvelle conversation</h2>
                  <p>
                    L’envoi sera disponible avec les comptes et les projets.
                  </p>
                </div>
                <Panel className="composer">
                  <textarea
                    aria-label="Message"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Écrire un brouillon…"
                  />
                  <Button disabled aria-label="Envoyer">
                    <ArrowUp />
                  </Button>
                </Panel>
              </>
            )}
            <Updates settings={settings} />
            {settings && (
              <>
                <h2 className="section">À propos de Roomify</h2>
                <p>Version {__VERSION__} · Alln13k · Licence MIT</p>
                <p>
                  Cette version ajoute le catalogue de fournisseurs et la
                  gestion des comptes isolés.
                </p>
              </>
            )}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
