/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { afterEach, describe, expect, it, vi } from "vitest";
import { safeStorageGet, safeStorageRemove, safeStorageSet } from "./storage";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      values.delete(key);
    }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("safe Web Storage", () => {
  it("uses normal local storage access", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    expect(safeStorageGet("normal-value")).toBeNull();
    safeStorageSet("normal-value", "stored");
    expect(safeStorageGet("normal-value")).toBe("stored");
    safeStorageRemove("normal-value");
    expect(safeStorageGet("normal-value")).toBeNull();
    expect(storage.getItem).toHaveBeenCalled();
    expect(storage.setItem).toHaveBeenCalledWith("normal-value", "stored");
    expect(storage.removeItem).toHaveBeenCalledWith("normal-value");
  });

  it("returns the default and never throws when reads are blocked", () => {
    vi.stubGlobal("localStorage", {
      getItem: vi.fn(() => {
        throw new Error("blocked read");
      }),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });

    expect(() => safeStorageGet("blocked-read", "fallback")).not.toThrow();
    expect(safeStorageGet("blocked-read", "fallback")).toBe("fallback");
  });

  it("keeps values in memory when writes are blocked", () => {
    const storage = createStorage();
    storage.setItem.mockImplementation(() => {
      throw new Error("blocked write");
    });
    vi.stubGlobal("localStorage", storage);

    expect(() => safeStorageSet("blocked-write", "memory")).not.toThrow();
    expect(safeStorageGet("blocked-write", "fallback")).toBe("memory");
  });

  it("never throws when removes are blocked", () => {
    const storage = createStorage();
    storage.removeItem.mockImplementation(() => {
      throw new Error("blocked remove");
    });
    vi.stubGlobal("localStorage", storage);

    expect(() => safeStorageRemove("blocked-remove")).not.toThrow();
  });

  it("uses the fallback without browser globals during SSR", () => {
    vi.stubGlobal("localStorage", undefined);
    vi.stubGlobal("sessionStorage", undefined);

    expect(safeStorageGet("ssr-value", "default")).toBe("default");
    safeStorageSet("ssr-value", "memory");
    expect(safeStorageGet("ssr-value")).toBe("memory");
    expect(() => safeStorageRemove("ssr-value")).not.toThrow();
    expect(safeStorageGet("ssr-value", "default")).toBe("default");
  });

  it("keeps session storage separate from local storage", () => {
    const localStorage = createStorage();
    const sessionStorage = createStorage();
    vi.stubGlobal("localStorage", localStorage);
    vi.stubGlobal("sessionStorage", sessionStorage);

    safeStorageSet("scoped-value", "local");
    safeStorageSet("scoped-value", "session", "session");

    expect(safeStorageGet("scoped-value")).toBe("local");
    expect(safeStorageGet("scoped-value", null, "session")).toBe("session");
    expect(localStorage.setItem).toHaveBeenCalledWith("scoped-value", "local");
    expect(sessionStorage.setItem).toHaveBeenCalledWith(
      "scoped-value",
      "session"
    );
  });
});
