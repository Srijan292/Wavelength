import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { Song, SongPatch } from "../../lib/backend";
import { useFavorites } from "../../context/FavoritesContext";
import { formatDuration } from "../../lib/format";
import { HeartIcon, PauseIcon, PlayIcon } from "../icons";
import { Cover } from "../Cover";

interface SongRowProps {
  song: Song;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: () => void;
  onQueue: () => void;
  onPlayNext: () => void;
  onDelete: () => void;
  onRename: (patch: SongPatch) => Promise<unknown>;
  onUploadCover: (file: File) => Promise<unknown>;
}

export function SongRow({
  song,
  index,
  isActive,
  isPlaying,
  onPlay,
  onQueue,
  onPlayNext,
  onDelete,
  onRename,
  onUploadCover,
}: SongRowProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(song.id);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist ?? "");
  const [genre, setGenre] = useState(song.genre ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function startEditing() {
    setTitle(song.title);
    setArtist(song.artist ?? "");
    setGenre(song.genre ?? "");
    setSaveError(null);
    setIsEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setSaveError("A song needs a title.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await onRename({
        title: trimmedTitle,
        artist: artist.trim() || null,
        genre: genre.trim() || null,
      });
      setIsEditing(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Couldn't save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCoverChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSaveError("Cover art must be an image file.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await onUploadCover(file);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Couldn't upload cover.");
    } finally {
      setSaving(false);
    }
  }

  if (isEditing) {
    return (
      <form className="song-row song-row--editing" onSubmit={handleSave}>
        <span className="song-row__number">{index + 1}</span>
        <div className="song-row__edit-fields">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            aria-label="Title"
            autoFocus
          />
          <input
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="Artist"
            aria-label="Artist"
          />
          <input
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Genre"
            aria-label="Genre"
          />
        </div>
        <div className="song-row__actions">
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => void handleCoverChange(e)}
          />
          <button
            type="button"
            className="btn-text"
            onClick={() => coverInputRef.current?.click()}
            disabled={saving}
          >
            Cover
          </button>
          <button type="submit" className="btn-text" disabled={saving}>
            Save
          </button>
          <button
            type="button"
            className="btn-text"
            onClick={() => setIsEditing(false)}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
        {saveError && (
          <p className="form-error song-row__error" role="alert">
            {saveError}
          </p>
        )}
      </form>
    );
  }

  const showPause = isActive && isPlaying;

  return (
    <div className={isActive ? "song-row song-row--active" : "song-row"}>
      <button
        type="button"
        className="song-row__play"
        onClick={onPlay}
        aria-label={showPause ? `Pause ${song.title}` : `Play ${song.title}`}
      >
        <span className="song-row__number">{index + 1}</span>
        <span className="song-row__glyph">
          {showPause ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
        </span>
      </button>

      <div className="song-row__thumb">
        <Cover seed={song.id} title={song.title} thumbnailPath={song.thumbnail_path} size={40} />
      </div>

      <div className="song-row__meta">
        <span className="song-row__title">{song.title}</span>
        <span className="song-row__artist">{song.artist || "Unknown artist"}</span>
      </div>

      <div className="song-row__genre">
        {song.genre ? (
          <span className="genre-badge">{song.genre}</span>
        ) : (
          <span className="genre-badge genre-badge--empty">—</span>
        )}
      </div>

      <span className="song-row__duration">{formatDuration(song.duration)}</span>

      <div className="song-row__actions">
        <button
          type="button"
          className={
            favorite
              ? "btn-icon btn-icon--small btn-icon--toggled"
              : "btn-icon btn-icon--small"
          }
          onClick={() => toggleFavorite(song.id)}
          aria-label={
            favorite ? `Remove ${song.title} from favorites` : `Add ${song.title} to favorites`
          }
          aria-pressed={favorite}
        >
          <HeartIcon filled={favorite} />
        </button>
        <button type="button" className="btn-text" onClick={onPlayNext}>
          Play next
        </button>
        <button type="button" className="btn-text" onClick={onQueue}>
          Queue
        </button>
        <button type="button" className="btn-text" onClick={startEditing}>
          Edit
        </button>
        <button type="button" className="btn-text btn-text--danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
