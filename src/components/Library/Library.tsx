import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { useLibrary } from "../../hooks/useLibrary";
import { useUploader } from "../../hooks/useUploader";
import { useFavorites } from "../../context/FavoritesContext";
import { usePlayer } from "../../context/PlayerContext";
import { useToast } from "../../context/ToastContext";
import type { Song, SongPatch } from "../../lib/backend";
import { readStored, writeStored } from "../../lib/storage";
import { ConfirmDialog } from "../ConfirmDialog";
import { UploadButton } from "./UploadButton";
import { SongRow } from "./SongRow";
import { SongCard } from "./SongCard";

type SortKey = "recent" | "title" | "artist" | "genre" | "duration";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Recently added" },
  { value: "title", label: "Title" },
  { value: "artist", label: "Artist" },
  { value: "genre", label: "Genre" },
  { value: "duration", label: "Duration" },
];

type ViewMode = "list" | "grid";
const isViewMode = (v: unknown): v is ViewMode => v === "list" || v === "grid";

const isSortKey = (v: unknown): v is SortKey =>
  SORT_OPTIONS.some((option) => option.value === v);

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

function sortSongs(songs: Song[], key: SortKey): Song[] {
  if (key === "recent") return songs; // the backend already returns newest first
  const sorted = [...songs];
  if (key === "title") {
    sorted.sort((a, b) => collator.compare(a.title, b.title));
  } else if (key === "artist") {
    // Songs without an artist sink to the bottom instead of leading the list.
    sorted.sort((a, b) => {
      if (!a.artist && !b.artist) return collator.compare(a.title, b.title);
      if (!a.artist) return 1;
      if (!b.artist) return -1;
      return collator.compare(a.artist, b.artist) || collator.compare(a.title, b.title);
    });
  } else if (key === "genre") {
    // Songs without a genre sink to the bottom; within a genre, sort by title.
    sorted.sort((a, b) => {
      if (!a.genre && !b.genre) return collator.compare(a.title, b.title);
      if (!a.genre) return 1;
      if (!b.genre) return -1;
      return collator.compare(a.genre, b.genre) || collator.compare(a.title, b.title);
    });
  } else {
    sorted.sort((a, b) => (a.duration ?? 0) - (b.duration ?? 0));
  }
  return sorted;
}

