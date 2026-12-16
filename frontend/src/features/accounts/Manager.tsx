import { ProviderLogo } from "../../ProviderLogo";

import { labelText } from "../../i18n";
import { uiText } from "./../../i18n";
import { Square } from "../../components/uiverse/Square";
import { Glass } from "../../components/uiverse/Glass";
import { CardMenu } from "../../components/uiverse/CardMenu";
import { Peg } from "../../components/uiverse/Peg";
import { Choice } from "../../Choice";
import { useInspection } from "./store";
import { localDate } from "../../display";
import { sound } from "../../sound";
import { MoreHorizontal, CheckCircle, RefreshCw, Info } from "lucide-react";
import { useMetadata, remaining } from "./metadata";
import { motion } from "motion/react";
import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button, Modal, Clip } from "../../ui";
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
      sound(uiText("succes"));
      close();
    } catch (e) {
      sound("erreur");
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
  const focus = useInspection((s) => s.id);
  const picked = accounts.find((a) => a.id === focus);
  const inspect = (id: string) => {
    sound("compte");
    useInspection.setState({ id });
  };
  const date = (s: string | null) => (s ? localDate(s) : label("never"));
  const alert = failure && <p role="alert">{label(failure)}</p>;
  return (
    <>
      {!current && alert}
      {accounts.length > 0 && (
        <>
          <div className="filters">
            <input
              type="search"
              aria-label={label("search")}
              placeholder={label("search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {[
              {
                title: "providers",
                value: filter,
                change: setFilter,
                items: providers.map((p) => [p.id, p.name]),
              },
              {
                title: "states",
                value: state,
                change: setState,
                items: [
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
                ].map((v) => [v, v === "active" ? uiText("active") : label(v)]),
              },
            ].map((f) => (
              <Choice
                key={f.title}
                label={label(f.title)}
                value={f.value}
                onChange={f.change}
                items={[
                  { value: "", label: label(f.title) },
                  ...f.items.map(([value, label]) => ({ value, label })),
                ]}
              />
            ))}
          </div>
          {!accounts.some(match) && <p>{label("noMatch")}</p>}
        </>
      )}
      {picked && (
        <Modal
          className="drawer"
          title={picked.displayName}
          onClose={() => useInspection.setState({ id: "" })}
        >
          <strong>
            {providers.find((p) => p.id === picked.providerId)?.name} ·{" "}
            {label(
              picked.authMethod === "account" ? "accountMethod" : "apiMethod",
            )}
          </strong>
          <p>
            {label("quota")} ·{" "}
            {remaining(
              badge(picked) === "connected" ? metadata[picked.id] : undefined,
            )}
          </p>
          <p>
            {label("created")} {date(picked.createdAt)}
          </p>
          <p>
            {label("checked")} · {date(picked.lastCheckedAt)}
          </p>
          <p>
            {label("used")} · {date(picked.lastUsedAt)}
          </p>
          <details>
            <summary>{uiText("details_techniques")}</summary>
            <code>{picked.id}</code>
            {Object.entries(
              providers.find((p) => p.id === picked.providerId)?.capabilities ??
                {},
            ).map(([k, v]) => (
              <p key={k}>
                {label(k)} · {v ? uiText("oui") : uiText("non")}
              </p>
            ))}
          </details>
        </Modal>
      )}
      {Array.from(new Set(accounts.map((a) => a.providerId))).map((id) => {
        const group = accounts.filter((a) => a.providerId === id);
        const source = providers.find((p) => p.id === id);
        if (!group.some(match)) return null;
        return (
          <section key={id} aria-label={source?.name ?? id}>
            <div className="group row">
              <ProviderLogo id={id} size={24} />
              <h2>{source?.name ?? id}</h2>
              <span className="count" title={uiText("profiles")}>
                {group.filter(match).length}
              </span>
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
                <motion.div
                  layout="position"
                  transition={{ duration: 0.22 }}
                  key={a.id}
                  className="account"
                >
                  <Glass
                    title={label("details")}
                    disabled={!!busy}
                    onClick={() => inspect(a.id)}
                  >
                    <ProviderLogo id={a.providerId} />
                    <Clip text={a.displayName} />
                  </Glass>
                  <div>
                    <div className="row" role="status" key={badge(a)}>
                      {checking[a.id] ? (
                        <Peg />
                      ) : badge(a) === "connected" ? (
                        <CheckCircle className="ok" />
                      ) : (
                        <Info />
                      )}
                      {label(checking[a.id] ? "checking" : badge(a))}
                    </div>
                    <small title={uiText("derniere_verification_2")}>
                      {date(a.lastCheckedAt)}
                    </small>
                  </div>
                  <Clip
                    text={remaining(
                      badge(a) === "connected" ? metadata[a.id] : undefined,
                    )}
                  />
                  <fieldset className="row" disabled={!!busy || checking[a.id]}>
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
                            <RefreshCw />
                            {label("check")}
                          </Button>
                        )}
                        {a.authMethod !== "api_key" ||
                        provider.capabilities.apiKey ? (
                          <Button onClick={() => open("login")}>
                            {label("reconnect")}
                          </Button>
                        ) : (
                          <small>
                            {labelText("unavailable")} · {label("apiMethod")}
                          </small>
                        )}
                      </>
                    )}
                    <details
                      className="actions"
                      onToggle={(e) => {
                        const el = e.currentTarget;
                        if (el.open) {
                          el.dataset.above = String(
                            el.getBoundingClientRect().top > innerHeight / 2,
                          );
                          sound("ouvrir");
                        } else sound("fermer");
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget))
                          e.currentTarget.open = false;
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") e.currentTarget.open = false;
                      }}
                    >
                      <summary
                        className="btn"
                        aria-label={uiText("autres_actions")}
                      >
                        <MoreHorizontal />
                      </summary>
                      <CardMenu>
                        {usable &&
                          a.enabled &&
                          provider.capabilities.logout &&
                          !["disconnected", "authenticationRequired"].includes(
                            badge(a),
                          ) && (
                            <Button onClick={() => open("disconnect")}>
                              {label("disconnect")}
                            </Button>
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
                        <Button
                          className="danger"
                          onClick={() => open("remove")}
                        >
                          {label("remove")}
                        </Button>
                      </CardMenu>
                    </details>
                  </fieldset>
                </motion.div>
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
          <div className="stack">
            {action === "disconnect" && (
              <p>{uiText("deconnecter_ce_profil_de_la_cli")}</p>
            )}
            {action === "login" && (
              <>
                <progress max={3} value={busy ? 3 : 2} />
                <small>
                  {busy
                    ? uiText("connectionStep")
                    : uiText("2_profil_et_methode")}
                </small>
              </>
            )}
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
                  data-initial
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {action === "login" && (
              <>
                {!account && (
                  <p>{labelText("use_only_your_authorized_accounts_never")}</p>
                )}
                {!account && (
                  <label>
                    {label("method")}
                    <Choice
                      label={label("method")}
                      value={auth}
                      disabled={!!busy}
                      onChange={(v) => {
                        setVisible(false);
                        setMethod(v);
                      }}
                      items={[
                        ...(chosen?.capabilities.accountLogin
                          ? [
                              {
                                value: "account",
                                label:
                                  chosen.capabilities.singleAccount &&
                                  !chosen.capabilities.toolDetection
                                    ? "Serveur local"
                                    : label(
                                        chosen.id === "openai.codex"
                                          ? "chatgpt"
                                          : "accountMethod",
                                      ),
                              },
                            ]
                          : []),
                        ...(chosen?.capabilities.apiKey
                          ? [{ value: "api_key", label: label("apiMethod") }]
                          : []),
                      ]}
                    />
                  </label>
                )}
                {current?.provider?.capabilities.apiNotice && (
                  <p>{current.provider.capabilities.apiNotice}</p>
                )}
                {auth === "account" ? (
                  current?.provider?.capabilities.apiNotice ? null : (
                    <p>
                      {current?.provider?.id === "cursor.agent"
                        ? "Suis les instructions du terminal Cursor. Ouvre toi-même le lien officiel affiché pour te connecter."
                        : label("signInInfo")}
                    </p>
                  )
                ) : (
                  <div className="row">
                    <label className="grow">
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
                  </div>
                )}
                {busy && (
                  <div className="skeleton" role="status">
                    <Peg />
                    {label("signingIn")}
                  </div>
                )}
              </>
            )}
            {action === "remove" && (
              <>
                <p>{label("removeInfo")}</p>
                <Square
                  disabled={!!busy}
                  value={erase}
                  change={setErase}
                  label={label("erase")}
                />{" "}
              </>
            )}
            {alert}
            <div className="wrap">
              <Button
                className={
                  action === "remove" || action === "disconnect"
                    ? "danger"
                    : "primary"
                }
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
          </div>
        </Modal>
      )}
    </>
  );
}
