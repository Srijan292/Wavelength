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
  DEFAULT_THEME_SETTINGS,
  applyTheme,
  loadThemeSettings,
  resolveTheme,
  saveThemeSettings,
  type AccentName,
  type CornerStyle,
  type DensityStyle,
  type FontChoice,
  type GlowStyle,
  type ResolvedTheme,
  type ScaleChoice,
  type SpectrumStyle,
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
  font: FontChoice;
  scale: ScaleChoice;
  spectrum: SpectrumStyle;
  /** What `theme` currently looks like: "system" resolved to dark or light. */
  resolved: ResolvedTheme;
  setTheme: (theme: ThemeChoice) => void;
  setAccent: (accent: AccentName) => void;
  setCustomColor: (hex: string) => void;
  setCorners: (corners: CornerStyle) => void;
  setDensity: (density: DensityStyle) => void;
  setGlow: (glow: GlowStyle) => void;
  setFont: (font: FontChoice) => void;
  setScale: (scale: ScaleChoice) => void;
  setSpectrum: (spectrum: SpectrumStyle) => void;
  resetTheme: () => void;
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

  const setTheme = useCallback((theme: ThemeChoice) => update({ theme }), [update]);
  const setAccent = useCallback((accent: AccentName) => update({ accent }), [update]);
  const setCustomColor = useCallback(
    (customColor: string) => update({ accent: "custom", customColor }),
    [update]
  );
  const setCorners = useCallback((corners: CornerStyle) => update({ corners }), [update]);
  const setDensity = useCallback((density: DensityStyle) => update({ density }), [update]);
  const setGlow = useCallback((glow: GlowStyle) => update({ glow }), [update]);
  const setFont = useCallback((font: FontChoice) => update({ font }), [update]);
  const setScale = useCallback((scale: ScaleChoice) => update({ scale }), [update]);
  const setSpectrum = useCallback((spectrum: SpectrumStyle) => update({ spectrum }), [update]);

  const resetTheme = useCallback(() => {
    setResolved(applyTheme(DEFAULT_THEME_SETTINGS));
    setSettings(DEFAULT_THEME_SETTINGS);
    saveThemeSettings(DEFAULT_THEME_SETTINGS);
  }, []);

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
      font: settings.font,
      scale: settings.scale,
      spectrum: settings.spectrum,
      resolved,
      setTheme,
      setAccent,
      setCustomColor,
      setCorners,
      setDensity,
      setGlow,
      setFont,
      setScale,
      setSpectrum,
      resetTheme,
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
      setFont,
      setScale,
      setSpectrum,
      resetTheme,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
