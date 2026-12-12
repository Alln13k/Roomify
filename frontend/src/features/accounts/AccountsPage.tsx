import { Manager } from "./Manager";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Users, Terminal } from "lucide-react";
import { Button, Modal, Panel } from "../../ui";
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
  const [group, setGroup] = useState("");
  const [visit, setVisit] = useState(0);
  const [report, setReport] = useState("");
  const [detectProvider, setDetectProvider] =
    useState<ProviderDescriptor | null>(null);
  const [candidates, setCandidates] = useState<{ id: string; path: string }[]>(
    [],
  );
  const [candidate, setCandidate] = useState("");
  const [detecting, setDetecting] = useState(false);
  const [toolError, setToolError] = useState(false);
  async function detect(provider: ProviderDescriptor) {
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
      await accountService.approve(detectProvider.id, candidate);
      setDetectProvider(null);
      await refresh();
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
    <div className="accounts-page">
      <div className="accounts-header">
        <div>
          <h1>{t("accounts.title")}</h1>
          <p>{t("accounts.description")}</p>
        </div>
        <Button className="primary account-add" onClick={() => openAssistant()}>
          <Plus />
          {t("accounts.add")}
        </Button>
      </div>
      {!accountService.available() && (
        <p role="status">{t("accounts.unavailableBrowser")}</p>
      )}
      {loading && <p role="status">{t("accounts.loading")}</p>}
      {error && (
        <div role="alert">
          <p>{t("accounts.error")}</p>
          <Button onClick={() => void refresh()}>{t("accounts.retry")}</Button>
        </div>
      )}
      {!loading && !error && accounts.length === 0 && (
        <Panel className="account-empty">
          <Users />
          <h2>{t("accounts.empty")}</h2>
          <p>{t("accounts.emptyDescription")}</p>
          <Button onClick={() => openAssistant()}>
            <Plus />
            {t("accounts.add")}
          </Button>
        </Panel>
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
          onClose={() => setDetectProvider(null)}
          locked={detecting}
        >
          {detecting ? (
            <p role="status">{t("accounts.detecting")}</p>
          ) : candidates.length ? (
            <>
              <p>{t("accounts.confirmWarning")}</p>
              <div className="tool-candidates">
                {candidates.map((item) => (
                  <label key={item.id}>
                    <input
                      type="radio"
                      name="tool"
                      value={item.id}
                      checked={candidate === item.id}
                      onChange={() => setCandidate(item.id)}
                    />
                    <span>{item.path}</span>
                  </label>
                ))}
              </div>
              <Button
                className="primary"
                disabled={!candidate}
                onClick={() => void approve()}
              >
                {t("accounts.confirmTool")}
              </Button>
            </>
          ) : (
            <p>{t("accounts.noTool")}</p>
          )}
          {detectProvider.installationUrl && (
            <div className="account-url">
              <p>{detectProvider.installationUrl}</p>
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
              <Button
                disabled={detecting}
                onClick={() => void detect(detectProvider)}
              >
                {t("accounts.retry")}
              </Button>
            </div>
          )}
          {!candidate && candidates.length > 0 && (
            <p>{t("accounts.unapproved")}</p>
          )}
          {toolError && <p role="alert">{report || t("accounts.toolError")}</p>}
          {!detecting && (
            <Details
              text={
                report ||
                candidates.find((c) => c.id === candidate)?.path ||
                t(candidates.length ? "accounts.unapproved" : "accounts.noTool")
              }
            />
          )}
          <Button disabled={detecting} onClick={() => setDetectProvider(null)}>
            {t("accounts.cancel")}
          </Button>
        </Modal>
      )}
      {catalog && !detectProvider && (
        <Modal title={t("accounts.providers")} onClose={closeAssistant}>
          <div className="provider-catalog">
            {loading && <p role="status">{t("accounts.loading")}</p>}
            {error && (
              <Button onClick={() => void refresh()}>
                {t("accounts.retry")}
              </Button>
            )}
            {providers.map((provider) => (
              <div className="provider-row" key={provider.id}>
                <Terminal />
                <div>
                  <strong>{provider.name}</strong>
                  <p>{provider.description}</p>
                  <Button
                    disabled={
                      !accounts.some((a) => a.providerId === provider.id)
                    }
                    onClick={() => {
                      setGroup(provider.id);
                      setVisit((v) => v + 1);
                      closeAssistant();
                      document
                        .querySelector(".accounts-main")
                        ?.scrollTo?.(0, 0);
                    }}
                  >
                    {t("accounts.count", {
                      count: accounts.filter(
                        (a) => a.providerId === provider.id,
                      ).length,
                    })}
                  </Button>
                  {provider.capabilities.toolDetection && (
                    <Details text={provider.description} />
                  )}
                </div>
                {provider.available &&
                  (provider.capabilities.accountLogin ||
                    provider.capabilities.apiKey) && (
                    <Button onClick={() => openAssistant(provider)}>
                      {t("accounts.choose")}
                    </Button>
                  )}
                {provider.capabilities.toolDetection && (
                  <Button
                    disabled={detecting}
                    onClick={() => void detect(provider)}
                  >
                    {t("accounts.detect")}
                  </Button>
                )}
                <span>
                  {t(`accounts.${provider.availability}`, {
                    defaultValue: t("accounts.unavailable"),
                  })}
                </span>
              </div>
            ))}
            {providers.length === 0 && !loading && !error && (
              <p>{t("accounts.featuresUnavailable")}</p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
