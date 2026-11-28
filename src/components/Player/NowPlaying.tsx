import { usePlayer } from "../../context/PlayerContext";
import { Cover } from "../Cover";
import { Spectrum } from "./Spectrum";
import { WaveMark } from "../icons";

export function NowPlaying() {
  const { currentSong } = usePlayer();

  if (!currentSong) {
    return (
      <section className="stage stage--card stage--idle" aria-label="Welcome">
        <div className="stage__hero">
          <div className="stage__hero-badge">
            <WaveMark size={18} />
            <span>Wavelength Audio</span>
          </div>
          <h1 className="stage__hero-title">Your Sound, Elevated.</h1>
          <p className="stage__hero-subtitle">
            Lossless cloud streaming with 5-band studio equalization, real-time audio visualization, and instant sync.
          </p>
          <div className="stage__hero-chips">
            <span className="hero-chip">✦ 5-Band Studio EQ</span>
            <span className="hero-chip">✦ Real-time Visualizer</span>
            <span className="hero-chip">✦ Supabase Cloud Storage</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="stage stage--card stage--playing" aria-label="Now playing">
      <div className="stage__head">
        <Cover
          seed={currentSong.id}
          title={currentSong.title}
          thumbnailPath={currentSong.thumbnail_path}
          size={120}
          className="stage__cover"
        />
        <div className="stage__text">
          <div className="stage__playing-badge">Now Playing</div>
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
      </div>
      <div className="stage__visualizer">
        <Spectrum />
      </div>
    </section>
  );
}
