import { flushSync } from "react-dom";
import { create } from "zustand";
import { readJsonResponse } from "agent-interface-protocol";

interface Identity {
  authenticated: boolean;
  username: string | null;
}

interface AuthState extends Identity {
  initialized: boolean;
  error: string | null;
}

export interface Credentials {
  username: string;
  password: string;
}

export const useAuthStore = create<AuthState>(() => ({ authenticated: false, username: null, initialized: false, error: null }));

async function request<T = Identity>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(10000),
  });
  return readJsonResponse<T>(response);
}

function applyIdentity(identity: Identity) {
  flushSync(() => useAuthStore.setState({ authenticated: identity.authenticated, username: identity.username, initialized: true, error: null }));
  return identity;
}

export async function refreshSession(): Promise<Identity> {
  return applyIdentity(await request("/app/session"));
}

let initialization: Promise<void> | undefined;

export function initializeSession(): Promise<void> {
  if (!initialization) initialization = (async () => {
    try {
      await request<unknown>("/__aim/session", {});
      await refreshSession();
    } catch (error) {
      initialization = undefined;
      useAuthStore.setState({ error: error instanceof Error ? error.message : String(error) });
    }
  })();
  return initialization;
}

export async function login(credentials: Credentials): Promise<Identity> {
  return applyIdentity(await request("/app/login", credentials));
}

export async function logout(): Promise<Identity> {
  return applyIdentity(await request("/app/logout", {}));
}

export async function requireAuthentication(): Promise<void> {
  const identity = await refreshSession();
  if (!identity.authenticated) throw new Error("Login required");
}
