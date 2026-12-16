import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { ProviderLogo } from "./ProviderLogo";
it("uses bundled marks only, including after a provider change", () => {
  const { container, rerender } = render(<ProviderLogo id="openai.codex" />);
  expect(container.querySelector(".providerLogo")).toBeTruthy();
  rerender(<ProviderLogo id="google.gemini" />);
  expect(container.querySelector(".providerLogo")).toBeTruthy();
  rerender(<ProviderLogo id="https://invalid.invalid/untrusted.svg" />);
  expect(container.querySelector(".providerLogo")).toBeNull();
  expect(container.innerHTML).not.toContain("invalid.invalid");
});

it("resolves all built-in providers to local artwork", () => {
  const ids = [
    "openai.codex",
    "google.gemini",
    "anthropic.claude-code",
    "google.antigravity",
    "cursor.agent",
    "freebuff.cli",
    "opencode.cli",
    "mistral.chat",
    "openrouter.chat",
    "together.chat",
    "groq.chat",
    "xai.chat",
    "deepseek.chat",
    "ollama.local",
    "lmstudio.local",
  ];
  const { container } = render(
    <>
      {ids.map((id) => (
        <ProviderLogo key={id} id={id} />
      ))}
    </>,
  );
  const marks = [
    ...container.querySelectorAll<HTMLElement>("img, .providerLogo"),
  ];
  const assets = marks.map((el) => el.getAttribute("src") || el.style.mask);
  expect(marks).toHaveLength(ids.length);
  expect(new Set(assets).size).toBe(ids.length);
  assets.forEach((asset) =>
    expect(asset).toMatch(/^(?:url\("?)?(?:data:image\/|\/(?!\/))/),
  );
});
