import { Manager } from "./Manager";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Users, Terminal, X } from "lucide-react";
import { Button, Modal, Panel } from "../../ui";
import { accountService, type ProviderDescriptor } from "./service";
import { useAccounts } from "./store";

export function AccountsPage() {
  const { t } = useTranslation();
  const { accounts, providers, loading, error, refresh } = useAccounts();
  const catalog = useAccounts((s) => s.catalog);
  const setCatalog = (catalog: boolean) => useAccounts.setState({ catalog });
  const [chosen, setChosen] = useState<ProviderDescriptor | null>(null);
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
    setDetecting(true);
    try {
      setCandidates(await accountService.discover(provider.id));
    } catch {
      setToolError(true);
    } finally {
      setDetecting(false);
    }
  }
  async function approve() {
    if (!detectProvider || !candidate) return;
    setToolError(false);
    setDetecting(true);
    try {
      await accountService.approve(detectProvider.id, candidate);
      setDetectProvider(null);
      await refresh();
    } catch {
      setToolError(true);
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
        <Button
          className="primary account-add"
          onClick={() => setCatalog(true)}
        >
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
          <Button onClick={() => setCatalog(true)}>
            <Plus />
            {t("accounts.add")}
          </Button>
        </Panel>
      )}
      <Manager chosen={chosen} clear={() => setChosen(null)} />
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
          {toolError && <p role="alert">{t("accounts.toolError")}</p>}
          <Button disabled={detecting} onClick={() => setDetectProvider(null)}>
            {t("accounts.cancel")}
          </Button>
        </Modal>
      )}
      {catalog && (
        <Panel className="provider-catalog">
          <header>
            <h2>{t("accounts.providers")}</h2>
            <Button
              aria-label={t("accounts.close")}
              onClick={() => setCatalog(false)}
            >
              <X />
            </Button>
          </header>
          {providers.map((provider) => (
            <div className="provider-row" key={provider.id}>
              <Terminal />
              <div>
                <strong>{provider.name}</strong>
                <p>{provider.description}</p>
                <small>
                  {t("accounts.count", {
                    count: accounts.filter((a) => a.providerId === provider.id)
                      .length,
                  })}
                </small>
              </div>
              {provider.available &&
                (provider.capabilities.accountLogin ||
                  provider.capabilities.apiKey) && (
                  <Button onClick={() => setChosen(provider)}>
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
        </Panel>
      )}
    </div>
  );
}
