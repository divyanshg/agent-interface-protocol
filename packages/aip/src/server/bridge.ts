import { encode } from "@toon-format/toon";
import { DISCONNECT_ACTION_ID, PROTOCOL_VERSION, SESSION_COOKIE_NAME, validateActionInput, validateActionMeta, type ActionMeta, type RegistrySnapshot } from "../protocol.ts";
import type { Storage } from "./storage.ts";

const SESSION_TTL = 3600;
const INVOCATION_TTL = 15;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DISCONNECT_ACTION: ActionMeta = {
  id: DISCONNECT_ACTION_ID,
  description: "Clear this session's bridge state (session, tab claim, queued invocation) so a new session or tab can connect. Call this when a manifest fetch or invoke reports a page or tab conflict.",
  input_schema: { type: "object", description: "No fields.", properties: {}, required: [], additionalProperties: false },
  input_example: {},
  consequential: false,
};

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > 65536) throw new HttpError(413, "Request body exceeds 64 KiB");
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw new HttpError(400, "Expected a JSON object body");
  }
}

export function sessionToken(request: Request): string | undefined {
  const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const cookie = request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`))?.slice(SESSION_COOKIE_NAME.length + 1);
  const token = bearer ?? cookie;
  if (token && !uuidPattern.test(token)) throw new HttpError(401, "Invalid session token");
  return token;
}

function actionsFrom(value: unknown): ActionMeta[] {
  if (!Array.isArray(value)) throw new HttpError(400, "Missing registered actions");
  const ids = new Set<string>();
  return value.map((action: unknown) => {
    try { validateActionMeta(action); }
    catch (error) { throw new HttpError(400, (error as Error).message); }
    if (ids.has(action.id)) throw new HttpError(400, `Duplicate action ID: ${action.id}`);
    ids.add(action.id);
    return action;
  });
}

function snapshotFrom(value: unknown, pages: readonly string[]): RegistrySnapshot {
  if (!value || typeof value !== "object") throw new HttpError(400, "Missing snapshot");
  const snapshot = value as RegistrySnapshot;
  if (!pages.includes(snapshot.page) || !snapshot.state || typeof snapshot.state !== "object" || Array.isArray(snapshot.state)) {
    throw new HttpError(400, "Invalid page snapshot");
  }
  return {
    page: snapshot.page,
    state: snapshot.state,
    actions: actionsFrom(snapshot.actions),
  };
}

/**
 * HTTP handler for one agent-enabled page: its manifest (`<page>.toon` / `.json`) and the `/__aim/*` routes.
 * `pages` lists every AIP page on the site, so a session connected elsewhere gets a clear 409 instead of a 400.
 */
export function createBridge(storage: Storage, waitMs = 8000, publicActions: readonly ActionMeta[] = [], page = "/", pages: readonly string[] = [page]) {
  const publicCatalog = actionsFrom(publicActions);
  const tabKey = (token: string) => `tab:${token}:${page}`;
  const heartbeatKey = (token: string) => `heartbeat:${token}:${page}`;
  const queueKey = (token: string) => `queue:${token}:${page}`;
  async function claimTab(token: string, tabId: unknown) {
    if (typeof tabId !== "string" || !uuidPattern.test(tabId)) throw new HttpError(400, "Invalid tab ID");
    const key = tabKey(token);
    await storage.set(key, tabId, 15, true);
    if (await storage.get(key) !== tabId) {
      throw new HttpError(409, `Another tab controls this session on ${page}. Close it, wait 15 seconds, or invoke the '${DISCONNECT_ACTION_ID}' action to force it free.`);
    }
    await storage.set(key, tabId, 15);
  }
  async function clearSession(token: string) {
    await storage.take(`session:${token}`);
    await storage.take(heartbeatKey(token));
    await storage.take(queueKey(token));
    await storage.take(tabKey(token));
  }

  return async function handle(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      if (request.method === "POST") {
        const origin = request.headers.get("origin");
        if (origin && origin !== url.origin) throw new HttpError(403, "Cross-origin writes are not allowed");
        if (!request.headers.get("content-type")?.startsWith("application/json")) {
          throw new HttpError(415, "Content-Type must be application/json");
        }
      }
      const token = sessionToken(request);
      if (path === "/__aim/session" && request.method === "POST") {
        const sessionId = token && await storage.get(`session:${token}`) ? token : crypto.randomUUID();
        await storage.set(`session:${sessionId}`, "active", SESSION_TTL);
        const response = json({ sessionToken: sessionId, expiresIn: SESSION_TTL });
        response.headers.set("Set-Cookie", `${SESSION_COOKIE_NAME}=${sessionId}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL}${url.protocol === "https:" ? "; Secure" : ""}`);
        return response;
      }
      if ((path === `${page}.toon` || path === `${page}.json`) && request.method === "GET") {
        let snapshot: RegistrySnapshot | null = null;
        if (token) {
          if (!await storage.get(`session:${token}`)) throw new HttpError(401, "Session expired; reconnect the browser");
          const saved = await storage.get(`snapshot:${token}`);
          if (saved) snapshot = JSON.parse(saved) as RegistrySnapshot;
          if (snapshot && snapshot.page !== page) {
            throw new HttpError(409, `This session is connected to ${snapshot.page}, not ${page}. Open ${page} and wait to reconnect, or invoke the '${DISCONNECT_ACTION_ID}' action to force it free.`);
          }
        }
        const live = token ? Boolean(await storage.get(heartbeatKey(token))) : false;
        const actions = [...(snapshot?.actions ?? publicCatalog), DISCONNECT_ACTION];
        const exampleAction = actions[0];
        const manifest = {
          protocol: "AIP",
          version: PROTOCOL_VERSION,
          page,
          sitemap: `${url.origin}/sitemap.toon`,
          state_scope: snapshot ? "session" : "public_schema_only",
          browser_connected: live,
          invoke_url: `${url.origin}/__aim/invoke`,
          invoke_method: "POST",
          invoke_body: { actionId: "<actions[].id>", input: "<value matching input_schema; not a parameter wrapper>" },
          ...(exampleAction ? { invoke_example: { actionId: exampleAction.id, input: exampleAction.input_example } } : {}),
          invoke_requires_session_cookie: SESSION_COOKIE_NAME,
          invoke_authorization_alternative: "Authorization: Bearer <session token>",
          state: snapshot?.state ?? {},
          actions,
        };
        if (path.endsWith(".json")) return json(manifest);
        return new Response(encode(manifest), { headers: {
          "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "Vary": "Cookie, Authorization",
        } });
      }
      if (!path.startsWith("/__aim/")) throw new HttpError(404, "Unknown AIP route");
      if (!token || !await storage.get(`session:${token}`)) throw new HttpError(401, "An active session cookie or Bearer token is required");

      if (path === "/__aim/disconnect" && request.method === "POST") {
        await clearSession(token);
        const response = json({ ok: true });
        response.headers.set("Set-Cookie", `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${url.protocol === "https:" ? "; Secure" : ""}`);
        return response;
      }

      if (path === "/__aim/sync" && request.method === "POST") {
        const body = await readBody(request);
        const snapshot = snapshotFrom(body, pages);
        await claimTab(token, body.tabId);
        await storage.set(`snapshot:${token}`, JSON.stringify(snapshot), SESSION_TTL);
        return json({ ok: true });
      }
      if (path === "/__aim/poll" && request.method === "POST") {
        const body = await readBody(request);
        await claimTab(token, body.tabId);
        await storage.set(heartbeatKey(token), "connected", 15);
        const pending = await storage.take(queueKey(token));
        return json({ invocation: pending ? JSON.parse(pending) : null });
      }
      if (path === "/__aim/invoke" && request.method === "POST") {
        const body = await readBody(request);
        if (typeof body.actionId !== "string" || !body.actionId.trim()) throw new HttpError(400, "A nonempty actionId string is required");
        if (body.actionId === DISCONNECT_ACTION_ID) {
          await clearSession(token);
          return json({ ok: true, invocationId: crypto.randomUUID(), result: { disconnected: true } });
        }
        const saved = await storage.get(`snapshot:${token}`);
        const snapshot = saved ? JSON.parse(saved) as RegistrySnapshot : null;
        if (!snapshot) throw new HttpError(409, "No page snapshot. Open the page and wait for its bridge to connect automatically.");
        const action = snapshot.actions.find((entry) => entry.id === body.actionId);
        if (!action) throw new HttpError(404, "Unknown action: not registered in this session");
        try { validateActionInput(action, body.input); }
        catch (error) { throw new HttpError(400, (error as Error).message); }
        if (!await storage.get(heartbeatKey(token))) throw new HttpError(409, "No connected browser tab. Open the page and wait for automatic connection.");
        const invocationId = crypto.randomUUID();
        const acquired = await storage.set(`busy:${token}`, invocationId, INVOCATION_TTL, true);
        if (!acquired) throw new HttpError(409, "Another action is in flight. Read the manifest before retrying.");
        await storage.set(`owner:${invocationId}`, token, INVOCATION_TTL);
        await storage.set(queueKey(token), JSON.stringify({ invocationId, actionId: body.actionId, input: body.input, expiresAt: Date.now() + waitMs }), INVOCATION_TTL);
        const deadline = Date.now() + waitMs;
        while (Date.now() < deadline) {
          const result = await storage.get(`result:${invocationId}`);
          if (result) {
            const outcome = JSON.parse(result) as { error?: string; result?: unknown };
            await storage.take(`busy:${token}`);
            return json({ ok: !outcome.error, invocationId, ...outcome }, outcome.error ? 422 : 200);
          }
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        return json({ ok: false, invocationId, error: "Timed out; outcome is unknown. Re-read session state before retrying. Do not automatically repeat consequential actions." }, 504);
      }
      if (path === "/__aim/invoke-result" && request.method === "POST") {
        const body = await readBody(request);
        if (typeof body.invocationId !== "string" || !uuidPattern.test(body.invocationId)) throw new HttpError(400, "Invalid invocation ID");
        if (await storage.get(`owner:${body.invocationId}`) !== token) throw new HttpError(403, "Invocation does not belong to this session or has expired");
        const snapshot = snapshotFrom(body.snapshot, pages);
        if (body.error !== undefined && typeof body.error !== "string") throw new HttpError(400, "Invalid error message");
        await storage.set(`snapshot:${token}`, JSON.stringify(snapshot), SESSION_TTL);
        await storage.set(`result:${body.invocationId}`, JSON.stringify({ result: body.result ?? null, ...(body.error ? { error: body.error } : {}) }), INVOCATION_TTL);
        return json({ ok: true });
      }
      throw new HttpError(405, "Unsupported route or method");
    } catch (error) {
      const known = error instanceof HttpError;
      return json({ ok: false, error: known ? error.message : "Agent bridge unavailable. Check server logs." }, known ? error.status : 503);
    }
  };
}
