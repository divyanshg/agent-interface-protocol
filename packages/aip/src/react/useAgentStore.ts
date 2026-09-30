import { useEffect } from "react";
import { registry } from "../registry.ts";

// Minimal structural type for a zustand store hook — avoids depending on zustand
// from within this otherwise dependency-free library folder.
type StoreHook<T> = {
  (): T;
  getState: () => T;
  subscribe: (listener: (state: T) => void) => () => void;
};

export function useAgentStore<T>(useStore: StoreHook<T>, name = "store"): void {
  useEffect(() => {
    registry.setState(name, useStore.getState());
    const unsubscribe = useStore.subscribe((state) => registry.setState(name, state));
    return () => {
      unsubscribe();
      registry.removeState(name);
    };
  }, [useStore, name]);
}
