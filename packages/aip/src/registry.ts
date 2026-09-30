import { validateActionInput, type ActionMeta, type RegistrySnapshot } from "./protocol.ts";
export { SESSION_COOKIE_NAME, type ActionMeta, type RegistrySnapshot } from "./protocol.ts";

const SYNC_DEBOUNCE_MS = 250;

class Registry {
  private snapshot: RegistrySnapshot = { page: window.location.pathname, state: {}, actions: [] };
  private handlers = new Map<string, (input?: unknown) => unknown>();
  private syncTimer: ReturnType<typeof setTimeout> | null = null;
  private tabId: string | null = null;

  startSync(tabId: string) {
    this.tabId = tabId;
    this.scheduleSync();
  }

  stopSync() {
    this.tabId = null;
    if (this.syncTimer) clearTimeout(this.syncTimer);
  }

  setPage(page: string) {
    if (this.snapshot.page === page) return;
    this.snapshot = { page, state: {}, actions: [] };
    this.handlers.clear();
    this.scheduleSync();
  }

  setState(key: string, value: unknown) {
    this.snapshot.state[key] = value;
    this.scheduleSync();
  }

  removeState(key: string) {
    delete this.snapshot.state[key];
    this.scheduleSync();
  }

  registerAction(meta: ActionMeta, handler: (input?: unknown) => unknown) {
    this.snapshot.actions = this.snapshot.actions.filter((a) => a.id !== meta.id);
    this.snapshot.actions.push(meta);
    this.handlers.set(meta.id, handler);
    this.scheduleSync();
  }

  unregisterAction(id: string) {
    this.snapshot.actions = this.snapshot.actions.filter((a) => a.id !== id);
    this.handlers.delete(id);
    this.scheduleSync();
  }

  invokeAction(id: string, input?: unknown) {
    const handler = this.handlers.get(id);
    const action = this.snapshot.actions.find((entry) => entry.id === id);
    if (!handler || !action) throw new Error(`Unknown agent action: ${id}`);
    validateActionInput(action, input);
    return handler(input);
  }

  getSnapshot(): RegistrySnapshot {
    return JSON.parse(JSON.stringify(this.snapshot));
  }

  private scheduleSync() {
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => this.sync(), SYNC_DEBOUNCE_MS);
  }

  private sync() {
    if (!this.tabId) return;
    fetch("/__aim/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ ...this.snapshot, tabId: this.tabId }),
    }).catch(() => {
      // best-effort; the manifest will just be stale until the next successful sync
    });
  }
}

export const registry = new Registry();
