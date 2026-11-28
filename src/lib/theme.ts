import { readStored, writeStored } from "./storage";

export type ThemeChoice = "system" | "dark" | "light";
export type ResolvedTheme = "dark" | "light";
export type AccentName =
  | "violet"
  | "emerald"
  | "cyan"
  | "coral"
  | "amber"
  | "pop"
  | "custom";
export type CornerStyle = "sharp" | "balanced" | "rounded";
export type DensityStyle = "comfortable" | "compact";
export type GlowStyle = "subtle" | "vibrant" | "off";
export type FontChoice = "sans" | "system" | "mono";
export type ScaleChoice = "sm" | "md" | "lg";
export type SpectrumStyle = "bars" | "mirror" | "off";

export interface ThemeSettings {
  theme: ThemeChoice;
  accent: AccentName;
  customColor: string;
  corners: CornerStyle;
  density: DensityStyle;
  glow: GlowStyle;
  font: FontChoice;
  scale: ScaleChoice;
  spectrum: SpectrumStyle;
}

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  theme: "dark",
  accent: "violet",
  customColor: "#8b5cf6",
  corners: "balanced",
  density: "comfortable",
  glow: "subtle",
  font: "sans",
  scale: "md",
  spectrum: "bars",
};

export const THEME_CHOICES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

// `darkSwatch` / `lightSwatch` paint the picker; the real tokens live in base.css.
export const ACCENTS: {
  value: Exclude<AccentName, "custom">;
  label: string;
  darkSwatch: string;
  lightSwatch: string;
}[] = [
  { value: "violet", label: "Violet", darkSwatch: "#8b5cf6", lightSwatch: "#6d28d9" },
  { value: "emerald", label: "Emerald", darkSwatch: "#10b981", lightSwatch: "#059669" },
  { value: "cyan", label: "Aqua", darkSwatch: "#06b6d4", lightSwatch: "#0284c7" },
  { value: "coral", label: "Coral", darkSwatch: "#f43f5e", lightSwatch: "#e11d48" },
  { value: "amber", label: "Amber", darkSwatch: "#f59e0b", lightSwatch: "#d97706" },
  { value: "pop", label: "Acid", darkSwatch: "#c8ff00", lightSwatch: "#ff4d00" },
];

export const CORNER_CHOICES: { value: CornerStyle; label: string }[] = [
  { value: "sharp", label: "Sharp" },
  { value: "balanced", label: "Balanced" },
  { value: "rounded", label: "Rounded" },
];

export const DENSITY_CHOICES: { value: DensityStyle; label: string }[] = [
  { value: "comfortable", label: "Comfy" },
  { value: "compact", label: "Compact" },
];

export const GLOW_CHOICES: { value: GlowStyle; label: string }[] = [
  { value: "subtle", label: "Subtle" },
  { value: "vibrant", label: "Vibrant" },
  { value: "off", label: "Off" },
];

export const FONT_CHOICES: { value: FontChoice; label: string }[] = [
  { value: "sans", label: "IBM Plex" },
  { value: "system", label: "System" },
  { value: "mono", label: "Mono" },
];

export const SCALE_CHOICES: { value: ScaleChoice; label: string }[] = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Default" },
  { value: "lg", label: "Large" },
];

export const SPECTRUM_CHOICES: { value: SpectrumStyle; label: string }[] = [
  { value: "bars", label: "Bars" },
  { value: "mirror", label: "Mirrored" },
  { value: "off", label: "Hidden" },
];

const isThemeChoice = (v: unknown): v is ThemeChoice =>
  v === "system" || v === "dark" || v === "light";
const isAccent = (v: unknown): v is AccentName =>
  v === "custom" || ACCENTS.some((accent) => accent.value === v);
const isHexColor = (v: unknown): v is string =>
  typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
const isCornerStyle = (v: unknown): v is CornerStyle =>
  v === "sharp" || v === "balanced" || v === "rounded";
const isDensityStyle = (v: unknown): v is DensityStyle =>
  v === "comfortable" || v === "compact";
const isGlowStyle = (v: unknown): v is GlowStyle =>
  v === "subtle" || v === "vibrant" || v === "off";
const isFontChoice = (v: unknown): v is FontChoice =>
  v === "sans" || v === "system" || v === "mono";
const isScaleChoice = (v: unknown): v is ScaleChoice =>
  v === "sm" || v === "md" || v === "lg";
