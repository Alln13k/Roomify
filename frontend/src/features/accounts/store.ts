import { create } from "zustand";
import {
  accountService,
  type Account,
  type ProviderDescriptor,
} from "./service";
interface AccountsState {
  statuses: Record<string, string>;
  catalog: boolean;
  accounts: Account[];
  providers: ProviderDescriptor[];
  loading: boolean;
  error: boolean;
  loaded: boolean;
  refresh: () => Promise<void>;
}
let request = 0;
export const useAccounts = create<AccountsState>((set) => ({
  accounts: [],
  statuses: {},
  catalog: false,
  providers: [],
  loading: false,
  error: false,
  loaded: false,
  refresh: async () => {
    const current = ++request;
    if (!accountService.available()) {
      set({ loaded: true });
      return;
    }
    set({ loading: true, error: false });
    try {
      const [accounts, providers] = await Promise.all([
        accountService.listAccounts(),
        accountService.listProviders(),
      ]);
      if (current === request)
        set({ accounts, providers, loading: false, loaded: true });
    } catch {
      if (current === request)
        set({ loading: false, error: true, loaded: true });
    }
  },
}));
