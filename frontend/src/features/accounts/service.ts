import { useMetadata, type Metadata } from "./metadata";
import { invoke, isTauri } from "@tauri-apps/api/core";

export interface ProviderDescriptor {
  id: string;
  name: string;
  description: string;
  icon: string;
  integrationVersion: string;
  available: boolean;
  availability: string;
  installCommand?: string | null;
  installationUrl: string | null;
  capabilities: {
    toolDetection: boolean;
    cliInstaller?: boolean;
    projectAgent?: boolean;
    documents?: boolean;
    inlineImages?: boolean;
    agentRuntime?: boolean;
    cliPresent?: boolean;
    managedCli?: string | null;
    accountLogin: boolean;
    apiKey: boolean;
    status: boolean;
    logout: boolean;
    isolatedConfig: boolean;
    quota: boolean;
    streaming: boolean;
    textOnly?: boolean;
    singleAccount?: boolean;
    modelSelection?: boolean;
    modelRequired?: boolean;
    reasoning?: boolean;
    resume?: boolean;
    cancellation?: boolean;
    diff?: boolean;
    approvals?: boolean;
    sandbox?: boolean;
    files?: boolean;
    startupCheck?: boolean;
    teamPlan?: boolean;
    apiNotice?: string | null;
  };
}
export interface Account {
  id: string;
  providerId: string;
  displayName: string;
  authMethod: string;
  position: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  lifecycle: "pending" | "active" | "cleanup_required";
  lastCheckedAt: string | null;
  lastUsedAt: string | null;
}
export type AccountStatus =
  | "connected"
  | "credentialsStored"
  | "authenticationRequired"
  | "unknown"
  | "disconnected";
export const accountService = {
  available: isTauri,
  importText: () => invoke<boolean>("import_text_provider"),
  listProviders: () => invoke<ProviderDescriptor[]>("list_providers"),
  listAccounts: () => invoke<Account[]>("list_accounts"),
  create: (providerId: string, displayName: string, method: string) =>
    invoke<Account>("create_account", { providerId, displayName, method }),
  authenticate: (accountId: string, apiKey: string | null) =>
    invoke<AccountStatus>("authenticate_account", { accountId, apiKey }).then(
      async (state) => {
        useMetadata.setState({ [accountId]: { models: [], windows: [] } });
        if (state === "connected") await refreshCatalog(accountId);
        return state;
      },
    ),
  cancel: (accountId: string) =>
    invoke<void>("cancel_authentication", { accountId }),
  check: async (accountId: string) => {
    useMetadata.setState({ [accountId]: { models: [], windows: [] } });
    const { state, ...metadata } = await invoke<
      Metadata & { state: AccountStatus }
    >("check_account_status", { accountId });
    useMetadata.setState({ [accountId]: { ...metadata, updated: Date.now() } });
    return state;
  },
  remove: (accountId: string, eraseHome: boolean) =>
    invoke<void>("remove_account", { accountId, eraseHome }),
  disconnect: (accountId: string) =>
    invoke<void>("disconnect_account", { accountId }).then(() =>
      useMetadata.setState({ [accountId]: { models: [], windows: [] } }),
    ),
  rename: (accountId: string, displayName: string) =>
    invoke<void>("rename_account", { accountId, displayName }),
  reorder: (ids: string[]) => invoke<void>("reorder_accounts", { ids }),
  enable: (accountId: string, enabled: boolean) =>
    invoke<void>("set_account_enabled", { accountId, enabled }),
  help: (providerId: string) =>
    invoke<void>("installation_help", { providerId }),
  discover: (providerId: string) =>
    invoke<{ id: string; path: string }[]>("discover_provider_tools", {
      providerId,
    }),
  approve: (providerId: string, candidateId: string, consent?: boolean) =>
    invoke<ProviderDescriptor>("approve_provider_tool", {
      providerId,
      candidateId,
      consent,
    }),
};

export async function refreshCatalog(accountId: string) {
  try {
    const { models, efforts, images, automatic } = await invoke<Metadata>(
      "refresh_catalog",
      { accountId },
    );
    useMetadata.setState((s) => ({
      [accountId]: {
        ...(s[accountId] ?? { windows: [] }),
        models,
        efforts,
        images,
        automatic,
      },
    }));
  } catch {
    useMetadata.setState((s) => ({
      [accountId]: { windows: s[accountId]?.windows ?? [], models: [] },
    }));
  }
}
