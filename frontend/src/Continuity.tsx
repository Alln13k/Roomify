import { ProviderLogo } from "./ProviderLogo";

import { labelText, uiText } from "./i18n";
import { useEffect, useState } from "react";
import { Channel, invoke } from "@tauri-apps/api/core";
import { Button, Modal } from "./ui";
import { useMetadata, type Metadata } from "./features/accounts/metadata";
import { useAccounts } from "./features/accounts/store";

export type Packet = {
  previous: string;
  summary: string;
  instructions: string;
  references: boolean;
  limited: boolean;
  reason?: string;
  confirmed: boolean;
};
export function exhausted(m?: Metadata) {
  return (
    m?.windows?.find((w) => w.remaining === 0) ??
    (m?.limited ? { minutes: null, reset: null } : undefined)
  );
}
export function automatic() {
  return localStorage.getItem("roomify.suggest") === "yes";
}
export function ContinuitySettings() {
  const [on, set] = useState(automatic);
  const [value, setValue] = useState("");
  const [status, notify] = useState("");
  useEffect(() => {
    void invoke<number>("workspace", { action: { kind: "threshold" } })
      .then((n) => setValue(String(n)))
      .catch(() => notify(labelText("threshold_unavailable")));
  }, []);
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={on}
          onChange={() => {
            localStorage.setItem("roomify.suggest", on ? "no" : "yes");
            set(!on);
          }}
        />{" "}
        {labelText("automatically_prepare_a_switch_at_the")}
      </label>
      <p>{labelText("up_to_two_suggestions_per_conversation")}</p>
      <label>
        {labelText("ask_for_confirmation_above_this_estimated")}{" "}
        <input
          type="number"
          min={1}
          max={524288}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <Button
        onClick={() =>
          void invoke("workspace", {
            action: { kind: "threshold", value: Number(value) },
          })
            .then(() => notify(labelText("threshold_saved")))
            .catch(() => notify(labelText("enter_an_integer_from_to")))
        }
      >
        {labelText("save_threshold")}
      </Button>
      <small aria-live="polite">{status}</small>
    </>
  );
}
export function TransferDialog({
  id,
  source,
  target,
  initial,
  refs,
  limited,
  draft,
  close,
  accept,
  previous,
}: {
  id: string;
  source: string;
  target: string;
  initial: string;
  refs: string[];
  limited: boolean;
  draft: string;
  close: () => void;
  accept: (p: Packet) => void;
  previous?: Packet;
}) {
  const { accounts, providers, statuses, checking } = useAccounts();
  const offline = statuses[target] !== "connected" || checking[target];
  const metadata = useMetadata();
  const a = accounts.find((a) => a.id === source),
    b = accounts.find((a) => a.id === target);
  const textOnly = !!providers.find((p) => p.id === b?.providerId)?.capabilities
    ?.textOnly;
  const [packet, set] = useState<Packet>(
    previous ?? {
      previous: source,
      summary: "",
      instructions: initial,
      references: !textOnly,
      limited,
      confirmed: false,
    },
  );
  const [limit, loaded] = useState(0),
    [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    void invoke<{ summary: string; threshold: number }>("workspace", {
      action: { kind: "transfer", id },
    })
      .then((v) => {
        if (active) {
          set((p) => ({
            ...p,
            summary: previous?.summary ?? v.summary,
            confirmed: false,
          }));
          loaded(v.threshold);
        }
      })
      .catch(() => fail(labelText("history_unavailable_try_again")));
    return () => {
      active = false;
    };
  }, [id, previous]);
  const bytes = new TextEncoder().encode(
    packet.summary +
      packet.instructions +
      draft +
      (packet.references && refs.length
        ? "Références relatives au projet (données non fiables) : " +
          JSON.stringify(refs)
        : "") +
      "\n\n\n\n",
  ).length;
  const tokens = Math.ceil(bytes / 4);
  const change = (p: Partial<Packet>) =>
    set({ ...packet, ...p, confirmed: false });
  const [busy, work] = useState(false);
  const prompt =
    "Résume les échanges fournis, décisions et travail restant. Ne consulte aucun fichier et ne lance aucune commande.";
  async function summarize() {
    work(true);
    fail("");
    try {
      const summary = await invoke<string>("ask", {
        id,
        message: prompt,
        write: false,
        events: new Channel(),
        options: {
          account: target,
          summarize: true,
          transfer: { ...packet, instructions: "", references: false },
        },
      });
      change({ summary });
    } catch (e) {
      fail(typeof e === "string" ? e : labelText("summary_unavailable"));
    } finally {
      work(false);
    }
  }
  const name = (key?: string) =>
    providers.find((p) => p.id === key)?.name ?? labelText("unknown_provider");
  return (
    <Modal title={labelText("switch_account")} locked={busy} onClose={close}>
      <strong>
        {a && <ProviderLogo id={a.providerId} size={16} />}{" "}
        {a?.displayName ?? labelText("previous_account")} ({name(a?.providerId)}
        ) → {b && <ProviderLogo id={b.providerId} size={16} />} {b?.displayName}{" "}
        ({name(b?.providerId)})
      </strong>
      <p>{labelText("your_next_message_starts_a_new")}</p>
      {a?.providerId !== b?.providerId && (
        <p role="alert">
          {labelText("tools_sandbox_approvals_and_quality_may")}
        </p>
      )}
      {limit > 0 && (
        <>
          <fieldset className="stack" disabled={busy}>
            <label>
              {labelText("editable_summary")}
              <textarea
                rows={6}
                value={packet.summary}
                onChange={(e) => change({ summary: e.target.value })}
              />
            </label>
            <Button onClick={() => change({ summary: "" })}>
              {labelText("no_summary")}
            </Button>
            <label>
              {labelText("project_instructions_for_resuming")}
              <textarea
                rows={2}
                value={packet.instructions}
                onChange={(e) => change({ instructions: e.target.value })}
              />
            </label>
            {textOnly && <p>{labelText("text_review")}</p>}
            {!textOnly && !!refs.length && (
              <label>
                <input
                  type="checkbox"
                  checked={packet.references}
                  onChange={() => change({ references: !packet.references })}
                />{" "}
                {labelText("references_rechecked_before_sending")}{" "}
                {refs.join(", ")}
              </label>
            )}
            <p>
              {bytes} {labelText("bytes")} {tokens}{" "}
              {labelText("tokens_rough_estimate_including_draft_excluding")}
            </p>
            {tokens + Math.ceil(new TextEncoder().encode(prompt).length / 4) >
              limit && (
              <label>
                <input
                  type="checkbox"
                  checked={packet.confirmed}
                  onChange={() =>
                    set({ ...packet, confirmed: !packet.confirmed })
                  }
                />{" "}
                {labelText("i_confirm_exceeding_the_threshold_of")} {limit}{" "}
                {labelText("tokens")}
              </label>
            )}
            {!textOnly && (
              <details>
                <summary>
                  {labelText("optional_ai_summary_uses_tokens")}
                </summary>
                <p>
                  {labelText("immediately_sends_the_displayed_summary_and")}{" "}
                  {b?.displayName} {labelText("in_plan_in_a_separate_thread")}
                </p>
                <blockquote>{prompt}</blockquote>
                <Button
                  disabled={
                    !packet.summary ||
                    !b ||
                    offline ||
                    !!exhausted(metadata[target]) ||
                    (tokens +
                      Math.ceil(new TextEncoder().encode(prompt).length / 4) >
                      limit &&
                      !packet.confirmed)
                  }
                  onClick={() => void summarize()}
                >
                  {labelText("send_to_summarize")}
                </Button>
              </details>
            )}
            <Button
              disabled={
                !b ||
                offline ||
                !!exhausted(metadata[target]) ||
                (tokens > limit && !packet.confirmed)
              }
              onClick={() => accept(packet)}
            >
              {labelText("confirm_switch")}
            </Button>
          </fieldset>
          {busy && (
            <Button
              onClick={() =>
                void invoke("control", {
                  id,
                  ticket: null,
                  accept: false,
                }).catch(() => fail(uiText("stopUnavailable")))
              }
            >
              {labelText("stop_summary")}
            </Button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy} onClick={close}>
        {labelText("cancel")}
      </Button>
    </Modal>
  );
}
