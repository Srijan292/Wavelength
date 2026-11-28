import { useCallback, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PlayerProvider } from "./context/PlayerContext";
import { AuthScreen } from "./components/Auth/AuthScreen";
import { AppShell } from "./components/Layout/AppShell";
import { SplashScreen } from "./components/Layout/SplashScreen";
import { Library } from "./components/Library/Library";
import { NowPlaying } from "./components/Player/NowPlaying";
import { EqualizerPanel } from "./components/Player/EqualizerPanel";
import { PlayerBar, type PanelName } from "./components/Player/PlayerBar";
import { QueuePanel } from "./components/Player/QueuePanel";
import { ThemeProvider } from "./context/ThemeContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import { PlaylistsProvider } from "./context/PlaylistsContext";
import { ToastProvider } from "./context/ToastContext";

function SignedInApp() {
  // One side panel at a time: opening one replaces the other.
  const [panel, setPanel] = useState<PanelName | null>(null);
  const togglePanel = useCallback(
    (name: PanelName) => setPanel((current) => (current === name ? null : name)),
    []
  );
  const closePanel = useCallback(() => setPanel(null), []);

  return (
    <ToastProvider>
    <FavoritesProvider>
    <PlaylistsProvider>
    <PlayerProvider>
      <AppShell>
        <NowPlaying />
        <Library />
      </AppShell>
      <QueuePanel open={panel === "queue"} onClose={closePanel} />
      <EqualizerPanel open={panel === "eq"} onClose={closePanel} />
      <PlayerBar panel={panel} onTogglePanel={togglePanel} />
    </PlayerProvider>
    </PlaylistsProvider>
    </FavoritesProvider>
    </ToastProvider>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinDelayDone(true), 950);
    return () => window.clearTimeout(timer);
  }, []);

  const exiting = minDelayDone && !loading;

  useEffect(() => {
    if (!exiting) return;
    const timer = window.setTimeout(() => setSplashDone(true), 460);
    return () => window.clearTimeout(timer);
  }, [exiting]);

  return (
    <>
      {!loading && (user ? <SignedInApp /> : <AuthScreen />)}
      {!splashDone && <SplashScreen exiting={exiting} />}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
