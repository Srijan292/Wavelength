export interface Song {
  id: string;
  user_id: string;
  title: string;
  artist: string | null;
  album: string | null;
  genre: string | null;
  duration: number | null; // seconds
  storage_path: string; // path inside the "songs" storage bucket (or a demo id)
  thumbnail_path: string | null; // path inside the "thumbnails" storage bucket
  created_at: string;
}

export type SongPatch = Partial<Pick<Song, "title" | "artist" | "album" | "genre">>;

export interface Playlist {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  songIds: string[];
}

export interface AppUser {
  id: string;
  email: string;
}

export interface AuthResult {
  error: string | null;
  /** Sign-up only: true when the user must confirm their email before signing in. */
  needsConfirmation?: boolean;
}

/**
 * Everything the UI needs from a backend. The UI only ever talks to this
 * interface, so the Supabase implementation and the offline demo one are
 * interchangeable.
 */
export interface Backend {
  mode: "supabase" | "demo";
  /** Calls back with the current user right away, then on every change. Returns an unsubscribe function. */
  onAuthChange(callback: (user: AppUser | null) => void): () => void;
  signUp(email: string, password: string): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signInWithGoogle(): Promise<AuthResult>;
  verifySignUpOtp(email: string, token: string): Promise<AuthResult>;
  resendConfirmation(email: string): Promise<AuthResult>;
  signOut(): Promise<void>;
  listSongs(): Promise<Song[]>;
  addSong(file: File, duration: number | null): Promise<Song>;
  updateSong(id: string, patch: SongPatch): Promise<Song>;
  removeSong(song: Song): Promise<void>;
  /** A URL the <audio> element can load for this song. */
  getPlayableUrl(song: Song): Promise<string>;
  /** Upload a cropped cover image (512x512) and return the updated song. */
  uploadCover(song: Song, blob: Blob): Promise<Song>;
  /** Resolve a thumbnail_path to a renderable URL, or null if none. */
  getThumbnailUrl(thumbnailPath: string | null): string | null;
  listFavorites(): Promise<string[]>;
  setFavorite(songId: string, favorite: boolean): Promise<void>;
  listPlaylists(): Promise<Playlist[]>;
  createPlaylist(name: string): Promise<Playlist>;
  renamePlaylist(id: string, name: string): Promise<Playlist>;
  deletePlaylist(id: string): Promise<void>;
  addSongToPlaylist(playlistId: string, songId: string): Promise<void>;
  removeSongFromPlaylist(playlistId: string, songId: string): Promise<void>;
}
