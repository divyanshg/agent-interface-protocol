import { useState } from "react";
import { useAgentAction, useAgentState, useAgentStore } from "agent-interface-protocol/react";
import { useApprovalsStore, type BulkOutcome } from "./approvalsStore";
import { approveRequestAction, rejectRequestAction, bulkApproveRequestsAction, bulkRejectRequestsAction, testAction, logoutAction } from "./actions";
import { logout, requireAuthentication, useAuthStore } from "./authStore";

function parseIds(raw: string): string[] {
  return raw.split(",").map((id) => id.trim()).filter(Boolean);
}

function summarize(action: "Approved" | "Rejected", { succeeded, skipped }: BulkOutcome): string | null {
  if (skipped.length === 0) return null;
  const skippedList = skipped.map((entry) => `${entry.id} (${entry.reason})`).join(", ");
  return `${action} ${succeeded.length}; skipped: ${skippedList}`;
}

export function ControlPanel() {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const username = useAuthStore((state) => state.username);
  useAgentState("maintenance_mode", maintenanceMode);
  useAgentState("auto_approve", autoApprove);

  useAgentStore(useApprovalsStore, "approvals");
  const requests = useApprovalsStore((s) => s.requests);
  const approve = useApprovalsStore((s) => s.approve);
  const reject = useApprovalsStore((s) => s.reject)
  const approveMany = useApprovalsStore((s) => s.approveMany);
  const rejectMany = useApprovalsStore((s) => s.rejectMany);

  const approveRequest = useAgentAction<string>(
    approveRequestAction,
    async (requestId) => {
      await requireAuthentication();
      approve(requestId);
      return { requestId, status: "approved" };
    },
  );

  const rejectRequest = useAgentAction<string>(
    rejectRequestAction,
    async (requestId) => {
      await requireAuthentication();
      reject(requestId);
      return { requestId, status: "rejected" };
    },
  );

  const approveRequests = useAgentAction<string, Promise<BulkOutcome>>(
    bulkApproveRequestsAction,
    async (rawIds) => {
      await requireAuthentication();
      return approveMany(parseIds(rawIds));
    },
  );

  const rejectRequests = useAgentAction<string, Promise<BulkOutcome>>(
    bulkRejectRequestsAction,
    async (rawIds) => {
      await requireAuthentication();
      return rejectMany(parseIds(rawIds));
    },
  );

  useAgentAction<string>(testAction, async (msg) => { await requireAuthentication(); alert(msg); });
  const logoutWithAgent = useAgentAction<Record<string, never>>(logoutAction, logout);

  async function run(action: () => unknown) {
    setError("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
  }

  function toggleSelected(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]));
  }

  async function runBulkAction(action: "Approved" | "Rejected", invoke: (ids: string) => Promise<BulkOutcome>) {
    await run(async () => {
      const outcome = await invoke(selected.join(","));
      setSelected([]);
      const summary = summarize(action, outcome);
      if (summary) throw new Error(summary);
    });
  }

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 480, margin: "2rem auto" }}>
      <h1>Control Panel</h1>
      <p>Sandbox demo only. Approvals do not move real money.</p>
      <p>Signed in as {username}. <button onClick={() => void run(() => logoutWithAgent({}))}>Sign out</button></p>
      {error && <p role="alert">{error}</p>}

      <label style={{ display: "block", marginBottom: 8 }}>
        <input
          type="checkbox"
          checked={maintenanceMode}
          onChange={(e) => setMaintenanceMode(e.target.checked)}
        />{" "}
        Maintenance mode
      </label>

      <label style={{ display: "block", marginBottom: 24 }}>
        <input
          type="checkbox"
          checked={autoApprove}
          onChange={(e) => setAutoApprove(e.target.checked)}
        />{" "}
        Auto-approve
      </label>

      <h2>Pending approvals</h2>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <button disabled={selected.length === 0} onClick={() => void runBulkAction("Approved", approveRequests)}>
          Approve selected ({selected.length})
        </button>
        <button disabled={selected.length === 0} onClick={() => void runBulkAction("Rejected", rejectRequests)}>
          Reject selected ({selected.length})
        </button>
      </div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {requests.map((r) => (
          <li
            key={r.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px solid #ddd",
            }}
          >
            <input
              type="checkbox"
              disabled={r.status !== "pending"}
              checked={selected.includes(r.id)}
              onChange={() => toggleSelected(r.id)}
              aria-label={`Select ${r.requester}'s request`}
            />
            <span style={{ flex: 1 }}>
              {r.requester} — ${r.amount} ({r.status})
            </span>
            <button disabled={r.status !== "pending"} onClick={() => void run(() => approveRequest(r.id))}>
              {r.status == "pending" ? "Approve" : r.status == "rejected" ? "Rejected" :"Approved"}
            </button>
            {r.status === "pending" && <button onClick={() => void run(() => rejectRequest(r.id))}>
              Reject
            </button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
