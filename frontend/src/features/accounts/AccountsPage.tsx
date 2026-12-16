import { unixDesktop } from "../../platform";
import { invoke } from "@tauri-apps/api/core";
import { Choice } from "../../Choice";
import { locale, labelText } from "../../i18n";
import { uiText } from "./../../i18n";
import { toolApproved } from "../../Tools";
import { displayPath } from "../../display";
import { Glow } from "../../components/uiverse/Glow";
import { Manager } from "./Manager";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Users } from "lucide-react";
import { ProviderLogo } from "../../ProviderLogo";
import { Button, Modal } from "../../ui";
import { accountService, type ProviderDescriptor } from "./service";
import { useAccounts } from "./store";

function Details({ text }: { text: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <details className="tool-report">
      <summary>{t("accounts.technical")}</summary>
      <p>{text}</p>
      <Button
        onClick={() =>
          void navigator.clipboard
            .writeText(text)
            .then(() => setCopied(true))
            .catch(() => setCopied(false))
        }
      >
        {t(copied ? "accounts.copied" : "accounts.copy")}
      </Button>
    </details>
  );
}
export function AccountsPage() {
  const { t } = useTranslation();
  const { accounts, providers, loading, error, refresh } = useAccounts();
  const { catalog, chosen, openAssistant, closeAssistant } = useAccounts();
  const [query, search] = useState("");
  const [filter, setFilter] = useState("all");
  const en = locale === "en-US";
  const results = providers.filter(
    (p) =>
      p.name
        .toLocaleLowerCase(locale)
        .includes(query.trim().toLocaleLowerCase(locale)) &&
      (filter === "all" ||
        (filter === "ready" && p.available) ||
        (filter === "key" && p.capabilities.apiKey) ||
        (filter === "tools" &&
          (p.capabilities.toolDetection || p.capabilities.cliInstaller)) ||
        (filter === "profiles" && accounts.some((a) => a.providerId === p.id))),
  );
  const [group, setGroup] = useState("");
  const [visit, setVisit] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  async function importText() {
    setImporting(true);
    setImportError("");
    try {
      if (await accountService.importText()) await refresh();
    } catch (err) {
      setImportError(typeof err === "string" ? err : labelText("import_error"));
    } finally {
      setImporting(false);
    }
  }
  const [report, setReport] = useState("");
  const [detectProvider, setDetectProvider] =
    useState<ProviderDescriptor | null>(null);
  const [candidates, setCandidates] = useState<{ id: string; path: string }[]>(
    [],
  );
  const [candidate, setCandidate] = useState("");
  const [detecting, setDetecting] = useState(false);
  const [toolError, setToolError] = useState(false);
  const [consent, agree] = useState(false);
  const [installing, setInstalling] = useState(false);
  const canInstall = (p: ProviderDescriptor) =>
    !unixDesktop && p.capabilities.cliInstaller && !p.capabilities.cliPresent;
  async function install(p: ProviderDescriptor) {
    setReport("");
    setInstalling(true);
    setDetectProvider(p);
    setCandidates([]);
    setCandidate("");
    agree(false);
    setDetecting(true);
    setToolError(false);
    try {
      const version = await invoke<string>("install_terminal", {
        providerId: p.id,
      });
      await refresh();
      if (!p.capabilities.toolDetection) {
        setReport(version);
        return;
      }
      const found = await accountService.discover(p.id);
      setCandidates(found);
      setReport(
        found.length
          ? version
          : "Outil installé mais non détecté. Consultez la documentation officielle.",
      );
    } catch (e) {
      setReport(typeof e === "string" ? e : t("accounts.toolError"));
      setToolError(true);
    } finally {
      setDetecting(false);
      setInstalling(false);
    }
  }
  const terminal =
    detectProvider?.id === "cursor.agent" ||
    detectProvider?.id === "anthropic.claude-code" ||
    detectProvider?.id === "google.antigravity";
  async function detect(provider: ProviderDescriptor) {
    agree(false);
    setDetectProvider(provider);
    setCandidates([]);
    setCandidate("");
    setToolError(false);
    setReport("");
    setDetecting(true);
    try {
      setCandidates(await accountService.discover(provider.id));
    } catch (err) {
      setToolError(true);
      setReport(typeof err === "string" ? err : t("accounts.toolError"));
    } finally {
      setDetecting(false);
    }
  }
  async function approve() {
    if (!detectProvider || !candidate) return;
    setToolError(false);
    setReport("");
    setDetecting(true);
    try {
      if (terminal) {
        if (!consent) return;
        await accountService.approve(detectProvider.id, candidate, true);
      } else await accountService.approve(detectProvider.id, candidate);
      setDetectProvider(null);
      await refresh();
      if (!unixDesktop && !terminal) await toolApproved(detectProvider.id);
    } catch (err) {
      setToolError(true);
      setReport(typeof err === "string" ? err : t("accounts.toolError"));
    } finally {
      setDetecting(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <div className="page stack accounts">
      <header className="row accountHeading">
        <span className="avatar" aria-hidden>
          <Users />
        </span>
        <div className="grow">
          <h1>{t("accounts.title")}</h1>
          <p>{t("accounts.description")}</p>
        </div>
        <Glow onClick={() => openAssistant()}>
          <Plus />
          {t("accounts.add")}
        </Glow>
      </header>
      {!accountService.available() && (
        <p role="status">{t("accounts.unavailableBrowser")}</p>
      )}
      {loading && (
        <div className="skeleton" role="status">
          {t("accounts.loading")}
        </div>
      )}
      {error && (
        <div role="alert">
          {t("accounts.error")}
          <Button onClick={() => void refresh()}>{t("accounts.retry")}</Button>
        </div>
      )}
      {!loading && !error && !accounts.length && (
        <div className="empty">
          <span className="welcomeMark">
            <Users />
          </span>
          <h2>{t("accounts.empty")}</h2>
          <p>{t("accounts.emptyDescription")}</p>
          <Button onClick={() => openAssistant()}>
            <Users />
            {t("accounts.add")}
          </Button>
        </div>
      )}
      <Manager
        key={visit}
        chosen={chosen}
        clear={closeAssistant}
        filter={group}
        setFilter={setGroup}
      />
      {detectProvider && (
        <Modal
          title={detectProvider.name}
          locked={detecting}
          onClose={() => setDetectProvider(null)}
        >
          {detecting ? (
            <div className="skeleton">
              {installing
                ? en
                  ? "Installing and checking the version…"
                  : "Installation et vérification de la version…"
                : t("accounts.detecting")}
            </div>
          ) : (
            <>
              {report && (
                <p
                  role={toolError ? "alert" : "status"}
                  style={{ overflowWrap: "anywhere" }}
                >
                  {report}
                </p>
              )}
              {detectProvider.capabilities.toolDetection &&
                (candidates.length ? (
                  <>
                    <p role="note">{t("accounts.confirmWarning")}</p>
                    <fieldset className="stack">
                      <legend>{uiText("selectBinary")}</legend>
                      {candidates.map((c) => (
                        <label className="binaryChoice" key={c.id}>
                          <input
                            type="radio"
                            name="tool"
                            checked={candidate === c.id}
                            onChange={() => setCandidate(c.id)}
                          />
                          <span>{displayPath(c.path)}</span>
                        </label>
                      ))}
                    </fieldset>
                    {terminal && (
                      <>
                        <p>
                          {detectProvider.id === "cursor.agent"
                            ? "Cursor Agent utilise le moteur Node fourni par Cursor. Vérifie le chemin Roomify/tools/cursor/node.exe. La connexion se fait dans le terminal officiel. Un seul profil, en mode Plan, avec les documents confirmés uniquement."
                            : detectProvider.id === "google.antigravity"
                              ? "Un compte Google partagé avec Antigravity sur Windows. La déconnexion et la suppression affectent aussi la CLI. Le mode Plan utilise son bac à sable. Vérifie que ton offre permet cet usage dans une application tierce."
                              : "Chaque compte Claude utilise un dossier distinct. Connecte-toi personnellement dans la CLI officielle. L’intégration dans un produit est soumise aux conditions commerciales d’Anthropic. Aucun partage d’abonnement ni contournement des limites."}
                        </p>
                        <Button
                          onClick={() =>
                            void invoke("terminal_terms", {
                              providerId: detectProvider.id,
                            }).catch(() => setReport("Ouverture impossible."))
                          }
                        >
                          Consulter les conditions du fournisseur
                        </Button>
                        <label>
                          <input
                            type="checkbox"
                            checked={consent}
                            onChange={(e) => agree(e.target.checked)}
                          />{" "}
                          Roomify pilote l'outil officiel installé sur ton PC et
                          ne manipule jamais tes jetons ; tu restes responsable
                          du respect des conditions de ton fournisseur.
                          J’accepte pour ce fournisseur.
                        </label>
                      </>
                    )}
                    <Button
                      className="primary"
                      disabled={!candidate || (terminal && !consent)}
                      onClick={() => void approve()}
                    >
                      {t("accounts.confirmTool")}
                    </Button>
                  </>
                ) : (
                  <p>{t("accounts.noTool")}</p>
                ))}
              {canInstall(detectProvider) &&
                !candidates.length &&
                (!report || toolError) && (
                  <Button
                    disabled={detecting}
                    onClick={() => void install(detectProvider)}
                  >
                    {en ? "Install" : "Installer"}
                  </Button>
                )}
              {detectProvider.installationUrl && (
                <>
                  <small>{detectProvider.installationUrl}</small>
                  <div className="wrap">
                    <Button
                      onClick={() =>
                        void accountService
                          .help(detectProvider.id)
                          .catch(() => setToolError(true))
                      }
                    >
                      {t("accounts.docs")}
                    </Button>
                    {detectProvider.installCommand && (
                      <Button
                        onClick={() =>
                          void navigator.clipboard
                            .writeText(detectProvider.installCommand!)
                            .catch(() => setToolError(true))
                        }
                      >
                        {t("accounts.copyInstall")}
                      </Button>
                    )}
                  </div>
                </>
              )}
              {toolError && !report && (
                <p role="alert">{t("accounts.toolError")}</p>
              )}
              <Details
                text={displayPath(
                  report ||
                    candidates.find((c) => c.id === candidate)?.path ||
                    t("accounts.unapproved"),
                )}
              />
              {detectProvider.capabilities.toolDetection && (
                <Button onClick={() => void detect(detectProvider)}>
                  {t("accounts.retry")}
                </Button>
              )}
            </>
          )}
        </Modal>
      )}
      {catalog && !detectProvider && (
        <Modal
          className="catalog"
          title={t("accounts.providers")}
          onClose={closeAssistant}
        >
          <progress max={3} value={1} aria-label={uiText("access")} />
          <small>{uiText("1_selectionnez_un_fournisseur")}</small>
          {loading && <p className="skeleton">{t("accounts.loading")}</p>}
          {error && (
            <Button onClick={() => void refresh()}>
              {t("accounts.retry")}
            </Button>
          )}
          {!providers.length && !loading && !error && (
            <p>{t("accounts.featuresUnavailable")}</p>
          )}
          {!unixDesktop && accountService.available() && (
            <Button disabled={importing} onClick={() => void importText()}>
              {labelText("import_text")}
            </Button>
          )}
          {importError && <p role="alert">{importError}</p>}
          {providers.length > 0 && (
            <div className="wrap">
              <input
                type="search"
                className="grow"
                value={query}
                onChange={(e) => search(e.target.value)}
                aria-label={
                  en ? "Find a provider" : "Rechercher un fournisseur"
                }
                placeholder={
                  en ? "Find a provider" : "Rechercher un fournisseur"
                }
              />
              <Choice
                label={en ? "Filter providers" : "Filtrer les fournisseurs"}
                value={filter}
                onChange={setFilter}
                items={[
                  { value: "all", label: en ? "All" : "Tous" },
                  { value: "ready", label: en ? "Available" : "Disponibles" },
                  { value: "key", label: en ? "API key" : "Clé API" },
                  {
                    value: "tools",
                    label: en ? "Command line tools" : "Outils CLI",
                  },
                  {
                    value: "profiles",
                    label: en ? "My accounts" : "Mes comptes",
                  },
                ]}
              />
              {!results.length && (
                <p role="status">
                  {en
                    ? "No matching providers"
                    : "Aucun fournisseur correspondant"}
                </p>
              )}
            </div>
          )}
          <div className="grid">
            {results.map((p) => {
              const count = accounts.filter(
                (a) => a.providerId === p.id,
              ).length;
              const native =
                p.capabilities.toolDetection && p.capabilities.cliInstaller;

              return (
                <section className="tile stack rmx-glasscard" key={p.id}>
                  <h3 className="row">
                    <ProviderLogo id={p.id} size={24} />
                    <span>{p.name}</span>
                  </h3>
                  <small className="providerState" data-ready={p.available}>
                    {native
                      ? p.available
                        ? count
                          ? "Installé"
                          : "À connecter"
                        : p.availability === "installed"
                          ? "Installé · à vérifier"
                          : "Outil non détecté"
                      : p.capabilities.toolDetection && !p.available
                        ? uiText("installation_ou_verification_requise")
                        : t("accounts." + p.availability, {
                            defaultValue: t("accounts.unavailable"),
                          })}
                  </small>
                  {p.capabilities.cliInstaller &&
                    !p.capabilities.toolDetection && (
                      <small>
                        {p.capabilities.cliPresent
                          ? en
                            ? "Standalone CLI detected"
                            : "CLI indépendante détectée"
                          : en
                            ? "Optional standalone CLI · installation does not connect an account"
                            : "CLI indépendante en option · l’installation ne connecte aucun compte"}
                      </small>
                    )}
                  {p.capabilities.managedCli && (
                    <Details text={p.capabilities.managedCli} />
                  )}
                  {p.capabilities.singleAccount &&
                    p.capabilities.toolDetection && (
                      <small>
                        {en
                          ? "One account. Isolation between logins has not been verified on Windows. Each turn is independent."
                          : "Un seul compte. L’isolation des connexions sous Windows reste à vérifier. Chaque tour est indépendant."}
                      </small>
                    )}
                  {(p.available || p.capabilities.toolDetection) && (
                    <details className="providerSpecs">
                      <summary>{labelText("provider_specs")}</summary>{" "}
                      <small>
                        {[
                          p.capabilities.accountLogin && uiText("compte"),
                          p.capabilities.apiKey && labelText("api_key"),
                          p.capabilities.projectAgent &&
                            (en
                              ? "Project agent via Codex CLI"
                              : "Agent de projet via Codex CLI"),
                        ]
                          .filter(Boolean)
                          .join(" · ") || labelText("unavailable")}{" "}
                        ·{" "}
                        {p.capabilities.quota
                          ? labelText("quota_depends_on_account")
                          : labelText("quota_unavailable")}
                      </small>
                    </details>
                  )}
                  {p.capabilities.toolDetection ? (
                    <Details text={displayPath(p.description)} />
                  ) : (
                    <p>{p.description}</p>
                  )}
                  <div className="wrap">
                    <Button
                      disabled={!count}
                      onClick={() => {
                        setGroup(p.id);
                        setVisit((v) => v + 1);
                        closeAssistant();
                      }}
                    >
                      {t("accounts.count", { count })}
                    </Button>
                    {p.available &&
                      !(p.capabilities.singleAccount && count > 0) &&
                      (p.capabilities.accountLogin ||
                        p.capabilities.apiKey) && (
                        <Button
                          className="primary"
                          onClick={() => openAssistant(p)}
                        >
                          {t("accounts.choose")}
                        </Button>
                      )}
                    {p.capabilities.toolDetection && (
                      <Button onClick={() => void detect(p)}>
                        {t("accounts.detect")}
                      </Button>
                    )}
                    {canInstall(p) && (
                      <Button
                        disabled={detecting}
                        onClick={() => void install(p)}
                      >
                        {p.capabilities.toolDetection
                          ? en
                            ? "Install"
                            : "Installer"
                          : en
                            ? "Install CLI"
                            : "Installer la CLI"}
                      </Button>
                    )}
                    {p.installationUrl &&
                      (!p.capabilities.toolDetection || unixDesktop) && (
                        <Button
                          onClick={() =>
                            void accountService
                              .help(p.id)
                              .catch(() =>
                                setImportError(t("accounts.toolError")),
                              )
                          }
                        >
                          {en
                            ? "Official installation guide"
                            : "Installation officielle"}
                        </Button>
                      )}
                  </div>
                </section>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
