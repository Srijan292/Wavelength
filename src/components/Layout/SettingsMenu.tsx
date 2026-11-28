import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePlayer } from "../../context/PlayerContext";
import { useTheme } from "../../context/ThemeContext";
import {
  ACCENTS,
  CORNER_CHOICES,
  DENSITY_CHOICES,
  FONT_CHOICES,
  GLOW_CHOICES,
  SCALE_CHOICES,
  SPECTRUM_CHOICES,
  THEME_CHOICES,
} from "../../lib/theme";
import { CloseIcon, ContrastIcon } from "../icons";

const SLEEP_OPTIONS: { minutes: number | null; label: string }[] = [
  { minutes: null, label: "Off" },
  { minutes: 15, label: "15 min" },
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "1 hour" },
];

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Space", action: "Play / pause" },
  { keys: "← →", action: "Seek ±5s" },
  { keys: "M", action: "Mute / unmute" },
  { keys: "/", action: "Search library" },
  { keys: "Esc", action: "Close panel" },
];

export function SettingsMenu() {
  const { user, signOut, mode } = useAuth();
  const {
    theme,
    accent,
    customColor,
    corners,
    density,
    glow,
    font,
    scale,
    spectrum,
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
  } = useTheme();
  const { sleepAt, setSleepTimer } = usePlayer();
  const [open, setOpen] = useState(false);
  const [sleepChoice, setSleepChoice] = useState<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const email = user?.email ?? "Demo listener";
  const initial = (email.trim().charAt(0) || "W").toUpperCase();
  const activeHex =
    accent === "custom"
      ? customColor.toUpperCase()
      : (
          ACCENTS.find((a) => a.value === accent)?.[
            resolved === "dark" ? "darkSwatch" : "lightSwatch"
          ] ?? "#10B981"
        ).toUpperCase();

  return (
    <div className="settings">
      <button
        ref={buttonRef}
        type="button"
        className={open ? "account-pill account-pill--open" : "account-pill"}
        onClick={() => setOpen((value) => !value)}
        aria-label="Account and settings"
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="account-pill__avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="account-pill__label">
          {mode === "demo" ? "Demo · Settings" : email}
        </span>
        <ContrastIcon size={15} />
      </button>

      <div
        className={open ? "settings-backdrop settings-backdrop--open" : "settings-backdrop"}
        aria-hidden={!open}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        <div
          className={open ? "settings-modal settings-modal--open" : "settings-modal"}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label="Account and settings"
        >
            <header className="settings-modal__header">
              <h2>Account &amp; Settings</h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setOpen(false)}
                aria-label="Close settings"
              >
                <CloseIcon />
              </button>
            </header>

            <div className="settings-modal__body">
              <section className="settings-user-card" aria-label="User account">
                <div className="settings-user-card__avatar" aria-hidden="true">
                  {initial}
                </div>
                <div className="settings-user-card__info">
                  <div className="settings-user-card__email">{email}</div>
                  <div className="settings-user-card__meta">
                    <span className="settings-user-card__badge">
                      {mode === "demo" ? "Demo mode" : "Cloud synced"}
                    </span>
                    {user?.id && (
                      <span className="settings-user-card__id">
                        ID: {user.id.slice(0, 8)}…
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-text btn-text--danger settings-user-card__signout"
                  onClick={() => {
                    setOpen(false);
                    void signOut();
                  }}
                >
                  Sign out
                </button>
              </section>

              <div className="settings-grid">
                <section className="settings__section">
                  <h3>Theme</h3>
                  <div className="segmented" role="radiogroup" aria-label="Theme">
                    {THEME_CHOICES.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={theme === choice.value}
                        className={
                          theme === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setTheme(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="settings__section">
                  <div className="settings__label-row">
                    <h3>Accent color</h3>
                    <span className="settings__hex">{activeHex}</span>
                  </div>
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
                        style={{
                          backgroundColor:
                            resolved === "dark" ? option.darkSwatch : option.lightSwatch,
                        }}
                        onClick={() => setAccent(option.value)}
                      />
                    ))}
                    <label
                      className={
                        accent === "custom"
                          ? "swatch swatch--custom swatch--on"
                          : "swatch swatch--custom"
                      }
                      title="Custom color"
                      style={{
                        backgroundColor: accent === "custom" ? customColor : undefined,
                      }}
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
                  <h3>Font</h3>
                  <div className="segmented" role="radiogroup" aria-label="Font family">
                    {FONT_CHOICES.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={font === choice.value}
                        className={
                          font === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setFont(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="settings__section">
                  <h3>Text size</h3>
                  <div className="segmented" role="radiogroup" aria-label="Text size">
                    {SCALE_CHOICES.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={scale === choice.value}
                        className={
                          scale === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setScale(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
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
                        className={
                          corners === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setCorners(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="settings__section">
                  <h3>List density</h3>
                  <div className="segmented" role="radiogroup" aria-label="List density">
                    {DENSITY_CHOICES.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={density === choice.value}
                        className={
                          density === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setDensity(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="settings__section">
                  <h3>Ambient glow</h3>
                  <div className="segmented" role="radiogroup" aria-label="Ambient glow">
                    {GLOW_CHOICES.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={glow === choice.value}
                        className={
                          glow === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setGlow(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="settings__section">
                  <h3>Visualizer</h3>
                  <div className="segmented" role="radiogroup" aria-label="Visualizer style">
                    {SPECTRUM_CHOICES.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={spectrum === choice.value}
                        className={
                          spectrum === choice.value
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
                        onClick={() => setSpectrum(choice.value)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              <section className="settings__section">
                <h3>
                  Sleep timer
                  {sleepAt !== null && (
                    <span className="settings__hint">
                      {" "}
                      · pauses at{" "}
                      {new Date(sleepAt).toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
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
                        className={
                          selected
                            ? "segmented__item segmented__item--on"
                            : "segmented__item"
                        }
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
                <dl className="shortcuts shortcuts--grid">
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

            <footer className="settings-modal__footer">
              <button
                type="button"
                className="btn-text"
                onClick={resetTheme}
              >
                Reset appearance to defaults
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </footer>
          </div>
        </div>
    </div>
  );
}
