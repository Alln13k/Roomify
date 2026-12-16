import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { useProjects } from "./Projects";
import { useAccounts } from "./features/accounts/store";
import { useMetadata } from "./features/accounts/metadata";
import "./i18n";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  isTauri: () => true,
  Channel: class {
    onmessage = () => {};
  },
}));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});
function View() {
  const p = useProjects(() => {});
  return (
    <>
      {p.sidebar}
      {p.body}
    </>
  );
}
async function openChat(providerId: string, projectAgent = false) {
  useAccounts.setState({
    accounts: [
      {
        id: "a",
        providerId,
        displayName: "Profil",
        authMethod: "api_key",
        enabled: true,
        lifecycle: "active",
        createdAt: "",
        updatedAt: "",
        position: 0,
        lastCheckedAt: null,
        lastUsedAt: null,
      },
    ],
    providers: [
      {
        id: providerId,
        name: "Test",
        available: true,
        availability: "available",
        description: "Texte uniquement",
        icon: "",
        integrationVersion: "1",
        installationUrl: null,
        capabilities: {
          streaming: false,
          textOnly: true,
          projectAgent,
          modelRequired: true,
          status: true,
          accountLogin: false,
          apiKey: true,
          toolDetection: false,
          quota: false,
          logout: true,
          isolatedConfig: true,
        },
      },
    ],
    statuses: { a: "connected" },
    checking: {},
  });
  useMetadata.setState({ a: { models: ["modele-test"], windows: [] } });
  localStorage.setItem("roomify.model.a.c", "modele-test");
  vi.mocked(invoke).mockImplementation(async (cmd, payload) => {
    if (cmd !== "workspace") return;
    const { action } = payload as { action: { kind: string } };
    if (action.kind === "history") return [];
    if (action.kind === "preview") return { files: 0, bytes: 0, tokens: 0 };
    return {
      selected: "p",
      projects: [{ id: "p", name: "Exemple", instructions: "", account: "a" }],
      chats: [{ id: "c", project: "p", title: "Fil", context: [] }],
    };
  });
  render(<View />);
  fireEvent.click(await screen.findByText("Exemple"));
  fireEvent.click(await screen.findByText("Fil"));
}
it.each(["google.gemini", "ollama.local", "mistral.chat"])(
  "permet un envoi texte sans flux sur %s",
  async (providerId) => {
    await openChat(providerId);
    const input = await screen.findByLabelText("Message");
    expect(input.hasAttribute("disabled")).toBe(false);
    fireEvent.change(input, { target: { value: "Bonjour" } });
    fireEvent.keyDown(input, { ctrlKey: true, key: "Enter" });
    await vi.waitFor(() =>
      expect(invoke).toHaveBeenCalledWith(
        "ask",
        expect.objectContaining({
          id: "c",
          message: "Bonjour",
          write: false,
          options: expect.objectContaining({
            account: "a",
            model: "modele-test",
            attachments: [],
            automatic: false,
          }),
        }),
      ),
    );
  },
);

it("opts into the local agent with individual approvals and a required model", async () => {
  await openChat("ollama.local", true);
  expect(
    await screen.findByText(/Vérifiez la CLI Codex dans Comptes/),
  ).toBeTruthy();
  const [base] = useAccounts.getState().providers;

  act(() => {
    useAccounts.setState({
      providers: [
        base,
        {
          ...base,
          id: "openai.codex",
          capabilities: {
            ...base.capabilities,
            agentRuntime: true,
            projectAgent: false,
          },
        },
      ],
    });
  });
  fireEvent.click(
    await screen.findByLabelText("Agent de projet via Codex CLI"),
  );
  const input = screen.getByLabelText("Message");
  fireEvent.change(input, { target: { value: "Vérifie le projet" } });
  fireEvent.keyDown(input, { ctrlKey: true, key: "Enter" });
  await vi.waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "ask",
      expect.objectContaining({
        write: false,
        options: expect.objectContaining({
          automatic: false,
          project_agent: true,
          model: "modele-test",
        }),
      }),
    ),
  );
});

it("offers an explicit file review without enabling Build or folder access", async () => {
  await openChat("google.gemini");
  const [base] = useAccounts.getState().providers;
  act(() => {
    useAccounts.setState({
      providers: [
        {
          ...base,
          capabilities: {
            ...base.capabilities,
            documents: true,
            inlineImages: true,
          },
        },
      ],
    });
  });
  expect(
    screen.getByRole("button", { name: "Joindre des fichiers pour la revue" }),
  ).toBeTruthy();
  expect(screen.getByText(/quatre aperçus/)).toBeTruthy();
  expect(screen.getByText(/les copies de fichiers confirmées/)).toBeTruthy();
  expect(screen.queryByText(/Aucune référence de fichier/)).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Joindre un dossier" }),
  ).toBeNull();
  expect(screen.queryByText("Build")).toBeNull();
});
