import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { backend, type Playlist } from "../lib/backend";
import { useAuth } from "./AuthContext";

interface PlaylistsContextValue {
  playlists: Playlist[];
  loading: boolean;
  createPlaylist: (name: string) => Promise<Playlist>;
  renamePlaylist: (id: string, name: string) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  addSongToPlaylist: (playlistId: string, songId: string) => Promise<void>;
  removeSongFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  /** Remove a deleted song from local playlist state without an extra round-trip. */
  forgetSongFromPlaylists: (songId: string) => void;
}

const PlaylistsContext = createContext<PlaylistsContextValue | null>(null);

export function PlaylistsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setPlaylists([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    backend
      .listPlaylists()
      .then((list) => {
        if (!cancelled) setPlaylists(list);
      })
      .catch(() => {
        if (!cancelled) setPlaylists([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const createPlaylist = useCallback(async (name: string) => {
    const created = await backend.createPlaylist(name);
    setPlaylists((prev) => [created, ...prev]);
    return created;
  }, []);

  const renamePlaylist = useCallback(async (id: string, name: string) => {
    const updated = await backend.renamePlaylist(id, name);
    setPlaylists((prev) => prev.map((p) => (p.id === id ? updated : p)));
    return updated;
  }, []);

  const deletePlaylist = useCallback(async (id: string) => {
    await backend.deletePlaylist(id);
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addSongToPlaylist = useCallback(async (playlistId: string, songId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId && !p.songIds.includes(songId)
          ? { ...p, songIds: [...p.songIds, songId] }
          : p
      )
    );
    try {
      await backend.addSongToPlaylist(playlistId, songId);
    } catch (err) {
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, songIds: p.songIds.filter((id) => id !== songId) }
            : p
        )
      );
      throw err;
    }
  }, []);

  const removeSongFromPlaylist = useCallback(
    async (playlistId: string, songId: string) => {
      let snapshot: string[] | null = null;
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          snapshot = p.songIds;
          return { ...p, songIds: p.songIds.filter((id) => id !== songId) };
        })
      );
      try {
        await backend.removeSongFromPlaylist(playlistId, songId);
      } catch (err) {
        if (snapshot) {
          const restored = snapshot;
          setPlaylists((prev) =>
            prev.map((p) => (p.id === playlistId ? { ...p, songIds: restored } : p))
          );
        }
        throw err;
      }
    },
    []
  );

  const forgetSongFromPlaylists = useCallback((songId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.songIds.includes(songId)
          ? { ...p, songIds: p.songIds.filter((id) => id !== songId) }
          : p
      )
    );
  }, []);

  const value = useMemo<PlaylistsContextValue>(
    () => ({
      playlists,
      loading,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      forgetSongFromPlaylists,
    }),
    [
      playlists,
      loading,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      forgetSongFromPlaylists,
    ]
  );

  return (
    <PlaylistsContext.Provider value={value}>{children}</PlaylistsContext.Provider>
  );
}

export function usePlaylists() {
  const ctx = useContext(PlaylistsContext);
  if (!ctx) throw new Error("usePlaylists must be used inside <PlaylistsProvider>");
  return ctx;
}
