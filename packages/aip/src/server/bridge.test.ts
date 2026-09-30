import { describe, expect, it } from "vitest";
import { createBridge, createDiscovery, createMemoryStorage } from "./index.ts";

const origin = "http://localhost";
const post = (path: string, body: unknown, token?: string) => new Request(origin + path, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body),
});

describe("bridge without an application layer", () => {
  it("serves a manifest for any page and rejects snapshots for unknown pages", async () => {
    const handle = createBridge(createMemoryStorage(), 1000, [], "/todo");
    const { sessionToken } = await (await handle(post("/__aim/session", {}))).json();
    const tabId = crypto.randomUUID();
    const synced = await handle(post("/__aim/sync", { page: "/todo", state: { items: 2 }, actions: [], tabId }, sessionToken));
    expect(synced.status).toBe(200);
    const manifest = await (await handle(new Request(`${origin}/todo.json`, { headers: { Authorization: `Bearer ${sessionToken}` } }))).json();
    expect(manifest).toMatchObject({ protocol: "AIP", page: "/todo", state_scope: "session", state: { items: 2 } });
    expect(manifest.actions.map((action: { id: string }) => action.id)).toEqual(["disconnect"]);
    const wrong = await handle(post("/__aim/sync", { page: "/elsewhere", state: {}, actions: [], tabId }, sessionToken));
    expect(wrong.status).toBe(400);
  });

  it("lists configured pages in discovery", async () => {
    const discover = createDiscovery({ title: "Todo", pages: [{ url: "/todo", title: "Todo list", description: "Manage todos", login_required: false }] });
    const site = await discover(new Request(`${origin}/.well-known/agent-interface`))!.json();
    expect(site.pages[0]).toMatchObject({ url: `${origin}/todo`, manifest: `${origin}/todo.toon` });
    expect(discover(new Request(`${origin}/other`))).toBeUndefined();
  });
});
