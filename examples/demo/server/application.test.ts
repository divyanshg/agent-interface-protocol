import { decode } from "@toon-format/toon";
import { describe, expect, it } from "vitest";
import { createApplication } from "./application.ts";
import { createMemoryStorage } from "agent-interface-protocol/server";
import { approveRequestAction } from "../src/demo/actions.ts";
import { searchProductsAction } from "../src/store/actions.ts";
import type { RegistrySnapshot } from "agent-interface-protocol";

function req(path: string, init: { method?: string; token?: string; body?: unknown } = {}): Request {
  const headers = new Headers();
  if (init.token) headers.set("authorization", `Bearer ${init.token}`);
  if (init.body !== undefined) headers.set("content-type", "application/json");
  return new Request(`http://localhost${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}

async function readJson(response: Response) {
  return JSON.parse(await response.text()) as Record<string, unknown>;
}

async function signedInSession(handle: (request: Request) => Promise<Response>) {
  const { sessionToken } = await readJson(await handle(req("/__aim/session", { method: "POST", body: {} })));
  const login = await handle(req("/app/login", {
    method: "POST",
    token: sessionToken as string,
    body: { username: "admin", password: "12345" },
  }));
  expect(login.status).toBe(200);
  return sessionToken as string;
}

function requestsSnapshot(requests: { id: string; status: string }[]): RegistrySnapshot {
  return {
    page: "/control-panel",
    state: { approvals: { requests: requests.map((r) => ({ requester: "Alice", amount: 250, currency: "USD", ...r })) } },
    actions: [approveRequestAction],
  };
}

describe("approve_request: manifest + validation", () => {
  it("documents an unambiguous string payload in the manifest", async () => {
    const handle = createApplication(createMemoryStorage(), 2000);
    const token = await signedInSession(handle);
    const tabId = crypto.randomUUID();
    await handle(req("/__aim/sync", { method: "POST", token, body: { ...requestsSnapshot([{ id: "req-1", status: "pending" }]), tabId } }));

    const manifestResponse = await handle(req("/control-panel.toon", { token }));
    expect(manifestResponse.status).toBe(200);
    const manifest = decode(await manifestResponse.text()) as Record<string, unknown>;

    const action = (manifest.actions as Record<string, unknown>[]).find((a) => a.id === "approve_request")!;
    expect((action.input_schema as { type: string }).type).toBe("string");

    // The concrete example in the manifest must be a bare string, not an
    // object wrapper — this is the exact ambiguity the bug report hit.
    const example = manifest.invoke_example as { actionId: string; input: unknown };
    expect(example.actionId).toBe("approve_request");
    expect(typeof example.input).toBe("string");
  });

  it("rejects an object-shaped input before touching state", async () => {
    const handle = createApplication(createMemoryStorage(), 2000);
    const token = await signedInSession(handle);
    const tabId = crypto.randomUUID();
    await handle(req("/__aim/sync", { method: "POST", token, body: { ...requestsSnapshot([{ id: "req-1", status: "pending" }]), tabId } }));

    // The malformed call an agent previously sent, which used to succeed silently.
    const invokeResponse = await handle(req("/__aim/invoke", {
      method: "POST",
      token,
      body: { actionId: "approve_request", input: { requestId: "req-1" } },
    }));
    const outcome = await readJson(invokeResponse);
    expect(invokeResponse.status).toBe(400);
    expect(outcome.ok).toBe(false);
    expect(String(outcome.error)).toMatch(/expected a string/i);

    const manifestResponse = await handle(req("/control-panel.toon", { token }));
    const manifest = decode(await manifestResponse.text()) as { state: { approvals: { requests: { id: string; status: string }[] } } };
    expect(manifest.state.approvals.requests.find((r) => r.id === "req-1")?.status).toBe("pending");
  });

  it("approves the requested record when given the correct string input", async () => {
    const handle = createApplication(createMemoryStorage(), 2000);
    const token = await signedInSession(handle);
    const tabId = crypto.randomUUID();
    await handle(req("/__aim/sync", { method: "POST", token, body: { ...requestsSnapshot([{ id: "req-1", status: "pending" }]), tabId } }));
    await handle(req("/__aim/poll", { method: "POST", token, body: { tabId } })); // establishes the "connected tab" heartbeat

    const invokePromise = handle(req("/__aim/invoke", {
      method: "POST",
      token,
      body: { actionId: "approve_request", input: "req-1" },
    }));

    // Simulate the browser tab: dequeue the pending invocation via poll...
    let invocation: { invocationId: string; actionId: string; input: unknown } | null = null;
    for (let attempt = 0; attempt < 10 && !invocation; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      const poll = await readJson(await handle(req("/__aim/poll", { method: "POST", token, body: { tabId } })));
      invocation = poll.invocation as typeof invocation;
    }
    expect(invocation).not.toBeNull();
    expect(invocation!.actionId).toBe("approve_request");
    expect(invocation!.input).toBe("req-1");

    // ...run the real handler equivalent, and report the result + new state back.
    await handle(req("/__aim/invoke-result", {
      method: "POST",
      token,
      body: {
        invocationId: invocation!.invocationId,
        result: { requestId: "req-1", status: "approved" },
        snapshot: requestsSnapshot([{ id: "req-1", status: "approved" }]),
      },
    }));

    const invokeResponse = await invokePromise;
    const outcome = await readJson(invokeResponse);
    expect(invokeResponse.status).toBe(200);
    expect(outcome.ok).toBe(true);
    expect(outcome.result).toEqual({ requestId: "req-1", status: "approved" });

    const manifestResponse = await handle(req("/control-panel.toon", { token }));
    const manifest = decode(await manifestResponse.text()) as { state: { approvals: { requests: { id: string; status: string }[] } } };
    expect(manifest.state.approvals.requests.find((r) => r.id === "req-1")?.status).toBe("approved");
  });
});

describe("session recovery: disconnect action + page-scoped tab claims", () => {
  it("a live tab on one page does not block a fresh tab on another page under the same session", async () => {
    const handle = createApplication(createMemoryStorage(), 2000);
    const { sessionToken: token } = await readJson(await handle(req("/__aim/session", { method: "POST", body: {} })));
    const controlPanelTab = crypto.randomUUID();
    const storeTab = crypto.randomUUID();

    const controlPanelSync = await handle(req("/__aim/sync", {
      method: "POST", token: token as string,
      body: { page: "/control-panel", state: {}, actions: [], tabId: controlPanelTab },
    }));
    expect((await readJson(controlPanelSync)).ok).toBe(true);
    await handle(req("/__aim/poll", { method: "POST", token: token as string, body: { tabId: controlPanelTab } }));

    // Previously this 409'd with "Another tab controls this session" because the tab
    // claim was keyed only by token, not by page.
    const storeSync = await handle(req("/__aim/sync", {
      method: "POST", token: token as string,
      body: { page: "/store", state: {}, actions: [searchProductsAction], tabId: storeTab },
    }));
    expect((await readJson(storeSync)).ok).toBe(true);

    const storeManifest = await handle(req("/store.toon", { token: token as string }));
    expect(storeManifest.status).toBe(200);
  });

  it("the disconnect action is discoverable in the manifest and clears a stuck tab claim", async () => {
    const handle = createApplication(createMemoryStorage(), 2000);
    const { sessionToken: token } = await readJson(await handle(req("/__aim/session", { method: "POST", body: {} })));
    const firstTab = crypto.randomUUID();
    const secondTab = crypto.randomUUID();

    await handle(req("/__aim/sync", {
      method: "POST", token: token as string,
      body: { page: "/store", state: {}, actions: [searchProductsAction], tabId: firstTab },
    }));

    const manifest = decode(await (await handle(req("/store.toon", { token: token as string }))).text()) as { actions: { id: string }[] };
    expect(manifest.actions.some((a) => a.id === "disconnect")).toBe(true);

    const blockedSync = await handle(req("/__aim/sync", {
      method: "POST", token: token as string,
      body: { page: "/store", state: {}, actions: [searchProductsAction], tabId: secondTab },
    }));
    expect(blockedSync.status).toBe(409);
    expect(String((await readJson(blockedSync)).error)).toMatch(/another tab/i);

    // Without disconnecting, re-requesting a session just hands back the same, still-blocked token.
    const resession = await readJson(await handle(req("/__aim/session", { method: "POST", token: token as string, body: {} })));
    expect(resession.sessionToken).toBe(token);

    const disconnect = await handle(req("/__aim/invoke", {
      method: "POST", token: token as string,
      body: { actionId: "disconnect", input: {} },
    }));
    expect((await readJson(disconnect)).ok).toBe(true);

    // disconnect kills the session outright, so recovery means getting a fresh token...
    const { sessionToken: newToken } = await readJson(await handle(req("/__aim/session", { method: "POST", token: token as string, body: {} })));
    expect(newToken).not.toBe(token);

    // ...which connects immediately, since it never held a claim on /store.
    const retrySync = await handle(req("/__aim/sync", {
      method: "POST", token: newToken as string,
      body: { page: "/store", state: {}, actions: [searchProductsAction], tabId: secondTab },
    }));
    expect((await readJson(retrySync)).ok).toBe(true);
  });
});
