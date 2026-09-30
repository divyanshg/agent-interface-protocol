export interface Storage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number, onlyIfAbsent?: boolean): Promise<boolean>;
  take(key: string): Promise<string | null>;
}

export function createMemoryStorage(): Storage {
  const entries = new Map<string, { value: string; expires: number }>();
  const read = (key: string) => {
    for (const [entryKey, entry] of entries) {
      if (entry.expires <= Date.now()) entries.delete(entryKey);
    }
    return entries.get(key)?.value ?? null;
  };
  return {
    async get(key) { return read(key); },
    async set(key, value, ttlSeconds, onlyIfAbsent = false) {
      if (onlyIfAbsent && read(key) !== null) return false;
      entries.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
      return true;
    },
    async take(key) {
      const value = read(key);
      entries.delete(key);
      return value;
    },
  };
}
