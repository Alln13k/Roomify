import { labels } from "./labels";
import { uiText } from "./i18n";
import { labelText } from "./i18n";
import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { Button, Modal } from "./ui";
import { displayPath } from "./display";

export type Diagnostic = {
  accountId?: string;
  version: string;
  cwd: string;
  home?: string;
  profile?: { trust: string; source: string; config: string; sandbox: string };
  policy: string;
  sandbox: string;
  readiness: string;
  cause: string | null;
  temporaryMxc?: boolean;
  probe?: boolean;
  saved?: boolean;
};

type Action = "inspect" | "probe" | "trust" | "mxc";

export function BuildDiagnostic({
  id,
  accountId,
  account,
  last,
  automatic,
  mxc,
  onMxc,
  onClose,
  onResult,
}: {
  id: string;
  accountId: string;
  account?: string;
  last?: Diagnostic;
  automatic: boolean;
  mxc: boolean;
  onMxc: (v: boolean) => void;
  onClose: () => void;
  onResult: (d: Diagnostic) => void;
}) {
  const [local, setLocal] = useState<Diagnostic>();
  const [busy, setBusy] = useState(true);
  const [error, fail] = useState("");
  const [copied, copy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let live = true;
    void invoke<Diagnostic>("build_diagnostic", {
      id,
      accountId,
      action: "inspect",
      automatic,
      mxc: false,
    })
      .then((d) => {
        if (live && d?.accountId === accountId) setLocal(d);
      })
      .catch((e) => {
        if (live)
          fail(typeof e === "string" ? e : labelText("cannot_read_profile"));
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [id, accountId, automatic]);

  const event =
    last?.accountId === accountId || !last?.accountId ? last : undefined;
  const state = event ?? local;
  const profile = local?.profile ?? event?.profile;
  const unsafe = profile?.config === labels.unreadable_or_unsafe;
  const report = state
    ? [
        "Codex " + state.version + " " + labelText("isolated_roomify_profile"),
        displayPath(state.cwd),
        "config.toml · " + (profile?.config ?? uiText("unknown")),
        labelText("local_trust") +
          " " +
          (profile?.trust ?? uiText("unknown")) +
          " (" +
          (profile?.source ?? uiText("unavailable")) +
          ")",
        "windows.sandbox · " + (profile?.sandbox ?? uiText("unknown")),
        labelText("requested_policy") + " " + state.policy + " / user",
        labelText("requested_sandbox_workspacewrite") +
          (state.temporaryMxc ? " · " + uiText("tempMXC") : ""),
        labelText("response") + " " + state.sandbox,
        labelText("windows") + " " + state.readiness,
        state.cause ??
          (state.sandbox === "workspaceWrite"
            ? labelText("protections_confirmed_at_thread_start_actual")
            : labelText("click_check_again_to_query_codex")),
      ].join("\n")
    : "";
  async function run(action: Action) {
    setBusy(true);
    fail("");
    copy(false);
    setSaved(false);
    try {
      const result = await invoke<Diagnostic>("build_diagnostic", {
        id,
        accountId,
        action,
        automatic,
        mxc: action === "probe" && mxc,
      });
      if (result.accountId !== accountId) throw Error();
      setSaved(!!result.saved);
      setLocal(result);
      onResult(result);
      if (result.saved) onMxc(false);
    } catch (e) {
      fail(typeof e === "string" ? e : labelText("profile_check_failed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={labelText("build_diagnostics")}
      locked={busy}
      onClose={onClose}
    >
      <strong>
        {account} ·{" "}
        {event
          ? event.probe
            ? labelText("latest_probe")
            : labelText("last_build_request")
          : labelText("local_profile")}
      </strong>
      {report && (
        <>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {report}
          </pre>
          <Button
            onClick={() =>
              void navigator.clipboard
                .writeText(report)
                .then(() => copy(true))
                .catch(() => fail(labelText("copy_failed")))
            }
          >
            {copied ? labelText("copied") : uiText("copier")}
          </Button>
        </>
      )}
      <p>{labelText("roomify_only_reads_this_accounts_configtoml")}</p>
      {unsafe ? (
        <p>{labelText("read_refused_check_toml_formatting_and")}</p>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={mxc}
              disabled={busy}
              onChange={(e) => onMxc(e.target.checked)}
            />{" "}
            {labelText("try_mxc_temporarily_in_this_conversation")}
          </label>
          <p>{labelText("if_supported_by_your_pc_select")}</p>
          <Button disabled={busy || !local} onClick={() => void run("probe")}>
            {labelText("check_again")}
          </Button>
          {profile?.sandbox === "absent" && local && (
            <>
              <p>{labelText("to_keep_mxc_for_this_account")}</p>
              <Button
                disabled={
                  busy ||
                  !mxc ||
                  !state?.temporaryMxc ||
                  state.readiness !== "ready" ||
                  state.sandbox !== "workspaceWrite" ||
                  !!state.cause
                }
                onClick={() => void run("mxc")}
              >
                {labelText("configure_mxc_for_this_account")}
              </Button>
            </>
          )}
          {profile?.source === labels.no_local_entry && local && (
            <details>
              <summary>{labelText("folder_trust")}</summary>
              <p>{labelText("granting_trust_may_enable_programs_defined")}</p>
              <Button disabled={busy} onClick={() => void run("trust")}>
                {labelText("trust_this_folder")}
              </Button>
            </details>
          )}
          {(state?.readiness === "updateRequired" ||
            state?.readiness === "notConfigured" ||
            profile?.sandbox === "elevated") && (
            <details open={state?.readiness === "updateRequired"}>
              <summary>{labelText("windows_elevated_configuration")}</summary>
              <p>
                {labelText(
                  "elevated_mode_requires_administratorapproved_setup_if",
                )}
              </p>
              {local?.home && (
                <>
                  <p>{labelText("after_verifying_the_official_cli_and")}</p>
                  <pre
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                  >
                    {"codex sandbox setup --elevated --current-user --codex-home '" +
                      displayPath(local.home).replaceAll("'", "''") +
                      "'"}
                  </pre>
                </>
              )}
              <p>{labelText("restart_roomify_and_check_again_official")}</p>
            </details>
          )}
        </>
      )}
      {busy && <p role="status">{labelText("checking")}</p>}
      {saved && (
        <p role="status">{labelText("profile_setting_read_back_review_the")}</p>
      )}
      {error && <p role="alert">{error}</p>}
    </Modal>
  );
}
