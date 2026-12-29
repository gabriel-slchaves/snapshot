import { describe, expect, it } from "vitest";
import {
  CANONICAL_THEMES,
  DEFAULT_THEME,
  isDarkTheme,
  normalizeTheme,
} from "./theme";

describe("theme policy", () => {
  it("exposes exactly the three canonical themes", () => {
    expect(CANONICAL_THEMES).toEqual(["light", "dark", "forest"]);
    expect(DEFAULT_THEME).toBe("light");
  });

  it("migrates the legacy emerald value to forest", () => {
    expect(normalizeTheme("emerald")).toBe("forest");
  });

  it("rejects unsupported values", () => {
    expect(normalizeTheme("system")).toBeNull();
    expect(normalizeTheme(null)).toBeNull();
  });

  it("classifies dark color schemes", () => {
    expect(isDarkTheme("light")).toBe(false);
    expect(isDarkTheme("dark")).toBe(true);
    expect(isDarkTheme("forest")).toBe(true);
  });
});