function matchesQuery(song: Song, query: string): boolean {
  const haystack = `${song.title} ${song.artist ?? ""} ${song.album ?? ""} ${song.genre ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function Library() {
  const { songs, loading, error, upload, rename, remove, uploadCover } = useLibrary();
  const {
    currentSong,
    isPlaying,
    playQueue,
    togglePlayPause,
    addToQueue,
    playNextInQueue,
    forgetSong,
    syncSong,
  } = usePlayer();
  const uploader = useUploader(upload);
  const notify = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<ViewMode>(() => readStored<ViewMode>("view", "list", isViewMode));
  const { favorites } = useFavorites();
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>(() =>
    readStored<SortKey>("sort", "recent", isSortKey)
  );
  const [pendingDelete, setPendingDelete] = useState<Song | null>(null);

  // Drag-and-drop. dragenter/dragleave also fire for every child element, so a
  // depth counter (not a boolean) says whether the pointer is still inside.
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

  const visibleSongs = useMemo(
    () =>
      sortSongs(songs, sortKey).filter(
        (song) => (!onlyFavorites || favorites.has(song.id)) && matchesQuery(song, query)
      ),
    [songs, sortKey, query, onlyFavorites, favorites]
  );
  const isFiltering = query.trim().length > 0 || onlyFavorites;
  const favoriteCount = songs.filter((song) => favorites.has(song.id)).length;

  // "/" jumps to the search box, as on most sites.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector("dialog[open]")) return;
      const input = searchRef.current;
      if (!input) return;
      e.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function startUpload(files: FileList | File[]) {
    const added = await uploader.start(files);
    if (added > 0) notify(added === 1 ? "1 song added" : `${added} songs added`);
  }

  function changeView(next: ViewMode) {
    setView(next);
    writeStored("view", next);
  }

  function handleRowPlay(song: Song, index: number) {
    if (currentSong?.id === song.id) {
      void togglePlayPause();
    } else {
      playQueue(visibleSongs, index);
    }
  }

  async function confirmDelete() {
    const song = pendingDelete;
    if (!song) return;
    setPendingDelete(null);
    setActionError(null);
    try {
      await remove(song);
      forgetSong(song.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : `Couldn't delete "${song.title}".`
      );
    }
  }

  async function handleRename(song: Song, patch: SongPatch) {
    const updated = await rename(song.id, patch);
    syncSong(updated);
  }

  async function handleUploadCover(song: Song, file: File) {
    const updated = await uploadCover(song, file);
    syncSong(updated);
    notify("Cover updated");
  }

  function handleSortChange(value: string) {
    if (!isSortKey(value)) return;
    setSortKey(value);
    writeStored("sort", value);
  }

  function handleDragEnter(e: DragEvent) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  }

  function handleDragOver(e: DragEvent) {
    if (!hasFiles(e)) return;
    e.preventDefault(); // required, or the browser refuses the drop
    e.dataTransfer.dropEffect = "copy";
  }

  function handleDragLeave(e: DragEvent) {
    if (!hasFiles(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  }

  function handleDrop(e: DragEvent) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    void startUpload(e.dataTransfer.files);
  }

  const countLabel = isFiltering
    ? `${visibleSongs.length} of ${songs.length}`
    : `${songs.length} ${songs.length === 1 ? "song" : "songs"}`;

  return (
    <section
      className="library library--card"
      aria-labelledby="library-heading"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="library__header">
        <div className="library__heading">
          <h2 id="library-heading">Your library</h2>
          {!loading && <span className="library__count">{countLabel}</span>}
        </div>
        <UploadButton
          busy={uploader.busy}
          progress={uploader.progress}
          errors={uploader.errors}
          hiddenErrors={uploader.hiddenErrors}
          onFiles={(files) => void startUpload(files)}
        />
      </header>

      {!loading && songs.length > 0 && (
        <div className="library__tools">
          <input
            ref={searchRef}
            type="search"
            className="library__search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, artist or album   ( / )"
            aria-label="Search your library"
          />
          <button
            type="button"
            className={onlyFavorites ? "chip chip--on" : "chip"}
            aria-pressed={onlyFavorites}
            onClick={() => setOnlyFavorites((value) => !value)}
          >
            Favorites · {favoriteCount}
          </button>
          <div className="segmented library__view" role="radiogroup" aria-label="View">
            {(["list", "grid"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={view === mode}
                className={view === mode ? "segmented__item segmented__item--on" : "segmented__item"}
                onClick={() => changeView(mode)}
              >
                {mode === "list" ? "List" : "Grid"}
              </button>
            ))}
          </div>
          <label className="library__sort">
            <span>Sort by</span>
            <select value={sortKey} onChange={(e) => handleSortChange(e.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {(error || actionError) && (
        <p className="form-error library__error" role="alert">
          {error ?? actionError}
        </p>
      )}

      {loading ? (
        <p className="library__empty">Loading your songs…</p>
      ) : songs.length === 0 ? (
        <p className="library__empty">
          Your library is empty. Upload a song, or drop audio files here, to
          start listening.
        </p>
      ) : visibleSongs.length === 0 ? (
        <div className="library__empty">
          <p>
            {query.trim()
              ? `No songs match “${query.trim()}”.`
              : "No favorites yet. Tap the heart on a song to add it."}
          </p>
          <button
            type="button"
            className="btn-text"
            onClick={() => {
              setQuery("");
              setOnlyFavorites(false);
            }}
          >
            {query.trim() ? "Clear search" : "Show all songs"}
          </button>
        </div>
      ) : (
        view === "grid" ? (
          <div className="song-grid">
            {visibleSongs.map((song, index) => (
              <SongCard
                key={song.id}
                song={song}
                isActive={currentSong?.id === song.id}
                isPlaying={isPlaying}
                onPlay={() => handleRowPlay(song, index)}
                onQueue={() => {
                  addToQueue(song);
                  notify("Added to queue");
                }}
                onDelete={() => setPendingDelete(song)}
              />
            ))}
          </div>
        ) : (
          <div className="song-list-container">
            <div className="song-table-header" aria-hidden="true">
              <span className="th-cell th-num">#</span>
              <span className="th-cell th-cover"></span>
              <span className="th-cell th-title">TITLE</span>
              <span className="th-cell th-genre">GENRE</span>
              <span className="th-cell th-time">TIME</span>
              <span className="th-cell th-actions">ACTIONS</span>
            </div>
            <div className="song-list">
              {visibleSongs.map((song, index) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={index}
                  isActive={currentSong?.id === song.id}
                  isPlaying={isPlaying}
                  onPlay={() => handleRowPlay(song, index)}
                  onQueue={() => {
                    addToQueue(song);
                    notify("Added to queue");
                  }}
                  onPlayNext={() => {
                    playNextInQueue(song);
                    notify("Playing next");
                  }}
                  onDelete={() => setPendingDelete(song)}
                  onRename={(patch) => handleRename(song, patch)}
                  onUploadCover={(file) => handleUploadCover(song, file)}
                />
              ))}
            </div>
          </div>
        )
      )}

      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          <p>Drop audio files to add them to your library</p>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this song?"
        message={
          pendingDelete
            ? `“${pendingDelete.title}” will be removed from your library. This can't be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
