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
