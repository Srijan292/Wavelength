import { usePlayer } from "../../context/PlayerContext";
import { Cover } from "../Cover";
import { Spectrum } from "./Spectrum";

export function NowPlaying() {
  const { currentSong } = usePlayer();

  return (
    <section className="stage" aria-label="Now playing">
      <div className="stage__head">
        {currentSong && (
          <Cover
            seed={currentSong.id}
            title={currentSong.title}
            thumbnailPath={currentSong.thumbnail_path}
            size={112}
            className="stage__cover"
          />
        )}
        <div className="stage__text">
          <h1 className={currentSong ? "stage__title" : "stage__title stage__title--idle"}>
            {currentSong ? currentSong.title : "Nothing playing"}
          </h1>
          <p className="stage__subtitle">
            {currentSong
              ? [currentSong.artist || "Unknown artist", currentSong.album, currentSong.genre]
                  .filter(Boolean)
                  .join(" · ")
              : "Pick a song from your library to start listening."}
          </p>
        </div>
      </div>
      <Spectrum />
    </section>
  );
}
