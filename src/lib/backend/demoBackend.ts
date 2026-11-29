import type { AppUser, Backend, Playlist, Song } from "./types";
import { synthesizeDemoTracks } from "./demoAudio";
import { titleFromFileName } from "../audioMeta";

const DEMO_USER_ID = "demo-user";

/**
 * An in-memory stand-in for the real backend. Nothing is persisted: a page
 * reload starts over. It exists so the whole UI can be run and reviewed
 * before a Supabase project is set up.
 */
export function createDemoBackend(): Backend {
  let user: AppUser | null = null;
  let songs: Song[] = [];
  const urlBySongId = new Map<string, string>();
  const thumbUrlByPath = new Map<string, string>();
  const favorites = new Set<string>();
  let playlists: Playlist[] = [];
  const listeners = new Set<(user: AppUser | null) => void>();

  function emit() {
    for (const listener of listeners) listener(user);
  }

  function seedIfEmpty() {
    if (songs.length > 0) return;
    const now = Date.now();
    songs = synthesizeDemoTracks().map((track, index) => {
      const id = crypto.randomUUID();
      urlBySongId.set(id, track.url);
      return {
        id,
        user_id: DEMO_USER_ID,
        title: track.title,
        artist: "Wavelength Demo",
        album: null,
        genre: null,
        duration: track.duration,
        storage_path: id,
        thumbnail_path: null,
        created_at: new Date(now - index * 1000).toISOString(),
      };
    });
  }

  function signInWith(email: string) {
    user = { id: DEMO_USER_ID, email: email.trim() || "demo@wavelength.app" };
    seedIfEmpty();
    emit();
  }

  return {
    mode: "demo",

    onAuthChange(callback) {
      listeners.add(callback);
      // Match the real backend: report the current state right away, asynchronously.
      void Promise.resolve().then(() => {
        if (listeners.has(callback)) callback(user);
      });
      return () => {
        listeners.delete(callback);
      };
    },

    async signUp(email) {
      signInWith(email);
      return { error: null, needsConfirmation: false };
    },

    async signIn(email) {
      signInWith(email);
      return { error: null };
    },

    async signInWithGoogle() {
      signInWith("demo@wavelength.app");
      return { error: null };
    },

    async verifySignUpOtp(email) {
      signInWith(email);
      return { error: null };
    },

    async resendConfirmation() {
      return { error: null };
    },

    async signOut() {
      user = null;
      emit();
    },

    async listSongs() {
      return [...songs];
    },

    async addSong(file, duration) {
      const id = crypto.randomUUID();
      urlBySongId.set(id, URL.createObjectURL(file));
      const song: Song = {
        id,
        user_id: DEMO_USER_ID,
        title: titleFromFileName(file.name),
        artist: null,
        album: null,
        genre: null,
        duration,
        storage_path: id,
        thumbnail_path: null,
        created_at: new Date().toISOString(),
      };
      songs = [song, ...songs];
      return song;
    },

    async updateSong(id, patch) {
      const existing = songs.find((s) => s.id === id);
      if (!existing) throw new Error("Song not found.");
      const updated = { ...existing, ...patch };
      songs = songs.map((s) => (s.id === id ? updated : s));
      return updated;
    },

    async removeSong(song) {
      songs = songs.filter((s) => s.id !== song.id);
      favorites.delete(song.id);
      playlists = playlists.map((p) => ({
        ...p,
        songIds: p.songIds.filter((id) => id !== song.id),
      }));
      const url = urlBySongId.get(song.id);
      if (url) URL.revokeObjectURL(url);
      urlBySongId.delete(song.id);
      if (song.thumbnail_path) {
        const thumbUrl = thumbUrlByPath.get(song.thumbnail_path);
        if (thumbUrl) URL.revokeObjectURL(thumbUrl);
        thumbUrlByPath.delete(song.thumbnail_path);
      }
    },

    async getPlayableUrl(song) {
      const url = urlBySongId.get(song.id);
      if (!url) throw new Error("This demo track is no longer available.");
      return url;
    },

    async uploadCover(song, blob) {
      if (song.thumbnail_path) {
        const oldUrl = thumbUrlByPath.get(song.thumbnail_path);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        thumbUrlByPath.delete(song.thumbnail_path);
      }
      const path = `${DEMO_USER_ID}/${song.id}-${crypto.randomUUID()}`;
      thumbUrlByPath.set(path, URL.createObjectURL(blob));
      const updated: Song = { ...song, thumbnail_path: path };
      songs = songs.map((s) => (s.id === song.id ? updated : s));
      return updated;
    },

    getThumbnailUrl(thumbnailPath) {
      if (!thumbnailPath) return null;
      return thumbUrlByPath.get(thumbnailPath) ?? null;
    },

    async listFavorites() {
      return [...favorites];
    },

    async setFavorite(songId, favorite) {
      if (favorite) favorites.add(songId);
      else favorites.delete(songId);
    },

    async listPlaylists() {
      return playlists.map((p) => ({ ...p, songIds: [...p.songIds] }));
    },

    async createPlaylist(name) {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("A playlist needs a name.");
      const playlist: Playlist = {
        id: crypto.randomUUID(),
        user_id: DEMO_USER_ID,
        name: trimmed,
        created_at: new Date().toISOString(),
        songIds: [],
      };
      playlists = [playlist, ...playlists];
      return { ...playlist, songIds: [] };
    },

    async renamePlaylist(id, name) {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("A playlist needs a name.");
      const existing = playlists.find((p) => p.id === id);
      if (!existing) throw new Error("Playlist not found.");
      const updated = { ...existing, name: trimmed };
      playlists = playlists.map((p) => (p.id === id ? updated : p));
      return { ...updated, songIds: [...updated.songIds] };
    },

    async deletePlaylist(id) {
      playlists = playlists.filter((p) => p.id !== id);
    },

    async addSongToPlaylist(playlistId, songId) {
      playlists = playlists.map((p) =>
        p.id === playlistId && !p.songIds.includes(songId)
          ? { ...p, songIds: [...p.songIds, songId] }
          : p
      );
    },

    async removeSongFromPlaylist(playlistId, songId) {
      playlists = playlists.map((p) =>
        p.id === playlistId
          ? { ...p, songIds: p.songIds.filter((id) => id !== songId) }
          : p
      );
    },
  };
}
