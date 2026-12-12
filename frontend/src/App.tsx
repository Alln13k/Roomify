import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  House,
  SlidersHorizontal,
  Info,
  Minus,
  Square,
  X,
  ArrowUpRight,
  Layers,
  Wind,
  ChevronRight,
  Monitor,
  Palette,
} from "lucide-react";
import logo from "../../assets/branding/roomify.svg";
import { Art } from "./Art";
import { Button, Badge, Menu, Panel, Toast } from "./ui";
import { UpdateButton } from "./Update";
declare const __VERSION__: string;

const pages = [
  ["Accueil", House],
  ["Apparence", Palette],
  ["À propos", Info],
] as const;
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
  const [page, setPage] = useState(0);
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
            <nav aria-label="Navigation principale">
              {pages.map(([label, Icon], index) => (
                <Button
                  key={label}
                  aria-current={page === index ? "page" : undefined}
                  onClick={() => setPage(index)}
                >
                  <Icon />
                  {label}
                </Button>
              ))}
            </nav>
            <div className="version">
              <Monitor /> Windows x64 <span>v{__VERSION__}</span>
            </div>
          </aside>
          <main>
            <motion.div
              key={page}
              initial={still ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26 }}
            >
              <header className="heading">
                <h1>{pages[page][0]}</h1>
                <Badge>v{__VERSION__}</Badge>
              </header>
              {page !== 2 && (
                <>
                  <Panel className="hero">
                    <Art />
                    <div className="copy">
                      <img src={logo} alt="" />
                      <h2>
                        {page === 0
                          ? "Bienvenue sur Roomify"
                          : "Votre interface"}
                      </h2>
                      <p>
                        {page === 0
                          ? "Votre espace de travail pour les assistants IA."
                          : "Ajustez les reflets et le mouvement à votre écran."}
                      </p>
                      {page === 0 && (
                        <Button className="primary" onClick={() => setPage(2)}>
                          Découvrir la version <ArrowUpRight />
                        </Button>
                      )}
                    </div>
                  </Panel>
                  <h2 className="section">
                    <SlidersHorizontal /> Préférences visuelles
                  </h2>
                  <Appearance />
                </>
              )}
              {page === 2 && (
                <Panel className="about">
                  <img src={logo} alt="" />
                  <h2>Roomify</h2>
                  <p>Version {__VERSION__} · Alln13k · Licence MIT</p>
                  <UpdateButton />
                  <h3>Journal des changements</h3>
                  <p>
                    Première version de l’interface Windows. Elle introduit la
                    barre de titre personnalisée, le verre animé et les
                    préférences visuelles.
                  </p>
                  <p>
                    Les comptes et les projets arriveront dans les prochaines
                    versions.
                  </p>
                </Panel>
              )}
              {page === 0 && (
                <Button className="more" onClick={() => setPage(2)}>
                  À propos et mises à jour <ChevronRight />
                </Button>
              )}
            </motion.div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
