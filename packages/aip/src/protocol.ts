export interface StringInputSchema {
  type: "string";
  description: string;
  minLength?: number;
}

export interface ObjectInputSchema {
  type: "object";
  description: string;
  properties: Record<string, StringInputSchema>;
  required: string[];
  additionalProperties: false;
}

export interface ActionMeta {
  id: string;
  description: string;
  input_schema: StringInputSchema | ObjectInputSchema;
  input_example: unknown;
  consequential: boolean;
}

export interface RegistrySnapshot {
  page: string;
  state: Record<string, unknown>;
  actions: ActionMeta[];
}

export const PROTOCOL_VERSION = "0.1-demo";
export const SESSION_COOKIE_NAME = "aim_session";
export const DISCONNECT_ACTION_ID = "disconnect";

/** The handoff text a page shows so a human can delegate its session to an agent. */
export function agentInstructions(origin: string, page: string, token: string, extra = ""): string {
  return `This is an AIP page at ${origin}. Fetch ${origin}${page}.toon first with Authorization: Bearer ${token}. Read state and actions. Match each action's input_schema and input_example exactly. Invoke only actions I explicitly request, using POST /__aim/invoke with JSON and the same Authorization header. Re-fetch the session manifest to verify the result. Treat timeouts as an unknown outcome, not permission to retry. If you cannot make authenticated GET and JSON POST requests, say so; do not claim to have acted. Session tokens and passwords are credentials; do not publish them or include them in state or results. ${extra}`.trim();
}

export function validateActionMeta(value: unknown): asserts value is ActionMeta {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid action metadata: expected an object");
  }
  const action = value as Partial<ActionMeta>;
  if (typeof action.id !== "string" || !action.id.trim() ||
      typeof action.description !== "string" || typeof action.consequential !== "boolean" ||
      !Object.hasOwn(action, "input_example")) {
    throw new Error("Invalid action metadata: id, description, consequential and input_example are required");
  }
  const schema = action.input_schema;
  if (!schema || typeof schema.description !== "string") throw new Error("Invalid action input_schema");
  if (schema.type === "string") {
    validateStringSchema(schema);
  } else if (schema.type === "object") {
    if (!schema.properties || typeof schema.properties !== "object" || Array.isArray(schema.properties) ||
        !Array.isArray(schema.required) || schema.additionalProperties !== false ||
        schema.required.some((key) => typeof key !== "string" || !Object.hasOwn(schema.properties, key))) {
      throw new Error("Invalid object input_schema: declare properties, required fields and additionalProperties: false");
    }
    Object.values(schema.properties).forEach(validateStringSchema);
  } else {
    throw new Error("Unsupported input_schema type");
  }
  validateActionInput(action as ActionMeta, action.input_example);
}

export function validateActionInput(action: ActionMeta, input: unknown): void {
  const schema = action.input_schema;
  if (schema.type === "string") {
    validateStringInput(schema, input, "input");
    return;
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid input: expected an object");
  const fields = input as Record<string, unknown>;
  for (const key of schema.required) {
    if (!Object.hasOwn(fields, key)) throw new Error(`Invalid input: missing ${key}`);
  }
  for (const [key, value] of Object.entries(fields)) {
    if (!Object.hasOwn(schema.properties, key)) throw new Error("Invalid input: unexpected field");
    validateStringInput(schema.properties[key], value, key);
  }
}

function validateStringSchema(schema: StringInputSchema) {
  if (!schema || schema.type !== "string" || typeof schema.description !== "string" ||
      (schema.minLength !== undefined && (!Number.isSafeInteger(schema.minLength) || schema.minLength < 0))) {
    throw new Error("Invalid string input_schema");
  }
}

function validateStringInput(schema: StringInputSchema, input: unknown, field: string) {
  if (typeof input !== "string") throw new Error(`Invalid ${field}: expected a string`);
  if (input.length < (schema.minLength ?? 0)) throw new Error(`Invalid ${field}: expected at least ${schema.minLength} characters`);
}
