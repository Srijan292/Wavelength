import { WaveMark } from "../icons";

interface SplashScreenProps {
  exiting: boolean;
}

export function SplashScreen({ exiting }: SplashScreenProps) {
  return (
    <div
      className={exiting ? "splash splash--exit" : "splash"}
      aria-hidden="true"
    >
      <div className="splash__inner">
        <div className="splash__mark">
          <WaveMark size={48} animated />
        </div>
        <span className="splash__wordmark">Wavelength</span>
        <div className="splash__bars">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
