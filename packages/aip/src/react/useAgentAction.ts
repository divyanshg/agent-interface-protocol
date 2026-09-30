import { useCallback, useEffect, useRef } from "react";
import { registry, type ActionMeta } from "../registry.ts";

export function useAgentAction<TInput = unknown, TOutput = unknown>(
  meta: ActionMeta,
  handler: (input: TInput) => TOutput,
): (input: TInput) => TOutput {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    registry.registerAction(meta, (input) => handlerRef.current(input as TInput));
    return () => registry.unregisterAction(meta.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.id, meta.description, meta.consequential, JSON.stringify(meta.input_schema), JSON.stringify(meta.input_example)]);

  return useCallback((input: TInput) => handlerRef.current(input), []);
}
