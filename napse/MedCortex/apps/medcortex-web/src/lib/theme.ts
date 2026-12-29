export const CANONICAL_THEMES = ["light", "dark", "forest"] as const;

export type Theme = (typeof CANONICAL_THEMES)[number];

export const DEFAULT_THEME: Theme = "light";

const LEGACY_THEME_MIGRATIONS: Readonly<Record<string, Theme>> = {
  emerald: "forest",
};

export function normalizeTheme(value: unknown): Theme | null {
  if (typeof value !== "string") return null;

  if ((CANONICAL_THEMES as readonly string[]).includes(value)) {
    return value as Theme;
  }

  return LEGACY_THEME_MIGRATIONS[value] ?? null;
}

export function isDarkTheme(theme: Theme) {
  return theme === "dark" || theme === "forest";
}
