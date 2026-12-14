export function fixture({ theme, count }) {
  if (theme)
    localStorage.setItem(
      "roomify.surface.1",
      JSON.stringify({ state: { theme }, version: 0 }),
    );
  const long = "développement".repeat(12);
  const range = Array.from({ length: count }, (_, i) => i);
  const data = {
    projects: range.map((i) => ({
      id: "p" + i,
      name: i ? "Studio " + i : "Roomify · " + (theme ? "Interface" : long),
      folder: "C:\\Studio",
      account: "0",
    })),
    chats: range.map((i) => ({
      id: "c" + i,
      title: i
        ? "Discussion " + i
        : "Navigation · " + (theme ? "Projets" : long),
      project: "p0",
      owner: theme ? null : "0",
      context: ["src/index.ts"],
      model: "exemple",
      pinned: i < 2 ? 1 : 0,
    })),
  };
  window.isTauri = true;
  window.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: "main" } },
    invoke: async (cmd, args) => {
      if (cmd === "list_accounts")
        return range.map((i) => ({
          id: String(i),
          providerId: "openai.codex",
          displayName: theme
            ? i % 2
              ? "Compte " + i
              : "Développement international · équipe plateforme " + i
            : i
              ? "Profil " + i
              : "Atelier " + long,
          lastUsedAt: "2026-12-10 15:04:00",
          lifecycle: "active",
          enabled: true,
          authMethod: "account",
        }));
      if (cmd === "list_providers")
        return [
          {
            id: "openai.codex",
            name: "OpenAI Codex",
            available: true,
            availability: "available",
            capabilities: {
              streaming: true,
              status: true,
              accountLogin: true,
              quota: true,
              logout: true,
            },
          },
        ];
      if (cmd === "check_account_status")
        return {
          state: "connected",
          windows: theme
            ? [
                {
                  primary: false,
                  remaining: 100,
                  minutes: 300,
                  reset: 1797267600,
                },
                {
                  primary: true,
                  remaining: 50,
                  minutes: 10080,
                  reset: 1797526800,
                },
              ]
            : [{ primary: true, remaining: 78, minutes: 300 }],
          models: ["exemple", long],
        };
      if (cmd === "workspace") {
        const { kind, id } = args.action;
        if (kind === "limits") return { confirmTokens: 16384 };
        if (kind === "history")
          return [
            {
              role: "user",
              body: theme
                ? "Comment fonctionne la navigation ?"
                : long.repeat(50),
            },
            {
              role: "assistant",
              body:
                "### Vérification du module\n\nLa navigation conserve la sélection du projet.\n\n~~~text\n" +
                (theme ? "const selection = projet.id" : long.repeat(40)) +
                "\n~~~",
              created: "2026-12-10 15:04:00",
            },
          ];
        if (kind === "preview")
          return { files: 1, bytes: 1024, tokens: 256, threshold: 16384 };
        return { ...data, selected: id };
      }
      if (cmd === "plugin:updater|check") return null;
      throw Error("Commande de test inattendue");
    },
  };
}
