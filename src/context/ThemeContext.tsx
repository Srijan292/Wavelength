import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyTheme,
  loadThemeSettings,
  resolveTheme,
  saveThemeSettings,
  type AccentName,
  type CornerStyle,
  type DensityStyle,
  type GlowStyle,
  type ResolvedTheme,
  type ThemeChoice,
  type ThemeSettings,
} from "../lib/theme";

interface ThemeContextValue {
  theme: ThemeChoice;
  accent: AccentName;
  customColor: string;
  corners: CornerStyle;
  density: DensityStyle;
  glow: GlowStyle;
  /** What `theme` currently looks like: "system" resolved to dark or light. */
  resolved: ResolvedTheme;
  setTheme: (theme: ThemeChoice) => void;
  setAccent: (accent: AccentName) => void;
  setCustomColor: (hex: string) => void;
  setCorners: (corners: CornerStyle) => void;
  setDensity: (density: DensityStyle) => void;
  setGlow: (glow: GlowStyle) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    const loaded = loadThemeSettings();
    applyTheme(loaded);
    return loaded;
  });
  const [resolved, setResolved] = useState<ResolvedTheme>(() =>
    resolveTheme(settings.theme)
  );

  // The <html> attributes are written inside the handlers, not in an effect:
  // child effects (like the spectrum reading the accent color) run before a
  // parent's effect, so they would otherwise see the old colors.
  const update = useCallback((patch: Partial<ThemeSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      setResolved(applyTheme(next));
      saveThemeSettings(next);
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: ThemeChoice) => update({ theme }),
    [update]
  );
  const setAccent = useCallback(
    (accent: AccentName) => update({ accent }),
    [update]
  );
  const setCustomColor = useCallback(
    (customColor: string) => update({ accent: "custom", customColor }),
    [update]
  );
  const setCorners = useCallback(
    (corners: CornerStyle) => update({ corners }),
    [update]
  );
  const setDensity = useCallback(
    (density: DensityStyle) => update({ density }),
    [update]
  );
  const setGlow = useCallback(
    (glow: GlowStyle) => update({ glow }),
    [update]
  );

  // Follow the operating system while "System" is selected.
  useEffect(() => {
    if (settings.theme !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const handleChange = () => setResolved(applyTheme(settings));
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, [settings]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: settings.theme,
      accent: settings.accent,
      customColor: settings.customColor,
      corners: settings.corners,
      density: settings.density,
      glow: settings.glow,
      resolved,
      setTheme,
      setAccent,
      setCustomColor,
      setCorners,
      setDensity,
      setGlow,
    }),
    [
      settings,
      resolved,
      setTheme,
      setAccent,
      setCustomColor,
      setCorners,
      setDensity,
      setGlow,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
