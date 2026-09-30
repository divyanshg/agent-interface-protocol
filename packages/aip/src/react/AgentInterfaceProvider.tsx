import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { registry } from "../registry.ts";
import { readJsonResponse } from "../http.ts";
import { agentInstructions } from "../protocol.ts";

interface Invocation {
  invocationId: string;
  actionId: string;
  input: unknown;
  expiresAt: number;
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

export function AgentInterfaceProvider({ children, instructions = "", onSessionReady, pages, widgetStyle }: {
  children: ReactNode;
  /** Extra text appended to the agent handoff instructions. */
  instructions?: string;
  onSessionReady?: () => Promise<unknown>;
  /** Connect only on these pathnames. Omit to connect on every page. */
  pages?: string[];
  /** Inline style for the built-in agent connection panel. */
  widgetStyle?: CSSProperties;
}) {
  const enabled = !pages || pages.includes(window.location.pathname);
  const [sessionToken, setSessionToken] = useState("");
  const [status, setStatus] = useState("Connecting automatically…");
  const [resume, setResume] = useState(0);
  const tabId = useRef(crypto.randomUUID());
  const sessionReady = useRef(onSessionReady);
  useEffect(() => { sessionReady.current = onSessionReady; }, [onSessionReady]);

  useEffect(() => {
    registry.setPage(window.location.pathname);
    const onNavigate = () => registry.setPage(window.location.pathname);
    window.addEventListener("popstate", onNavigate);
    return () => window.removeEventListener("popstate", onNavigate);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let initialized = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        if (!initialized) {
          const session = await post<{ sessionToken: string }>("/__aim/session", {});
          if (cancelled) return;
          await sessionReady.current?.();
          if (cancelled) return;
          await post("/__aim/sync", { ...registry.getSnapshot(), tabId: tabId.current });
          if (cancelled) return;
          registry.startSync(tabId.current);
          setSessionToken(session.sessionToken);
          initialized = true;
        }
        const { invocation } = await post<{ invocation: Invocation | null }>("/__aim/poll", { tabId: tabId.current });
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
          // Keep showing the last-known token: a tab/page conflict (or a timed-out
          // poll) doesn't invalidate the session itself, and the agent needs a
          // visible token to invoke 'disconnect' and recover. It only goes stale
          // after a real 401, at which point the next successful reconnect below
          // replaces it.
          setStatus(`Reconnecting automatically: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      if (!cancelled) timer = setTimeout(poll, 1500);
    }
    const stop = () => { cancelled = true; clearTimeout(timer); registry.stopSync(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setResume((value) => value + 1); };
    timer = setTimeout(() => void poll(), 0);
    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", restore);
    return () => {
      stop();
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("pageshow", restore);
    };
  }, [resume, enabled]);

  const page = window.location.pathname;
  const prompt = agentInstructions(window.location.origin, page, sessionToken, instructions);

  return <>
    {children}
    {enabled && <section style={widgetStyle}>
      <h2>Agent connection</h2>
      <p role="status">{status}</p>
      <p>The bridge connects automatically. Keep only one tab open per session. Switching pages or reloading can take up to 15 seconds to reconnect. Closing the tab stops processing; already-running actions cannot be undone. Public manifests expose the schema, not your live session state.</p>
      {sessionToken && <>
        <p>Share this only with an agent you trust. It can control this session.</p>
        <label>Agent instructions<textarea readOnly value={prompt} rows={9} cols={80} /></label>
        <button onClick={() => void navigator.clipboard.writeText(prompt).then(() => setStatus("Instructions copied"), () => setStatus("Copy failed; select and copy the instructions manually"))}>Copy instructions</button>
      </>}
      <p><a href={`${page}.toon`}>TOON manifest</a> · <a href={`${page}.json`}>JSON manifest</a></p>
      <p><a href="/sitemap.toon">Agent sitemap</a></p>
    </section>}
  </>;
}
