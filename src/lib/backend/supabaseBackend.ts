import { createClient } from "@supabase/supabase-js";
import type {
  AppUser,
  AuthResult,
  Backend,
  Playlist,
  Song,
  SongPatch,
} from "./types";
import {
  guessContentType,
  sanitizeFileName,
  titleFromFileName,
} from "../audioMeta";

const SONGS_BUCKET = "songs";
const THUMBNAILS_BUCKET = "thumbnails";
const SIGNED_URL_TTL_SECONDS = 60 * 60; // one hour is plenty for a listening session

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const supabase = createClient(url, anonKey);

  async function requireUserId(): Promise<string> {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error("You must be signed in.");
    return data.user.id;
  }

  return {
    mode: "supabase",

    onAuthChange(callback) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        const user: AppUser | null = session?.user
          ? { id: session.user.id, email: session.user.email ?? "" }
          : null;
        callback(user);
      });
      return () => data.subscription.unsubscribe();
    },

    async signUp(email, password): Promise<AuthResult> {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message };
      // With "Confirm email" on, Supabase returns a user but no session.
      return { error: null, needsConfirmation: data.session === null };
    },

    async signIn(email, password): Promise<AuthResult> {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error: error?.message ?? null };
    },

    async signInWithGoogle(): Promise<AuthResult> {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
        },
      });
      return { error: error?.message ?? null };
    },

    async verifySignUpOtp(email, token): Promise<AuthResult> {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: "signup",
      });
      return { error: error?.message ?? null };
    },

    async resendConfirmation(email): Promise<AuthResult> {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      return { error: error?.message ?? null };
    },

    async signOut() {
      await supabase.auth.signOut();
    },

    async listSongs() {
      const { data, error } = await supabase
        .from("songs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data as Song[];
    },

    async addSong(file, duration) {
      const userId = await requireUserId();
      const storagePath = `${userId}/${crypto.randomUUID()}-${sanitizeFileName(
        file.name
      )}`;

      const { error: uploadError } = await supabase.storage
        .from(SONGS_BUCKET)
        .upload(storagePath, file, {
          contentType: guessContentType(file),
          upsert: false,
        });
      if (uploadError) throw new Error(uploadError.message);

      const { data, error: insertError } = await supabase
        .from("songs")
        .insert({
          user_id: userId,
          title: titleFromFileName(file.name),
          artist: null,
          album: null,
          genre: null,
          duration,
          storage_path: storagePath,
          thumbnail_path: null,
        })
        .select()
        .single();

      if (insertError) {
        // Don't leave an orphaned file behind if the metadata row failed.
        await supabase.storage.from(SONGS_BUCKET).remove([storagePath]);
        throw new Error(insertError.message);
      }
      return data as Song;
    },

    async updateSong(id: string, patch: SongPatch) {
      const { data, error } = await supabase
        .from("songs")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Song;
    },

    async removeSong(song) {
      // Row first: if the file removal then fails we're left with a harmless
      // orphan file, not a library entry that points at nothing.
      const { error: dbError } = await supabase
        .from("songs")
        .delete()
        .eq("id", song.id);
      if (dbError) throw new Error(dbError.message);

      const { error: storageError } = await supabase.storage
        .from(SONGS_BUCKET)
        .remove([song.storage_path]);
      if (storageError) throw new Error(storageError.message);

      if (song.thumbnail_path) {
        await supabase.storage.from(THUMBNAILS_BUCKET).remove([song.thumbnail_path]);
      }
    },

    async getPlayableUrl(song) {
      const { data, error } = await supabase.storage
        .from(SONGS_BUCKET)
        .createSignedUrl(song.storage_path, SIGNED_URL_TTL_SECONDS);
      if (error || !data) {
        throw new Error(error?.message ?? "Could not create a playback URL.");
      }
      return data.signedUrl;
    },

    async uploadCover(song, blob) {
      const userId = await requireUserId();
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${song.id}-${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(THUMBNAILS_BUCKET)
        .upload(path, blob, {
          contentType: blob.type || "image/jpeg",
          upsert: false,
        });
      if (uploadError) throw new Error(uploadError.message);

      const { data, error: updateError } = await supabase
        .from("songs")
        .update({ thumbnail_path: path })
        .eq("id", song.id)
        .select()
        .single();

      if (updateError) {
        await supabase.storage.from(THUMBNAILS_BUCKET).remove([path]);
        throw new Error(updateError.message);
      }

      if (song.thumbnail_path) {
        await supabase.storage.from(THUMBNAILS_BUCKET).remove([song.thumbnail_path]);
      }
      return data as Song;
    },

    getThumbnailUrl(thumbnailPath) {
      if (!thumbnailPath) return null;
      const { data } = supabase.storage
        .from(THUMBNAILS_BUCKET)
        .getPublicUrl(thumbnailPath);
      return data.publicUrl;
    },

    async listFavorites() {
      const { data, error } = await supabase
        .from("favorites")
        .select("song_id");
      if (error) throw new Error(error.message);
      return (data as { song_id: string }[]).map((row) => row.song_id);
    },

    async setFavorite(songId, favorite) {
      const userId = await requireUserId();
      if (favorite) {
        const { error } = await supabase
          .from("favorites")
          .upsert({ user_id: userId, song_id: songId });
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", userId)
          .eq("song_id", songId);
        if (error) throw new Error(error.message);
      }
    },

    async listPlaylists(): Promise<Playlist[]> {
      const { data, error } = await supabase
        .from("playlists")
        .select("id, user_id, name, created_at, playlist_songs(song_id, position, added_at)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);

      type Row = {
        id: string;
        user_id: string;
        name: string;
        created_at: string;
        playlist_songs: { song_id: string; position: number; added_at: string }[] | null;
      };

      return (data as Row[]).map((row) => ({
        id: row.id,
        user_id: row.user_id,
        name: row.name,
        created_at: row.created_at,
        songIds: [...(row.playlist_songs ?? [])]
          .sort((a, b) => a.position - b.position || a.added_at.localeCompare(b.added_at))
          .map((item) => item.song_id),
      }));
    },

    async createPlaylist(name: string): Promise<Playlist> {
      const userId = await requireUserId();
      const trimmed = name.trim();
      if (!trimmed) throw new Error("A playlist needs a name.");
      const { data, error } = await supabase
        .from("playlists")
        .insert({ user_id: userId, name: trimmed })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...(data as Omit<Playlist, "songIds">), songIds: [] };
    },

    async renamePlaylist(id: string, name: string): Promise<Playlist> {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("A playlist needs a name.");
      const { data, error } = await supabase
        .from("playlists")
        .update({ name: trimmed })
        .eq("id", id)
        .select("id, user_id, name, created_at, playlist_songs(song_id, position, added_at)")
        .single();
      if (error) throw new Error(error.message);

      const row = data as {
        id: string;
        user_id: string;
        name: string;
        created_at: string;
        playlist_songs: { song_id: string; position: number; added_at: string }[] | null;
      };

      return {
        id: row.id,
        user_id: row.user_id,
        name: row.name,
        created_at: row.created_at,
        songIds: [...(row.playlist_songs ?? [])]
          .sort((a, b) => a.position - b.position || a.added_at.localeCompare(b.added_at))
          .map((item) => item.song_id),
      };
    },

    async deletePlaylist(id: string) {
      const { error } = await supabase.from("playlists").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },

    async addSongToPlaylist(playlistId: string, songId: string) {
      const { error } = await supabase
        .from("playlist_songs")
        .upsert(
          { playlist_id: playlistId, song_id: songId, position: Math.floor(Date.now() / 1000) },
          { onConflict: "playlist_id,song_id", ignoreDuplicates: true }
        );
      if (error) throw new Error(error.message);
    },

    async removeSongFromPlaylist(playlistId: string, songId: string) {
      const { error } = await supabase
        .from("playlist_songs")
        .delete()
        .eq("playlist_id", playlistId)
        .eq("song_id", songId);
      if (error) throw new Error(error.message);
    },
  };
}
