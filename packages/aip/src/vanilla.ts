import { registry } from "./registry.ts";
import { readJsonResponse } from "./http.ts";
import { agentInstructions } from "./protocol.ts";

interface Invocation {
  invocationId: string;
  actionId: string;
  input: unknown;
  expiresAt: number;
}

export interface AgentInterfaceOptions {
  instructions?: string;
  onSessionReady?: () => Promise<unknown>;
  /** Restrict polling to these pathnames. Omit to run on every page this is started on. */
  pages?: string[];
  /** Element (or selector) to render the built-in status/instructions widget into. Omit to stay headless. */
  mount?: Element | string;
}

async function post<T = unknown>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  return readJsonResponse<T>(response);
}

function renderWidget(container: Element) {
  container.innerHTML = `
    <div class="agent-interface-widget">
      <h2>Agent connection</h2>
      <p role="status" data-aim-status>Connecting automatically…</p>
      <div data-aim-session hidden>
        <p>Share this only with an agent you trust. It can control this session.</p>
        <label>Agent instructions<br><textarea readonly rows="9" cols="80" data-aim-prompt></textarea></label><br>
        <button type="button" data-aim-copy>Copy instructions</button>
      </div>
    </div>
  `;
  const statusEl = container.querySelector<HTMLElement>("[data-aim-status]")!;
  const sessionBox = container.querySelector<HTMLElement>("[data-aim-session]")!;
  const promptEl = container.querySelector<HTMLTextAreaElement>("[data-aim-prompt]")!;
  const copyButton = container.querySelector<HTMLButtonElement>("[data-aim-copy]")!;
  copyButton.addEventListener("click", () => {
    navigator.clipboard.writeText(promptEl.value).then(
      () => { statusEl.textContent = "Instructions copied"; },
      () => { statusEl.textContent = "Copy failed; select and copy the instructions manually"; },
    );
  });
  return { statusEl, sessionBox, promptEl };
}

/** Vanilla-JS/plain-HTML equivalent of AgentInterfaceProvider. Call once per page; call the returned stop() to disconnect. */
export function startAgentInterface(options: AgentInterfaceOptions = {}) {
  const { instructions = "", onSessionReady, pages, mount } = options;
  if (pages && !pages.includes(window.location.pathname)) {
    return { stop() {} };
  }

  const container = mount ? (typeof mount === "string" ? document.querySelector(mount) : mount) : null;
  const widget = container ? renderWidget(container) : null;

  const tabId = crypto.randomUUID();
  let cancelled = false;
  let initialized = false;
  let timer: ReturnType<typeof setTimeout>;

  function setStatus(status: string) {
    if (widget) widget.statusEl.textContent = status;
  }

  function setSessionToken(token: string) {
    if (!widget) return;
    widget.sessionBox.hidden = !token;
    if (token) {
      const page = window.location.pathname;
      widget.promptEl.value = agentInstructions(window.location.origin, page, token, instructions);
    }
  }

  async function poll() {
    try {
      if (!initialized) {
        const session = await post<{ sessionToken: string }>("/__aim/session", {});
        if (cancelled) return;
        await onSessionReady?.();
        if (cancelled) return;
        await post("/__aim/sync", { ...registry.getSnapshot(), tabId });
        if (cancelled) return;
        registry.startSync(tabId);
        setSessionToken(session.sessionToken);
        initialized = true;
      }
      const { invocation } = await post<{ invocation: Invocation | null }>("/__aim/poll", { tabId });
      if (cancelled) return;
      if (invocation) {
        let outcome: { result?: unknown; error?: string };
        try {
          if (Date.now() >= invocation.expiresAt) throw new Error("Invocation expired before execution");
          const result = await registry.invokeAction(invocation.actionId, invocation.input);
          outcome = { result: result ?? null };
        } catch (error) {
          outcome = { error: error instanceof Error ? error.message : String(error) };
        }
        await post("/__aim/invoke-result", {
          invocationId: invocation.invocationId,
          ...outcome,
          snapshot: registry.getSnapshot(),
        });
      }
      if (!cancelled) setStatus("Connected automatically — keep this tab open and active");
    } catch (error) {
      if (!cancelled) {
        initialized = false;
        registry.stopSync();
        setSessionToken("");
        setStatus(`Reconnecting automatically: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (!cancelled) timer = setTimeout(poll, 1500);
  }

  registry.setPage(window.location.pathname);
  const onNavigate = () => registry.setPage(window.location.pathname);
  window.addEventListener("popstate", onNavigate);

  function stopPolling() { cancelled = true; clearTimeout(timer); registry.stopSync(); }
  function restore(event: PageTransitionEvent) {
    if (!event.persisted) return;
    cancelled = false;
    timer = setTimeout(() => void poll(), 0);
  }
  window.addEventListener("pagehide", stopPolling);
  window.addEventListener("pageshow", restore);

  setStatus("Connecting automatically…");
  timer = setTimeout(() => void poll(), 0);

  return {
    stop() {
      stopPolling();
      window.removeEventListener("popstate", onNavigate);
      window.removeEventListener("pagehide", stopPolling);
      window.removeEventListener("pageshow", restore);
    },
  };
}
export { registry } from "./registry.ts";
