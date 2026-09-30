import { useEffect } from "react";
import { registry } from "../registry.ts";

export function useAgentState(key: string, value: unknown): void {
  useEffect(() => {
    registry.setState(key, value);
    return () => registry.removeState(key);
  }, [key, value]);
}
