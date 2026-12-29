import type { Theme } from "@/lib/theme";

export type ThemeOption = {
  accent: string;
  description: string;
  id: Theme;
  name: string;
  swatch: string;
};

export const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    id: "light",
    name: "Claro",
    description: "Leve e clean",
    swatch: "#E9FDF4",
    accent: "#025940",
  },
  {
    id: "dark",
    name: "Escuro",
    description: "Neutro e discreto",
    swatch: "#131318",
    accent: "#23D996",
  },
  {
    id: "forest",
    name: "Verde floresta",
    description: "Clínico e profundo",
    swatch: "#062B1D",
    accent: "#23D996",
  },
] as const;
