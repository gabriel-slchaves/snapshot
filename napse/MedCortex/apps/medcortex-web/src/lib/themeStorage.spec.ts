import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ACTIVE_THEME_STORAGE_KEY,
  readStoredActiveTheme,
  readStoredUserTheme,
} from "./themeStorage";

function createMemoryStorage(initialValues: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(initialValues));

  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: key => values.get(key) ?? null,
    key: index => Array.from(values.keys())[index] ?? null,
    removeItem: key => values.delete(key),
    setItem: (key, value) => values.set(key, value),
  };
}

function useStorage(storage: Storage) {
  vi.stubGlobal("window", { localStorage: storage });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("theme storage migration", () => {
  it("rewrites the active legacy preference as forest", () => {
    const storage = createMemoryStorage({
      [ACTIVE_THEME_STORAGE_KEY]: "emerald",
    });
    useStorage(storage);

    expect(readStoredActiveTheme()).toBe("forest");
    expect(storage.getItem(ACTIVE_THEME_STORAGE_KEY)).toBe("forest");
  });

  it("rewrites a user legacy preference as forest", () => {
    const storageKey = "cc_user_theme:user-1";
    const storage = createMemoryStorage({ [storageKey]: "emerald" });
    useStorage(storage);

    expect(readStoredUserTheme("user-1")).toBe("forest");
    expect(storage.getItem(storageKey)).toBe("forest");
  });

  it("does not accept unsupported stored values", () => {
    const storage = createMemoryStorage({
      [ACTIVE_THEME_STORAGE_KEY]: "system",
    });
    useStorage(storage);

    expect(readStoredActiveTheme()).toBeNull();
    expect(storage.getItem(ACTIVE_THEME_STORAGE_KEY)).toBe("system");
  });
});
