import { describe, expect, it } from "vitest";
import { validateActionInput, validateActionMeta, type ActionMeta } from "./protocol.ts";

// Mirrors the real approve_request action shape without importing from the
// demo, so this test stays copy-pasteable along with the rest of this folder.
const approveRequestAction: ActionMeta = {
  id: "approve_request",
  description: "Approve a pending request by ID.",
  input_schema: { type: "string", description: "The request ID itself; do not wrap it in an object", minLength: 1 },
  input_example: "req-3",
  consequential: true,
};

describe("validateActionMeta", () => {
  it("accepts a well-formed string-input action whose example matches its own schema", () => {
    expect(() => validateActionMeta(approveRequestAction)).not.toThrow();
  });

  it("rejects an action whose declared example doesn't match its own schema", () => {
    // Catches exactly the bug class this fix targets: metadata and runtime
    // validation drift apart because they weren't generated from one definition.
    const broken: ActionMeta = { ...approveRequestAction, input_example: { requestId: "req-3" } };
    expect(() => validateActionMeta(broken)).toThrow(/expected a string/i);
  });
});

describe("validateActionInput", () => {
  it("accepts a plain string for a string-typed action — the correct call shape", () => {
    expect(() => validateActionInput(approveRequestAction, "req-2")).not.toThrow();
  });

  it("rejects an object wrapping the id — the exact ambiguous call an agent previously made", () => {
    expect(() => validateActionInput(approveRequestAction, { requestId: "req-2" })).toThrow(/expected a string/i);
  });

  it("rejects a string shorter than minLength", () => {
    expect(() => validateActionInput(approveRequestAction, "")).toThrow(/at least 1 characters/i);
  });
});