const isSpectrumStyle = (v: unknown): v is SpectrumStyle =>
  v === "bars" || v === "mirror" || v === "off";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

const CUSTOM_VAR_KEYS = [
  "--accent",
  "--accent-2",
  "--accent-strong",
  "--accent-text",
  "--on-accent",
  "--accent-glow",
  "--bg-glow-1",
  "--bg-glow-2",
] as const;

function applyCustomAccentVars(hex: string, resolved: ResolvedTheme): void {
  const root = document.documentElement;
  const rgb = hexToRgb(hex);
  const [r, g, b] = rgb;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  const partner: [number, number, number] = [
    Math.min(255, Math.round(g * 0.55 + 90)),
    Math.min(255, Math.round(b * 0.65 + 80)),
    Math.min(255, Math.round(r * 0.55 + 110)),
  ];
  const accent2 = rgbToHex(...mixRgb(rgb, partner, 0.45));
  const strong = rgbToHex(
    ...mixRgb(rgb, resolved === "dark" ? [255, 255, 255] : [0, 0, 0], 0.2)
  );
  const textTint = rgbToHex(
    ...mixRgb(rgb, resolved === "dark" ? [255, 255, 255] : [0, 0, 0], 0.25)
  );

  root.style.setProperty("--accent", hex);
  root.style.setProperty("--accent-2", accent2);
  root.style.setProperty("--accent-strong", strong);
  root.style.setProperty("--accent-text", textTint);
  root.style.setProperty("--on-accent", luminance > 0.6 ? "#09090d" : "#ffffff");
  root.style.setProperty("--accent-glow", `rgba(${r}, ${g}, ${b}, 0.30)`);
  root.style.setProperty("--bg-glow-1", `rgba(${r}, ${g}, ${b}, 0.11)`);
  root.style.setProperty(
    "--bg-glow-2",
    `rgba(${Math.round(partner[0])}, ${Math.round(partner[1])}, ${Math.round(partner[2])}, 0.09)`
  );
}

function clearCustomAccentVars(): void {
  const root = document.documentElement;
  for (const key of CUSTOM_VAR_KEYS) {
    root.style.removeProperty(key);
  }
}

export function resolveTheme(choice: ThemeChoice): ResolvedTheme {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

/** Writes the theme to <html> so the CSS token sets switch immediately. */
export function applyTheme(settings: ThemeSettings): ResolvedTheme {
  const resolved = resolveTheme(settings.theme);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.accent = settings.accent;
  root.dataset.corners = settings.corners;
  root.dataset.density = settings.density;
  root.dataset.glow = settings.glow;
  root.dataset.font = settings.font;
  root.dataset.scale = settings.scale;

  if (settings.accent === "custom") {
    applyCustomAccentVars(settings.customColor, resolved);
  } else {
    clearCustomAccentVars();
  }
  return resolved;
}

export function loadThemeSettings(): ThemeSettings {
  return {
    theme: readStored<ThemeChoice>("theme", DEFAULT_THEME_SETTINGS.theme, isThemeChoice),
    accent: readStored<AccentName>("accent", DEFAULT_THEME_SETTINGS.accent, isAccent),
    customColor: readStored<string>("customColor", DEFAULT_THEME_SETTINGS.customColor, isHexColor),
    corners: readStored<CornerStyle>("corners", DEFAULT_THEME_SETTINGS.corners, isCornerStyle),
    density: readStored<DensityStyle>("density", DEFAULT_THEME_SETTINGS.density, isDensityStyle),
    glow: readStored<GlowStyle>("glow", DEFAULT_THEME_SETTINGS.glow, isGlowStyle),
    font: readStored<FontChoice>("font", DEFAULT_THEME_SETTINGS.font, isFontChoice),
    scale: readStored<ScaleChoice>("scale", DEFAULT_THEME_SETTINGS.scale, isScaleChoice),
    spectrum: readStored<SpectrumStyle>("spectrum", DEFAULT_THEME_SETTINGS.spectrum, isSpectrumStyle),
  };
}

export function saveThemeSettings(settings: ThemeSettings): void {
  writeStored("theme", settings.theme);
  writeStored("accent", settings.accent);
  writeStored("customColor", settings.customColor);
  writeStored("corners", settings.corners);
  writeStored("density", settings.density);
  writeStored("glow", settings.glow);
  writeStored("font", settings.font);
  writeStored("scale", settings.scale);
  writeStored("spectrum", settings.spectrum);
}
