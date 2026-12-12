import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Users, Terminal, X } from "lucide-react";
import { Button, Panel } from "../../ui";
import { accountService } from "./service";
import { useAccounts } from "./store";

export function AccountsPage() {
  const { t } = useTranslation();
  const { accounts, providers, loading, error, refresh } = useAccounts();
  const [catalog, setCatalog] = useState(false);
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
      {accounts.map((account) => (
        <Panel className="account-row" key={account.id}>
          <div>
            <strong>{account.displayName}</strong>
            <p>
              {providers.find((provider) => provider.id === account.providerId)
                ?.name ?? account.providerId}
            </p>
          </div>
          <span>{t("accounts.unavailable")}</span>
        </Panel>
      ))}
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
