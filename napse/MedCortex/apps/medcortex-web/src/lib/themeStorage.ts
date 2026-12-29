import {
  DEFAULT_THEME,
  normalizeTheme,
  type Theme,
} from "./theme";

export type StoredTheme = Theme;
export { DEFAULT_THEME };

export const ACTIVE_THEME_STORAGE_KEY = "cc_theme";

const USER_THEME_STORAGE_PREFIX = "cc_user_theme:";

function getStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readAndMigrateTheme(
  storage: Storage,
  storageKey: string
): StoredTheme | null {
  const storedValue = storage.getItem(storageKey);
  const normalizedTheme = normalizeTheme(storedValue);

  if (normalizedTheme && normalizedTheme !== storedValue) {
    storage.setItem(storageKey, normalizedTheme);
  }

  return normalizedTheme;
}

export function readStoredActiveTheme(): StoredTheme | null {
  const storage = getStorage();
  if (!storage) return null;
  return readAndMigrateTheme(storage, ACTIVE_THEME_STORAGE_KEY);
}

export function writeStoredActiveTheme(theme: StoredTheme) {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(ACTIVE_THEME_STORAGE_KEY, theme);
}

export function readStoredUserTheme(userId: string | null | undefined): StoredTheme | null {
  if (!userId) return null;
  const storage = getStorage();
  if (!storage) return null;
  return readAndMigrateTheme(
    storage,
    `${USER_THEME_STORAGE_PREFIX}${userId}`
  );
}

export function writeStoredUserTheme(
  userId: string | null | undefined,
  theme: StoredTheme | null | undefined
) {
  if (!userId) return;

  const normalizedTheme = normalizeTheme(theme);
  if (!normalizedTheme) return;

  const storage = getStorage();
  if (!storage) return;
  storage.setItem(`${USER_THEME_STORAGE_PREFIX}${userId}`, normalizedTheme);
}
