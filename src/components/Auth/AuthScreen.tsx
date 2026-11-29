import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";
import { GoogleIcon, WaveMark } from "../icons";

type Mode = "signIn" | "signUp" | "verifyOtp";

const RESEND_COOLDOWN_SEC = 60;

export function AuthScreen() {
  const {
    signIn,
    signUp,
    signInWithGoogle,
    verifySignUpOtp,
    resendConfirmation,
    mode: backendMode,
  } = useAuth();
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  async function handleResend() {
    if (cooldown > 0 || submitting) return;
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const result = await resendConfirmation(email);
      if (result.error) {
        setError(result.error);
      } else {
        setInfo(`Verification email resent to ${email}.`);
        setCooldown(RESEND_COOLDOWN_SEC);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't resend verification.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    if (submitting) return;
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) {
        setError(result.error);
        setSubmitting(false);
      }
      // On success in Supabase mode, the browser redirects to Google.
      if (backendMode === "demo") setSubmitting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start Google sign-in.");
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === "signIn") {
        const result = await signIn(email, password);
        if (result.error) {
          if (result.error.toLowerCase().includes("email not confirmed")) {
            setMode("verifyOtp");
            setOtp("");
            setInfo(`Your email isn't confirmed yet. Enter the code sent to ${email}, or resend it.`);
          } else {
            setError(result.error);
          }
        }
      } else if (mode === "signUp") {
        const result = await signUp(email, password);
        if (result.error) {
          setError(result.error);
        } else if (result.needsConfirmation) {
          setMode("verifyOtp");
          setOtp("");
          setCooldown(RESEND_COOLDOWN_SEC);
          setInfo(`We sent a verification code / link to ${email}.`);
        }
      } else {
        const result = await verifySignUpOtp(email, otp);
        if (result.error) setError(result.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const submitLabel =
    mode === "signIn"
      ? "Sign in"
      : mode === "signUp"
        ? "Create account"
        : "Verify & Sign in";

  return (
    <main className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <WaveMark size={28} />
          <span>Wavelength</span>
        </div>
        <h1 className="auth-title">Your music, wherever you are</h1>
        <p className="auth-subtitle">
          Upload the songs you own, then play them from any device.
        </p>

        {backendMode === "demo" && (
          <p className="auth-demo">
            Demo mode: no backend is connected, so any email and password work
            and nothing is saved when you reload.
          </p>
        )}

        {mode !== "verifyOtp" ? (
          <div className="auth-tabs" role="tablist" aria-label="Account">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signIn"}
              className={mode === "signIn" ? "auth-tab active" : "auth-tab"}
              onClick={() => switchMode("signIn")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signUp"}
              className={mode === "signUp" ? "auth-tab active" : "auth-tab"}
              onClick={() => switchMode("signUp")}
            >
              Create account
            </button>
          </div>
        ) : (
          <div className="auth-otp-header">
            <h2>Confirm your email</h2>
            <p>
              Enter the verification code sent to <strong>{email}</strong> (or click the link in your inbox).
            </p>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode !== "verifyOtp" ? (
            <>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  required
                  minLength={backendMode === "supabase" ? 6 : undefined}
                  autoComplete={mode === "signIn" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mode === "signUp" && backendMode === "supabase" && (
                  <small>At least 6 characters.</small>
                )}
              </label>
            </>
          ) : (
            <label className="field">
              <span>Verification code</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={8}
                placeholder="123456"
                className="auth-otp-input"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\s+/g, ""))}
                autoFocus
              />
            </label>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {info && (
            <p className="form-info" role="status">
              {info}
            </p>
          )}

          <button type="submit" className="btn-primary btn-primary--wide" disabled={submitting}>
            {submitting ? "Please wait…" : submitLabel}
          </button>

          {mode !== "verifyOtp" && (
            <>
              <div className="auth-divider" aria-hidden="true">
                <span>or</span>
              </div>
              <button
                type="button"
                className="btn-google"
                disabled={submitting}
                onClick={() => void handleGoogle()}
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>
            </>
          )}

          {mode === "verifyOtp" && (
            <div className="auth-otp-actions">
              <button
                type="button"
                className="btn-text"
                disabled={cooldown > 0 || submitting}
                onClick={() => void handleResend()}
              >
                {cooldown > 0 ? `Resend code (${cooldown}s)` : "Resend code"}
              </button>
              <button
                type="button"
                className="btn-text"
                onClick={() => {
                  setOtp("");
                  switchMode("signIn");
                }}
              >
                Back to sign in
              </button>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
