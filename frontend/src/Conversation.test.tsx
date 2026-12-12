import { it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Answer } from "./Conversation";
it("neutralise le HTML et les ressources distantes, conserve le code copiable", () => {
  const { container } = render(
    <Answer
      body={
        "<script>alert(1)</script>\n\n![image](https://example.test/a) [lien](javascript:alert(1))\n\n~~~text\n<img onerror=alert(1)>\n~~~"
      }
    />,
  );
  expect(container.querySelector("script,img,a,iframe")).toBeNull();
  expect(screen.getByText("Copier")).toBeTruthy();
  expect(container.querySelector("code")?.textContent).toContain("<img");
});
