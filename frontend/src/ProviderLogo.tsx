import { Terminal } from "lucide-react";
import freebuff from "./logos/freebuff.png";
import codex from "./logos/codex.svg";
import claudecode from "./logos/claudecode.svg";
import antigravity from "./logos/antigravity.svg";
import gemini from "./logos/gemini.svg";
import opencode from "./logos/opencode.svg";
import cursor from "./logos/cursor.svg";
import ollama from "./logos/ollama.svg";
import lmstudio from "./logos/lmstudio.svg";
import openrouter from "./logos/openrouter.svg";
import mistral from "./logos/mistral.svg";
import together from "./logos/together.svg";
import xai from "./logos/xai.svg";
import groq from "./logos/groq.svg";
import deepseek from "./logos/deepseek.svg";

// No provider-supplied URL, markup or path ever reaches the WebView.
const logos = new Map([
  ["openai.codex", codex],
  ["anthropic.claude-code", claudecode],
  ["google.antigravity", antigravity],
  ["google.gemini", gemini],

  ["cursor.agent", cursor],
  ["ollama.local", ollama],
  ["lmstudio.local", lmstudio],
  ["openrouter.chat", openrouter],
  ["mistral.chat", mistral],
  ["together.chat", together],
  ["xai.chat", xai],
  ["groq.chat", groq],
  ["deepseek.chat", deepseek],
]);
export function ProviderLogo({
  id,
  size = 20,
}: {
  id?: string;
  size?: number;
}) {
  if (id === "opencode.cli")
    return (
      <img
        alt=""
        aria-hidden
        src={opencode}
        width={size}
        height={size}
        style={{
          objectFit: "contain",
          background: "#f8f8f8",
          padding: 2,
          borderRadius: 3,
        }}
      />
    );
  if (id === "freebuff.cli")
    return <img width={size} height={size} aria-hidden alt="" src={freebuff} />;
  const mark = id && logos.get(id);
  if (!mark) return <Terminal size={size} aria-hidden />;
  return (
    <span
      aria-hidden
      className="providerLogo"
      style={{
        display: "inline-block",
        width: size,
        height: size,
        flexShrink: 0,
        verticalAlign: "middle",
        backgroundColor: "currentColor",
        mask: `url("${mark}") center / contain no-repeat`,
      }}
    />
  );
}
