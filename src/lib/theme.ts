import { readStored, writeStored } from "./storage";

export type ThemeChoice = "system" | "dark" | "light";
export type ResolvedTheme = "dark" | "light";
export type AccentName = "pop" | "cyan" | "coral" | "mint";

export const THEME_CHOICES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

// `darkSwatch` / `lightSwatch` paint the picker; the real tokens live in base.css.
export const ACCENTS: {
  value: AccentName;
  label: string;
  darkSwatch: string;
  lightSwatch: string;
}[] = [
  { value: "pop", label: "Pop", darkSwatch: "#c8ff00", lightSwatch: "#ff4d00" },
  { value: "cyan", label: "Aqua", darkSwatch: "#00e5ff", lightSwatch: "#0088cc" },
  { value: "coral", label: "Coral", darkSwatch: "#ff3d77", lightSwatch: "#e6195c" },
  { value: "mint", label: "Mint", darkSwatch: "#00ff94", lightSwatch: "#009e52" },
];

const isThemeChoice = (v: unknown): v is ThemeChoice =>
  v === "system" || v === "dark" || v === "light";
const isAccent = (v: unknown): v is AccentName =>
  ACCENTS.some((accent) => accent.value === v);

export function resolveTheme(choice: ThemeChoice): ResolvedTheme {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

/** Writes the theme to <html> so the CSS token sets switch immediately. */
export function applyTheme(choice: ThemeChoice, accent: AccentName): ResolvedTheme {
  const resolved = resolveTheme(choice);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.accent = accent;
  return resolved;
}

export function loadThemeSettings(): { theme: ThemeChoice; accent: AccentName } {
  return {
    theme: readStored<ThemeChoice>("theme", "dark", isThemeChoice),
    accent: readStored<AccentName>("accent", "pop", isAccent),
  };
}

export function saveThemeSettings(theme: ThemeChoice, accent: AccentName): void {
  writeStored("theme", theme);
  writeStored("accent", accent);
}
