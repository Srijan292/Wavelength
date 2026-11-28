import { useFavorites } from "../../context/FavoritesContext";
import type { Song } from "../../lib/backend";
import { formatDuration } from "../../lib/format";
import { Cover } from "../Cover";
import { HeartIcon, PauseIcon, PlayIcon } from "../icons";

interface SongCardProps {
  song: Song;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: () => void;
  onQueue: () => void;
  onDelete: () => void;
}

/** The grid-view counterpart of SongRow. Renaming stays in the list view. */
export function SongCard({ song, isActive, isPlaying, onPlay, onQueue, onDelete }: SongCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(song.id);
  const showPause = isActive && isPlaying;

  return (
    <div className={isActive ? "song-card song-card--active" : "song-card"}>
      <div className="song-card__art">
        <Cover seed={song.id} title={song.title} thumbnailPath={song.thumbnail_path} size="fluid" />
        <button
          type="button"
          className="song-card__play"
          onClick={onPlay}
          aria-label={showPause ? `Pause ${song.title}` : `Play ${song.title}`}
        >
          {showPause ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </button>
        <button
          type="button"
          className={
            favorite
              ? "btn-icon btn-icon--small song-card__heart song-card__heart--on"
              : "btn-icon btn-icon--small song-card__heart"
          }
          onClick={() => toggleFavorite(song.id)}
          aria-label={
            favorite ? `Remove ${song.title} from favorites` : `Add ${song.title} to favorites`
          }
          aria-pressed={favorite}
        >
          <HeartIcon filled={favorite} />
        </button>
      </div>
      <span className="song-card__title">{song.title}</span>
      <span className="song-card__artist">
        {song.artist || "Unknown artist"} · {formatDuration(song.duration)}
      </span>
      <div className="song-card__actions">
        <button type="button" className="btn-text" onClick={onQueue}>
          Queue
        </button>
        <button type="button" className="btn-text btn-text--danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
