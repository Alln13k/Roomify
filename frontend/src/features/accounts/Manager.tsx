import { useMetadata, remaining } from "./metadata";
import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button, Modal, Panel } from "../../ui";
import {
  accountService as api,
  type ProviderDescriptor,
  type Account,
} from "./service";
import { useAccounts } from "./store";

type Dialog =
  | {
      action: "rename" | "remove" | "disconnect" | "login";
      account: Account;
      provider?: ProviderDescriptor;
    }
  | { action: "login"; provider: ProviderDescriptor; account?: undefined };
export function Manager({
  chosen,
  filter,
  setFilter,
  clear,
}: {
  filter: string;
  setFilter: (id: string) => void;
  chosen: ProviderDescriptor | null;
  clear: () => void;
}) {
  const { t } = useTranslation();
  const metadata = useMetadata();
  const { accounts, providers, refresh, statuses, checking } = useAccounts();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [query, setQuery] = useState("");

  const [state, setState] = useState("");
  function badge(a: Account) {
    return a.lifecycle === "cleanup_required"
      ? a.lifecycle
      : !a.enabled
        ? "disabled"
        : !providers.some((p) => p.id === a.providerId && p.available)
          ? "toolMissing"
          : (statuses[a.id] ?? a.lifecycle);
  }
  function match(a: Account) {
    return (
      (!filter || filter === a.providerId) &&
      (!state ||
        (state === "active"
          ? a.enabled && a.lifecycle === "active"
          : badge(a) === state)) &&
      a.displayName
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase())
    );
  }
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const [erase, setErase] = useState(false);
  const [visible, setVisible] = useState(false);
  const [method, setMethod] = useState("account");
  const [name, setName] = useState<string | null>(null);
  const existing = accounts.filter((a) => a.providerId === chosen?.id);
  let index = existing.length + 1;
  let suggested = chosen?.name ?? "";
  if (existing.length) {
    do {
      suggested = chosen!.name + " " + index++;
    } while (existing.some((a) => a.displayName === suggested));
  }
  const displayName = name ?? suggested;
  const key = useRef<HTMLInputElement>(null);
  const current: Dialog | null = chosen
    ? { action: "login", provider: chosen }
    : dialog;
  const account = current?.account;
  const action = current?.action;
  const auth =
    account?.authMethod ??
    (chosen?.capabilities.accountLogin ? method : "api_key");
  const label = (id: string) => t("accounts." + id);
  function close() {
    setDialog(null);
    clear();
    setVisible(false);
    setErase(false);
    setName(null);
    setFailure("");
    setMethod("account");
  }
  function status(id: string, value: string) {
    useAccounts.setState((s) => ({ statuses: { ...s.statuses, [id]: value } }));
  }
  async function run(id: string, operation: () => Promise<void>) {
    if (busy) return;
    setFailure("");
    setBusy(id);
    try {
      await operation();
      close();
    } catch (e) {
      const code = (e as { code?: string })?.code;
      setFailure(
        code &&
          [
            "cancelled",
            "keyring",
            "cleanup",
            "invalidName",
            "changedTool",
            "toolMissing",
          ].includes(code)
          ? code
          : "operationError",
      );
    } finally {
      await refresh();
      setBusy("");
    }
  }
  async function submit() {
    if (!current) return;
    if (action === "login") {
      const a =
        account ?? (await api.create(current.provider!.id, displayName, auth));
      clear();
      setDialog({ action: "login", account: a, provider: current.provider });
      setBusy(a.id);
      const login = api.authenticate(a.id, key.current?.value || null);
      if (key.current) key.current.value = "";
      setVisible(false);
      status(a.id, "unknown");
      status(a.id, await login);
    } else if (account) {
      if (action === "rename") await api.rename(account.id, displayName);
      if (action === "remove") await api.remove(account.id, erase);
      if (action === "disconnect") {
        await api.disconnect(account.id);
        status(account.id, "disconnected");
      }
    }
  }
  const alert = failure && <p role="alert">{label(failure)}</p>;
  return (
    <>
      {!current && alert}
      {accounts.length > 0 && (
        <div className="account-actions account-filters">
          <input
            type="search"
            aria-label={label("search")}
            placeholder={label("search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label={label("providers")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">{label("providers")}</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label={label("states")}
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            <option value="">{label("states")}</option>
            {[
              "active",
              "disabled",
              "connected",
              "credentialsStored",
              "authenticationRequired",
              "unknown",
              "disconnected",
              "pending",
              "cleanup_required",
              "toolMissing",
            ]
              .filter(Boolean)
              .map((v) => (
                <option key={v} value={v}>
                  {v === "active" ? "Activé" : label(v)}
                </option>
              ))}
          </select>
          {!accounts.some(match) && <p>{label("noMatch")}</p>}
        </div>
      )}
      {Array.from(new Set(accounts.map((a) => a.providerId))).map((id) => {
        const group = accounts.filter((a) => a.providerId === id);
        const source = providers.find((p) => p.id === id);
        if (!group.some(match)) return null;
        return (
          <section key={id} aria-label={source?.name ?? id}>
            <div className="account-group">
              <h2>{source?.name ?? id}</h2>
              <Button
                disabled={!!busy}
                onClick={() => useAccounts.getState().openAssistant(source)}
              >
                + {label("add")}
              </Button>
            </div>
            {group.map((a, i) => {
              if (!match(a)) return null;
              const provider = providers.find((p) => p.id === a.providerId);
              const usable =
                provider?.available && a.lifecycle !== "cleanup_required";
              const open = (action: Dialog["action"]) => {
                setFailure("");
                setName(a.displayName);
                setDialog({ action, account: a, provider });
              };
              function move(delta: number) {
                const ids = accounts.map((v) => v.id);
                const start = ids.indexOf(a.id),
                  end = ids.indexOf(group[i + delta].id);
                [ids[start], ids[end]] = [ids[end], ids[start]];
                return api.reorder(ids);
              }
              return (
                <Panel key={a.id} className="account-row">
                  <div>
                    <strong>{a.displayName}</strong> ·{" "}
                    {provider?.name ?? a.providerId} ·{" "}
                    {label(
                      a.authMethod === "account"
                        ? "accountMethod"
                        : "apiMethod",
                    )}
                    <p role="status">
                      {label(checking[a.id] ? "checking" : badge(a))}
                    </p>
                    <details>
                      <summary>{label("details")}</summary>
                      <p>
                        {label("created")} {a.createdAt} · {label("checked")}{" "}
                        {a.lastCheckedAt ?? label("never")} · {label("used")}{" "}
                        {a.lastUsedAt ?? label("never")}
                      </p>
                      <p>
                        {a.id} · {label("quota")} à la dernière vérification ·{" "}
                        {remaining(
                          badge(a) === "connected" ? metadata[a.id] : undefined,
                        )}
                      </p>
                      {provider &&
                        Object.entries(provider.capabilities)
                          .filter(([k]) => k !== "quota")
                          .map(([k, v]) => (
                            <span key={k}>
                              {label(k)} {v ? "✓" : label("unavailable")} ·{" "}
                            </span>
                          ))}
                    </details>
                    <fieldset
                      disabled={!!busy || checking[a.id]}
                      className="account-actions"
                    >
                      {usable && a.enabled && (
                        <>
                          {provider.capabilities.status && (
                            <Button
                              onClick={() =>
                                void run(a.id, async () => {
                                  useAccounts.setState((s) => ({
                                    checking: { ...s.checking, [a.id]: true },
                                  }));
                                  try {
                                    status(a.id, await api.check(a.id));
                                  } catch (e) {
                                    status(a.id, "unknown");
                                    throw e;
                                  } finally {
                                    useAccounts.setState((s) => ({
                                      checking: {
                                        ...s.checking,
                                        [a.id]: false,
                                      },
                                    }));
                                  }
                                })
                              }
                            >
                              {label("check")}
                            </Button>
                          )}
                          <Button onClick={() => open("login")}>
                            {label("reconnect")}
                          </Button>
                          {provider.capabilities.logout &&
                            ![
                              "disconnected",
                              "authenticationRequired",
                            ].includes(badge(a)) && (
                              <Button onClick={() => open("disconnect")}>
                                {label("disconnect")}
                              </Button>
                            )}
                        </>
                      )}
                      <Button onClick={() => open("rename")}>
                        {label("rename")}
                      </Button>
                      <Button
                        disabled={a.lifecycle === "cleanup_required"}
                        onClick={() =>
                          void run(a.id, () => api.enable(a.id, !a.enabled))
                        }
                      >
                        {label(a.enabled ? "disable" : "enable")}
                      </Button>
                      <Button
                        disabled={!i}
                        onClick={() => void run(a.id, () => move(-1))}
                      >
                        {label("moveUp")}
                      </Button>
                      <Button
                        disabled={i === group.length - 1}
                        onClick={() => void run(a.id, () => move(1))}
                      >
                        {label("moveDown")}
                      </Button>
                      <Button onClick={() => open("remove")}>
                        {label("remove")}
                      </Button>
                    </fieldset>
                  </div>
                </Panel>
              );
            })}
          </section>
        );
      })}
      {current && (
        <Modal
          title={account?.displayName ?? chosen?.name ?? ""}
          onClose={close}
          locked={!!busy}
        >
          <div className="account-form">
            {chosen && existing.length > 0 && (
              <p>
                {t("accounts.another", {
                  total: t("accounts.count", { count: existing.length }),
                })}
              </p>
            )}
            {(!account || action === "rename") && (
              <label>
                {label("displayName")}
                <input
                  disabled={!!busy}
                  maxLength={100}
                  value={displayName}
                  placeholder={chosen?.name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {action === "login" && (
              <>
                {!account && (
                  <label>
                    {label("method")}
                    <select
                      disabled={!!busy}
                      value={auth}
                      onChange={(e) => {
                        setVisible(false);
                        setMethod(e.target.value);
                      }}
                    >
                      {chosen?.capabilities.accountLogin && (
                        <option value="account">
                          {label(
                            chosen.id === "openai.codex"
                              ? "chatgpt"
                              : "accountMethod",
                          )}
                        </option>
                      )}
                      {chosen?.capabilities.apiKey && (
                        <option value="api_key">{label("apiMethod")}</option>
                      )}
                    </select>
                  </label>
                )}
                {auth === "account" ? (
                  <p>{label("signInInfo")}</p>
                ) : (
                  <>
                    <label>
                      {label("keyLabel")}
                      <input
                        disabled={!!busy}
                        ref={key}
                        type={visible ? "text" : "password"}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <Button
                      disabled={!!busy}
                      onClick={() => setVisible(!visible)}
                    >
                      {label(visible ? "hideKey" : "showKey")}
                    </Button>
                  </>
                )}
                {busy && <p role="status">{label("signingIn")}</p>}
              </>
            )}
            {action === "remove" && (
              <>
                <p>{label("removeInfo")}</p>
                <label>
                  <input
                    disabled={!!busy}
                    type="checkbox"
                    checked={erase}
                    onChange={(e) => setErase(e.target.checked)}
                  />
                  {label("erase")}
                </label>
              </>
            )}
            {alert}
            <Button
              className="primary"
              disabled={
                !!busy ||
                ((action === "rename" || !!chosen) && !displayName.trim())
              }
              onClick={() => {
                if (
                  action === "login" &&
                  auth === "api_key" &&
                  !account &&
                  !key.current?.value.trim()
                ) {
                  setFailure("keyLabel");
                  return;
                }
                void run(account?.id ?? "new", submit);
              }}
            >
              {label(
                action === "login"
                  ? "signIn"
                  : action === "rename"
                    ? "save"
                    : action!,
              )}
            </Button>
            {busy && action === "login" && account && auth === "account" ? (
              <Button
                onClick={() =>
                  void api
                    .cancel(account.id)
                    .catch(() => setFailure("operationError"))
                }
              >
                {label("cancelSignIn")}
              </Button>
            ) : (
              <Button disabled={!!busy} onClick={close}>
                {label("cancel")}
              </Button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
