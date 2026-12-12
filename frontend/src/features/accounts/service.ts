import { invoke, isTauri } from "@tauri-apps/api/core";

export interface ProviderDescriptor {
  id: string;
  name: string;
  description: string;
  icon: string;
  integrationVersion: string;
  available: boolean;
  availability: string;
  installationUrl: string | null;
  capabilities: {
    accountLogin: boolean;
    apiKey: boolean;
    status: boolean;
    logout: boolean;
    isolatedConfig: boolean;
    quota: boolean;
    streaming: boolean;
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
}
export const accountService = {
  available: isTauri,
  listProviders: () => invoke<ProviderDescriptor[]>("list_providers"),
  listAccounts: () => invoke<Account[]>("list_accounts"),
};
