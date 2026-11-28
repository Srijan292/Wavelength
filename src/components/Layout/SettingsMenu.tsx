import { useEffect, useId, useRef, useState } from "react";
import { usePlayer } from "../../context/PlayerContext";
import { useTheme } from "../../context/ThemeContext";
import {
  ACCENTS,
  CORNER_CHOICES,
  DENSITY_CHOICES,
  GLOW_CHOICES,
  THEME_CHOICES,
} from "../../lib/theme";
import { ContrastIcon } from "../icons";

const SLEEP_OPTIONS: { minutes: number | null; label: string }[] = [
  { minutes: null, label: "Off" },
  { minutes: 15, label: "15 min" },
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "1 hour" },
];

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Space", action: "Play or pause" },
  { keys: "← →", action: "Back or forward 5 seconds" },
  { keys: "M", action: "Mute or unmute" },
  { keys: "/", action: "Search your library" },
  { keys: "Esc", action: "Close a panel" },
];

export function SettingsMenu() {
  const {
    theme,
    accent,
    customColor,
    corners,
    density,
    glow,
    resolved,
    setTheme,
    setAccent,
    setCustomColor,
    setCorners,
    setDensity,
    setGlow,
  } = useTheme();
  const { sleepAt, setSleepTimer } = usePlayer();
  const [open, setOpen] = useState(false);
  const [sleepChoice, setSleepChoice] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="settings" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={open ? "btn-icon btn-icon--toggled" : "btn-icon"}
        onClick={() => setOpen((value) => !value)}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={panelId}
      >
        <ContrastIcon />
      </button>

      {open && (
        <div className="settings__panel" id={panelId} role="dialog" aria-label="Settings">
          <section className="settings__section">
            <h3>Theme</h3>
            <div className="segmented" role="radiogroup" aria-label="Theme">
              {THEME_CHOICES.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  role="radio"
                  aria-checked={theme === choice.value}
                  className={theme === choice.value ? "segmented__item segmented__item--on" : "segmented__item"}
                  onClick={() => setTheme(choice.value)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </section>

          <section className="settings__section">
            <h3>Accent color</h3>
            <div className="swatches" role="radiogroup" aria-label="Accent color">
              {ACCENTS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={accent === option.value}
                  aria-label={option.label}
                  title={option.label}
                  className={accent === option.value ? "swatch swatch--on" : "swatch"}
                  style={{ backgroundColor: resolved === "dark" ? option.darkSwatch : option.lightSwatch }}
                  onClick={() => setAccent(option.value)}
                />
              ))}
              <label
                className={accent === "custom" ? "swatch swatch--custom swatch--on" : "swatch swatch--custom"}
                title="Custom color"
                style={{ backgroundColor: accent === "custom" ? customColor : undefined }}
              >
                <input
                  type="color"
                  value={customColor}
                  aria-label="Pick custom accent color"
                  onChange={(e) => setCustomColor(e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="settings__section">
            <h3>Corners</h3>
            <div className="segmented" role="radiogroup" aria-label="Corner style">
              {CORNER_CHOICES.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  role="radio"
                  aria-checked={corners === choice.value}
                  className={corners === choice.value ? "segmented__item segmented__item--on" : "segmented__item"}
                  onClick={() => setCorners(choice.value)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </section>

          <section className="settings__section settings__row-split">
            <div>
              <h3>Density</h3>
              <div className="segmented" role="radiogroup" aria-label="List density">
                {DENSITY_CHOICES.map((choice) => (
                  <button
                    key={choice.value}
                    type="button"
                    role="radio"
                    aria-checked={density === choice.value}
                    className={density === choice.value ? "segmented__item segmented__item--on" : "segmented__item"}
                    onClick={() => setDensity(choice.value)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3>Glow</h3>
              <div className="segmented" role="radiogroup" aria-label="Ambient glow">
                {GLOW_CHOICES.map((choice) => (
                  <button
                    key={choice.value}
                    type="button"
                    role="radio"
                    aria-checked={glow === choice.value}
                    className={glow === choice.value ? "segmented__item segmented__item--on" : "segmented__item"}
                    onClick={() => setGlow(choice.value)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="settings__section">
            <h3>
              Sleep timer
              {sleepAt !== null && (
                <span className="settings__hint">
                  {" "}
                  · pauses at{" "}
                  {new Date(sleepAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              )}
            </h3>
            <div className="segmented" role="radiogroup" aria-label="Sleep timer">
              {SLEEP_OPTIONS.map((option) => {
                const selected =
                  option.minutes === null
                    ? sleepAt === null
                    : sleepAt !== null && option.minutes === sleepChoice;
                return (
                  <button
                    key={option.label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={selected ? "segmented__item segmented__item--on" : "segmented__item"}
                    onClick={() => {
                      setSleepChoice(option.minutes);
                      setSleepTimer(option.minutes);
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="settings__section">
            <h3>Keyboard shortcuts</h3>
            <dl className="shortcuts">
              {SHORTCUTS.map((item) => (
                <div key={item.keys} className="shortcuts__row">
                  <dt>
                    <kbd>{item.keys}</kbd>
                  </dt>
                  <dd>{item.action}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
