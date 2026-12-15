// Restricted to presentation. The native backend also omits Windows-only IPC handlers.
export const mac = import.meta.env.TAURI_ENV_PLATFORM === "macos";
