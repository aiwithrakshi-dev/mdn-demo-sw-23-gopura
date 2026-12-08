/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */

export type StorageScope = "local" | "session";

type MemoryStorage = Map<string, string>;

const memoryStorage: Record<StorageScope, MemoryStorage> = {
  local: new Map(),
  session: new Map(),
};
const blockedStorage = new Map<StorageScope, Storage>();

function getStorage(scope: StorageScope): Storage | null {
  try {
    if (typeof globalThis === "undefined") return null;
    const storage =
      (scope === "session"
        ? globalThis.sessionStorage
        : globalThis.localStorage) ?? null;
    return storage && blockedStorage.get(scope) === storage ? null : storage;
  } catch {
    return null;
  }
}

function rememberBlockedStorage(scope: StorageScope, storage: Storage): void {
  blockedStorage.set(scope, storage);
}

function getMemoryValue(
  scope: StorageScope,
  key: string,
  fallback: string | null
): string | null {
  return memoryStorage[scope].has(key)
    ? (memoryStorage[scope].get(key) ?? fallback)
    : fallback;
}

export function safeStorageGet(
  key: string,
  fallback: string | null = null,
  scope: StorageScope = "local"
): string | null {
  const storage = getStorage(scope);

  if (storage) {
    try {
      const value = storage.getItem(key);
      if (value !== null) {
        memoryStorage[scope].set(key, value);
        return value;
      }
      memoryStorage[scope].delete(key);
      return fallback;
    } catch {
      // Fall through to the in-memory value when a browser blocks reads.
      rememberBlockedStorage(scope, storage);
    }
  }

  return getMemoryValue(scope, key, fallback);
}

export function safeStorageSet(
  key: string,
  value: string,
  scope: StorageScope = "local"
): void {
  const storage = getStorage(scope);

  if (storage) {
    try {
      storage.setItem(key, value);
      memoryStorage[scope].set(key, value);
      return;
    } catch {
      // Keep the value in memory when a browser blocks writes.
      rememberBlockedStorage(scope, storage);
    }
  }

  memoryStorage[scope].set(key, value);
}

export function safeStorageRemove(
  key: string,
  scope: StorageScope = "local"
): void {
  const storage = getStorage(scope);

  if (storage) {
    try {
      storage.removeItem(key);
    } catch {
      // The in-memory fallback is still cleared below.
      rememberBlockedStorage(scope, storage);
    }
  }

  memoryStorage[scope].delete(key);
}
