import { usePlayer } from "../../context/PlayerContext";
import { Cover } from "../Cover";
import { Spectrum } from "./Spectrum";
import { WaveMark } from "../icons";

export function NowPlaying() {
  const { currentSong } = usePlayer();

  if (!currentSong) {
    return (
      <aside className="stage stage--card stage--idle" aria-label="Now playing deck">
        <div className="stage__deck">
          <div className="stage__disc" aria-hidden="true">
            <div className="stage__disc-ring" />
            <div className="stage__disc-core">
              <WaveMark size={28} />
            </div>
          </div>
          <div className="stage__hero-badge">
            <span>Wavelength Deck</span>
          </div>
          <h1 className="stage__hero-title">Ready to Spin</h1>
          <p className="stage__hero-subtitle">
            Pick a track from your library or drop audio files anywhere to start listening.
          </p>
          <div className="stage__hero-chips">
            <span className="hero-chip">5-Band EQ</span>
            <span className="hero-chip">Live Spectrum</span>
            <span className="hero-chip">Cloud Sync</span>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="stage stage--card stage--playing" aria-label="Now playing">
      <div className="stage__playing-deck">
        <div className="stage__playing-top">
          <span className="stage__playing-badge">
            <span className="stage__live-dot" aria-hidden="true" />
            Now Playing
          </span>
        </div>
        <div className="stage__art-wrap">
          <Cover
            seed={currentSong.id}
            title={currentSong.title}
            thumbnailPath={currentSong.thumbnail_path}
            size="fluid"
            className="stage__cover"
          />
        </div>
        <div className="stage__text">
          <h1 className="stage__title">{currentSong.title}</h1>
          <p className="stage__subtitle">
            {[currentSong.artist || "Unknown artist", currentSong.album].filter(Boolean).join(" · ")}
          </p>
          {currentSong.genre && (
            <div className="stage__genre-tag">
              <span className="genre-badge">{currentSong.genre}</span>
            </div>
          )}
        </div>
        <div className="stage__visualizer">
          <Spectrum />
        </div>
      </div>
    </aside>
  );
}
