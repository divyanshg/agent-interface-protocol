import type { ActionMeta } from "agent-interface-protocol";

export const loginAction: ActionMeta = {
  id: "login",
  description: "Sign in to this demo session. Only needed when state.authenticated is false. Never include credentials in state or logs.",
  input_schema: {
    type: "object",
    description: "Credentials provided by the user",
    properties: {
      username: { type: "string", description: "Username", minLength: 1 },
      password: { type: "string", description: "Password", minLength: 1 },
    },
    required: ["username", "password"],
    additionalProperties: false,
  },
  input_example: { username: "admin", password: "<user-provided-password>" },
  consequential: false,
};

export const logoutAction: ActionMeta = {
  id: "logout",
  description: "Sign out of the current demo session",
  input_schema: { type: "object", description: "No parameters", properties: {}, required: [], additionalProperties: false },
  input_example: {},
  consequential: false,
};

export const approveRequestAction: ActionMeta = {
  id: "approve_request",
  description: "Approve a pending demo request by ID. Amounts are simulated; no money moves.",
  input_schema: {
    type: "string",
    description: "The request ID itself; do not wrap it in an object",
    minLength: 1,
  },
  input_example: "req-3",
  consequential: true,
};

export const rejectRequestAction: ActionMeta = {
  id: "reject_request",
  description: "Reject a pending demo request by ID. Amounts are simulated; no money moves.",
  input_schema: {
    type: "string",
    description: "The request ID itself; do not wrap it in an object",
    minLength: 1,
  },
  input_example: "req-3",
  consequential: true,
};

export const bulkApproveRequestsAction: ActionMeta = {
  id: "bulk_approve_requests",
  description: "Approve multiple pending demo requests in one call. Unknown IDs or IDs that are no longer pending are skipped and reported back, not treated as a fatal error. Amounts are simulated; no money moves.",
  input_schema: {
    type: "string",
    description: "Comma-separated list of pending request IDs; do not wrap it in an object or array",
    minLength: 1,
  },
  input_example: "req-1,req-2",
  consequential: true,
};

export const bulkRejectRequestsAction: ActionMeta = {
  id: "bulk_reject_requests",
  description: "Reject multiple pending demo requests in one call. Unknown IDs or IDs that are no longer pending are skipped and reported back, not treated as a fatal error. Amounts are simulated; no money moves.",
  input_schema: {
    type: "string",
    description: "Comma-separated list of pending request IDs; do not wrap it in an object or array",
    minLength: 1,
  },
  input_example: "req-1,req-2",
  consequential: true,
};

export const testAction: ActionMeta = {
  id: "test_action",
  description: "This is a test action and does nothing",
  input_schema: {
    type: "string",
    description: "A hello message",
    minLength: 1
  },
  input_example: "Hello!",
  consequential: false
}

export const demoActions: readonly ActionMeta[] = [
  approveRequestAction,
  rejectRequestAction,
  bulkApproveRequestsAction,
  bulkRejectRequestsAction,
  testAction,
];
export const guestActions: readonly ActionMeta[] = [loginAction];
export const authenticatedActions: readonly ActionMeta[] = [...demoActions, logoutAction];
