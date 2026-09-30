import { create } from "zustand";

export interface ApprovalRequest {
  id: string;
  requester: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  currency: string;
}

export interface BulkOutcome {
  succeeded: string[];
  skipped: { id: string; reason: string }[];
}

interface ApprovalsState {
  requests: ApprovalRequest[];
  approve: (id: string) => void;
  reject: (id: string) => void;
  approveMany: (ids: string[]) => BulkOutcome;
  rejectMany: (ids: string[]) => BulkOutcome;
}

// Random amount between $10 and $5000, rounded to the nearest dollar.
const randomAmount = () => Math.floor(Math.random() * (5000 - 10 + 1)) + 10;

// Random amount between $1,000 and $10,000, used for newly-arriving requests.
const randomNewRequestAmount = () => Math.floor(Math.random() * (10000 - 1000 + 1)) + 1000;

// Random delay between 1s and 15s, used to space out new incoming requests.
const randomDelayMs = () => Math.floor(Math.random() * (15000 - 1000 + 1)) + 1000;

const REQUESTER_NAMES = ["Dave", "Erin", "Frank", "Grace", "Heidi", "Ivan", "Judy", "Mallory"];

let nextRequestId = 4;
const randomRequester = () => REQUESTER_NAMES[Math.floor(Math.random() * REQUESTER_NAMES.length)];

function runBulk(ids: string[], action: (id: string) => void): BulkOutcome {
  const succeeded: string[] = [];
  const skipped: { id: string; reason: string }[] = [];
  for (const id of ids) {
    try {
      action(id);
      succeeded.push(id);
    } catch (error) {
      skipped.push({ id, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return { succeeded, skipped };
}

export const useApprovalsStore = create<ApprovalsState>((set, get) => ({
  requests: [
    { id: "req-1", requester: "Alice", amount: randomAmount(), status: "pending", currency: "USD" },
    { id: "req-2", requester: "Bob", amount: randomAmount(), status: "pending", currency: "USD" },
    { id: "req-3", requester: "Carol", amount: randomAmount(), status: "pending", currency: "USD" },
  ],
  approve: (id) => {
    const request = get().requests.find((entry) => entry.id === id);
    if (!request) throw new Error(`Unknown request: ${id}`);
    if (request.status !== "pending") throw new Error(`Request ${id} is already ${request.status}`);
    set((state) => ({
      requests: state.requests.map((r) => (r.id === id ? { ...r, status: "approved" } : r)),
    }));
  },
  reject: (id) => {
    const request = get().requests.find((entry) => entry.id === id);
    if (!request) throw new Error(`Unknown request: ${id}`);
    if (request.status !== "pending") throw new Error(`Request ${id} is already ${request.status}`);
    set((state) => ({
      requests: state.requests.map((r) => (r.id === id ? { ...r, status: "rejected" } : r)),
    }));
  },
  approveMany: (ids) => runBulk(ids, get().approve),
  rejectMany: (ids) => runBulk(ids, get().reject),
}));

// Periodically add a new incoming request with a random amount ($1k-$10k),
// at a random interval (1-15s), to simulate a live/changing queue.
(function scheduleRandomIncomingRequests() {
  const tick = () => {
    const newRequest: ApprovalRequest = {
      id: `req-${nextRequestId++}`,
      requester: randomRequester(),
      amount: randomNewRequestAmount(),
      status: "pending",
      currency: "USD"
    };
    useApprovalsStore.setState((state) => ({
      requests: [...state.requests, newRequest],
    }));
    setTimeout(tick, randomDelayMs());
  };
  setTimeout(tick, randomDelayMs());
})();
