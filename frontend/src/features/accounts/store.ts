import { create } from "zustand";
import {
  accountService,
  type Account,
  type ProviderDescriptor,
} from "./service";
interface AccountsState {
  checking: Record<string, boolean>;
  statuses: Record<string, string>;
  catalog: boolean;
  chosen: ProviderDescriptor | null;
  openAssistant: (provider?: ProviderDescriptor) => void;
  closeAssistant: () => void;
  accounts: Account[];
  providers: ProviderDescriptor[];
  loading: boolean;
  error: boolean;
  loaded: boolean;
  refresh: () => Promise<void>;
}
let request = 0;

export const useAccounts = create<AccountsState>((set, get) => ({
  accounts: [],
  checking: {},
  statuses: {},
  catalog: false,
  chosen: null,
  openAssistant: (provider) =>
    set(
      provider?.available &&
        (provider.capabilities.accountLogin || provider.capabilities.apiKey)
        ? { catalog: false, chosen: provider }
        : { catalog: true, chosen: null },
    ),
  closeAssistant: () => set({ catalog: false, chosen: null }),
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
      if (current === request) {
        const startup = !get().loaded;
        set({ accounts, providers, loading: false, loaded: true });
        for (const a of accounts.filter(
          (a) =>
            a.enabled &&
            a.lifecycle === "active" &&
            startup &&
            (!providers.find((p) => p.id === a.providerId)?.capabilities
              ?.textOnly ||
              providers.some(
                (p) =>
                  p.id === a.providerId &&
                  p.available &&
                  [
                    "anthropic.claude-code",
                    "google.antigravity",
                    "google.gemini",
                  ].includes(p.id),
              )),
        )) {
          set((s) => ({ checking: { ...s.checking, [a.id]: true } }));
          void Promise.resolve()
            .then(() => accountService.check(a.id))
            .then((status) =>
              set((s) => ({
                checking: { ...s.checking, [a.id]: false },
                statuses: { ...s.statuses, [a.id]: status },
                accounts: s.accounts.map((row) =>
                  row.id === a.id
                    ? { ...row, lastCheckedAt: new Date().toISOString() }
                    : row,
                ),
              })),
            )
            .catch(() =>
              set((s) => ({
                checking: { ...s.checking, [a.id]: false },
                statuses: { ...s.statuses, [a.id]: "unknown" },
              })),
            );
        }
      }
    } catch {
      if (current === request)
        set({ loading: false, error: true, loaded: true });
    }
  },
}));
export const useInspection = create(() => ({ id: "" }));
export async function recheck(id: string) {
  const { checking, accounts } = useAccounts.getState();
  if (
    checking[id] ||
    !accounts.some((a) => a.id === id && a.enabled && a.lifecycle === "active")
  )
    return;
  useAccounts.setState((s) => ({ checking: { ...s.checking, [id]: true } }));
  const status = await accountService.check(id).catch(() => "unknown");
  useAccounts.setState((s) => ({
    checking: { ...s.checking, [id]: false },
    statuses: { ...s.statuses, [id]: status },
    accounts: s.accounts.map((a) =>
      a.id === id && status !== "unknown"
        ? { ...a, lastCheckedAt: new Date().toISOString() }
        : a,
    ),
  }));
}
