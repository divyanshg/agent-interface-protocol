import { decode, encode } from "@toon-format/toon";
import { authenticatedActions, guestActions, loginAction } from "../src/demo/actions.js";
import { DISCONNECT_ACTION_ID, validateActionInput, type RegistrySnapshot } from "agent-interface-protocol";
import { createBridge, createDiscovery, sessionToken, type AgentPage, type Storage } from "agent-interface-protocol/server";
import { storeActions } from "../src/store/actions.js";

export const agentPages: AgentPage[] = [
  { url: "/control-panel", title: "Approval control panel", description: "Sign in, inspect demo requests, approve or reject them.", login_required: true },
  { url: "/store", title: "Shopping store", description: "Search products, inspect variants, manage a cart and place simulated orders.", login_required: false },
];
const pagePaths = agentPages.map((page) => page.url);
const discoveryResponse = createDiscovery({ title: "Agent Interface Demo", pages: agentPages });

/** Paths this application handles besides `/__aim/*` and discovery: page manifests and the demo's `/app/*` login API. */
export function isApplicationPath(path: string) {
  return path.startsWith("/app/") || pagePaths.some((page) => path === `${page}.toon` || path === `${page}.json`);
}

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > 65536) throw new Error("Request body too large");
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected an object body");
  return value as Record<string, unknown>;
}

export function createApplication(storage: Storage, waitMs = 8000) {
  const guestBridge = createBridge(storage, waitMs, guestActions, "/control-panel", pagePaths);
  const signedInBridge = createBridge(storage, waitMs, authenticatedActions, "/control-panel", pagePaths);
  const storeBridge = createBridge(storage, waitMs, storeActions, "/store", pagePaths);

  return async (request: Request): Promise<Response> => {
    const discovery = discoveryResponse(request);
    if (discovery) return discovery;
    const url = new URL(request.url);
    let token: string | undefined;
    try { token = sessionToken(request); }
    catch { return json({ ok: false, error: "Invalid session token" }, 401); }
    if (request.method === "POST") {
      if (request.headers.get("origin") && request.headers.get("origin") !== url.origin) return json({ ok: false, error: "Cross-origin writes are not allowed" }, 403);
      if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ ok: false, error: "Content-Type must be application/json" }, 415);
    }
    if (["/store.toon", "/store.json"].includes(url.pathname)) return storeBridge(request);
    let incomingSnapshot: RegistrySnapshot | undefined;
    if (request.method === "POST" && ["/__aim/sync", "/__aim/invoke-result"].includes(url.pathname)) {
      try {
        const body = await readBody(request.clone());
        incomingSnapshot = (url.pathname === "/__aim/sync" ? body : body.snapshot) as RegistrySnapshot | undefined;
      } catch { return json({ ok: false, error: "Invalid JSON body" }, 400); }
    }
    const savedSnapshot = token ? await storage.get(`snapshot:${token}`) : null;
    const activePage = incomingSnapshot?.page ?? (savedSnapshot ? (JSON.parse(savedSnapshot) as RegistrySnapshot).page : undefined);
    if (url.pathname.startsWith("/__aim/") && activePage === "/store") {
      if (incomingSnapshot && (!Array.isArray(incomingSnapshot.actions) || incomingSnapshot.actions.some((action) => !storeActions.some((allowed) => allowed.id === action?.id)))) {
        return json({ ok: false, error: "Unknown store action" }, 400);
      }
      if (url.pathname === "/__aim/invoke" && request.method === "POST") {
        let body: Record<string, unknown>;
        try { body = await readBody(request.clone()); }
        catch { return json({ ok: false, error: "Invalid JSON body" }, 400); }
        if (body.actionId !== DISCONNECT_ACTION_ID && !storeActions.some((action) => action.id === body.actionId)) return json({ ok: false, error: "Unknown store action" }, 400);
      }
      if (url.pathname === "/__aim/disconnect" && token) await storage.take(`auth:${token}`);
      return storeBridge(request);
    }
    const sessionExists = Boolean(token && await storage.get(`session:${token}`));
    const authenticated = Boolean(sessionExists && await storage.get(`auth:${token}`));
    const identity = { authenticated, username: authenticated ? "admin" : null, view: authenticated ? "control_panel" : "login" };

    if (url.pathname === "/app/session" && request.method === "GET") return json(identity);
    if (url.pathname === "/app/login" && request.method === "POST") {
      if (!sessionExists) return json({ ok: false, error: "Session expired. Reconnect before logging in." }, 401);
      let credentials: unknown;
      try {
        credentials = await readBody(request);
        validateActionInput(loginAction, credentials);
      } catch { return json({ ok: false, error: "Provide username and password strings" }, 400); }
      const { username, password } = credentials as { username: string; password: string };
      if (username !== "admin" || password !== "12345") return json({ ok: false, error: "Invalid username or password" }, 401);
      await storage.set(`auth:${token}`, "admin", 3600);
      return json({ authenticated: true, username: "admin", view: "control_panel" });
    }
    if (url.pathname === "/app/logout" && request.method === "POST") {
      if (token) {
        await storage.take(`auth:${token}`);
        await storage.take(`snapshot:${token}`);
        await storage.take(`queue:${token}`);
      }
      return json({ authenticated: false, username: null, view: "login" });
    }
    if (url.pathname.startsWith("/app/")) return json({ ok: false, error: "Unknown application endpoint" }, 404);

    if (url.pathname === "/__aim/disconnect" && request.method === "POST" && token) await storage.take(`auth:${token}`);
    if (url.pathname === "/__aim/invoke" && request.method === "POST" && !authenticated) {
      let body: Record<string, unknown>;
      try { body = await readBody(request.clone()); }
      catch { return json({ ok: false, error: "Invalid JSON body" }, 400); }
      if (body.actionId !== "login" && body.actionId !== DISCONNECT_ACTION_ID) return json({ ok: false, error: "Login required", authenticated: false }, 401);
    }

    const filterSnapshot = (snapshot: RegistrySnapshot): RegistrySnapshot => ({
      ...snapshot,
      state: authenticated ? { ...snapshot.state, ...identity } : identity,
      actions: Array.isArray(snapshot.actions) ? snapshot.actions.filter((action) => action?.id === DISCONNECT_ACTION_ID || (authenticated ? action?.id !== "login" : action?.id === "login")) : snapshot.actions,
    });
    if (request.method === "POST" && ["/__aim/sync", "/__aim/invoke-result"].includes(url.pathname)) {
      let body: Record<string, unknown>;
      try { body = await readBody(request); }
      catch { return json({ ok: false, error: "Invalid JSON body" }, 400); }
      if (url.pathname === "/__aim/sync") body = filterSnapshot(body as unknown as RegistrySnapshot) as unknown as Record<string, unknown>;
      else if (body.snapshot && typeof body.snapshot === "object") body.snapshot = filterSnapshot(body.snapshot as RegistrySnapshot);
      request = new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(body) });
    }

    const response = await (authenticated ? signedInBridge : guestBridge)(request);
    if (response.ok && request.method === "GET" && ["/control-panel.toon", "/control-panel.json"].includes(url.pathname)) {
      const text = await response.text();
      const manifest = (url.pathname.endsWith(".toon") ? decode(text) : JSON.parse(text)) as RegistrySnapshot;
      const filtered = filterSnapshot(manifest);
      return new Response(url.pathname.endsWith(".toon") ? encode(filtered) : JSON.stringify(filtered), { status: response.status, headers: response.headers });
    }
    return response;
  };
}
