import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { Song, SongPatch } from "../../lib/backend";
import { useFavorites } from "../../context/FavoritesContext";
import { usePlaylists } from "../../context/PlaylistsContext";
import { usePlayer } from "../../context/PlayerContext";
import { useToast } from "../../context/ToastContext";
import { formatDuration } from "../../lib/format";
import { HeartIcon, MoreIcon, PauseIcon, PlayIcon } from "../icons";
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
  onRemoveFromPlaylist?: () => void;
  playingPlaylistId?: string | null;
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
  onRemoveFromPlaylist,
  playingPlaylistId,
}: SongRowProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { playlists, addSongToPlaylist, removeSongFromPlaylist, createPlaylist } = usePlaylists();
  const { addToQueue, removeSongFromQueueById } = usePlayer();
  const notify = useToast();
  const favorite = isFavorite(song.id);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newPlName, setNewPlName] = useState("");
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist ?? "");
  const [genre, setGenre] = useState(song.genre ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pickerOpen]);

  async function togglePlaylistMembership(playlistId: string, name: string, inPlaylist: boolean) {
    try {
      if (inPlaylist) {
        await removeSongFromPlaylist(playlistId, song.id);
        if (playingPlaylistId === playlistId) {
          removeSongFromQueueById(song.id);
        }
        notify(`Removed from "${name}"`);
      } else {
        await addSongToPlaylist(playlistId, song.id);
        if (playingPlaylistId === playlistId) {
          addToQueue(song);
          notify(`Added to "${name}" & queue`);
        } else {
          notify(`Added to "${name}"`);
        }
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update playlist.");
    }
  }

  async function handleQuickCreatePlaylist(e: FormEvent) {
    e.preventDefault();
    const trimmed = newPlName.trim();
    if (!trimmed) return;
    try {
      const created = await createPlaylist(trimmed);
      await addSongToPlaylist(created.id, song.id);
      setNewPlName("");
      setPickerOpen(false);
      notify(`Added to "${created.name}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create playlist.");
    }
  }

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

        <div className="song-menu" ref={pickerRef}>
          <button
            type="button"
            className={
              pickerOpen
                ? "btn-icon btn-icon--small btn-icon--toggled"
                : "btn-icon btn-icon--small"
            }
            aria-label={`More actions for ${song.title}`}
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((v) => !v)}
          >
            <MoreIcon />
          </button>

          {pickerOpen && (
            <div className="song-menu__dropdown" role="menu" aria-label={`Actions for ${song.title}`}>
              <button
                type="button"
                role="menuitem"
                className="song-menu__item"
                onClick={() => {
                  setPickerOpen(false);
                  onPlayNext();
                }}
              >
                Play next
              </button>
              <button
                type="button"
                role="menuitem"
                className="song-menu__item"
                onClick={() => {
                  setPickerOpen(false);
                  onQueue();
                }}
              >
                Add to queue
              </button>
              <button
                type="button"
                role="menuitem"
                className="song-menu__item"
                onClick={() => {
                  setPickerOpen(false);
                  startEditing();
                }}
              >
                Edit details
              </button>
              {onRemoveFromPlaylist && (
                <button
                  type="button"
                  role="menuitem"
                  className="song-menu__item song-menu__item--danger"
                  onClick={() => {
                    setPickerOpen(false);
                    onRemoveFromPlaylist();
                  }}
                >
                  Remove from playlist
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="song-menu__item song-menu__item--danger"
                onClick={() => {
                  setPickerOpen(false);
                  onDelete();
                }}
              >
                Delete song
              </button>

              <div className="song-menu__divider" />
              <div className="playlist-picker__title">Playlists</div>
              {playlists.length > 0 && (
                <div className="playlist-picker__list">
                  {playlists.map((pl) => {
                    const inPl = pl.songIds.includes(song.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        className={
                          inPl
                            ? "playlist-picker__item playlist-picker__item--on"
                            : "playlist-picker__item"
                        }
                        onClick={() => void togglePlaylistMembership(pl.id, pl.name, inPl)}
                      >
                        <span className="playlist-picker__check">{inPl ? "✓" : "+"}</span>
                        <span className="playlist-picker__name">{pl.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <form
                className="playlist-picker__form"
                onSubmit={(e) => void handleQuickCreatePlaylist(e)}
              >
                <input
                  type="text"
                  value={newPlName}
                  onChange={(e) => setNewPlName(e.target.value)}
                  placeholder="New playlist…"
                  aria-label="New playlist name"
                />
                <button type="submit" className="btn-text" disabled={!newPlName.trim()}>
                  Create
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
