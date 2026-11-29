interface IconProps {
  size?: number;
}

function Svg({
  size = 16,
  children,
  className,
}: IconProps & { children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export function PlayIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path
        d="M3 2.2c0-.9 1-1.4 1.7-.9l9 5.8c.6.4.6 1.3 0 1.7l-9 5.8c-.7.5-1.7 0-1.7-.9V2.2z"
        fill="currentColor"
      />
    </Svg>
  );
}

export function PauseIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="3" y="2" width="4" height="12" rx="1" fill="currentColor" />
      <rect x="9" y="2" width="4" height="12" rx="1" fill="currentColor" />
    </Svg>
  );
}

export function PrevIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="2" y="2" width="2" height="12" fill="currentColor" />
      <path
        d="M13 2.6c0-.8-.9-1.2-1.5-.8l-7 5.4c-.5.4-.5 1.2 0 1.6l7 5.4c.6.4 1.5 0 1.5-.8V2.6z"
        fill="currentColor"
      />
    </Svg>
  );
}

export function NextIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="12" y="2" width="2" height="12" fill="currentColor" />
      <path
        d="M3 2.6c0-.8.9-1.2 1.5-.8l7 5.4c.5.4.5 1.2 0 1.6l-7 5.4c-.6.4-1.5 0-1.5-.8V2.6z"
        fill="currentColor"
      />
    </Svg>
  );
}

export function VolumeIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M2 6h2.5L8 3v10L4.5 10H2V6z" fill="currentColor" />
      <path
        d="M10.5 5.5a3.5 3.5 0 0 1 0 5"
        stroke="currentColor"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function QueueIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path
        d="M2 4h9M2 8h9M2 12h5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M11.5 9.6v4.2l3-2.1-3-2.1z" fill="currentColor" />
    </Svg>
  );
}

export function CloseIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path
        d="M3.5 3.5l9 9M12.5 3.5l-9 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function SpinnerIcon({ size }: IconProps) {
  return (
    <Svg size={size} className="spinner">
      <circle
        cx="8"
        cy="8"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="28 10"
      />
    </Svg>
  );
}

/** The product mark: one cycle of a sine wave (or a seamless traveling wave when `animated`). */
export function WaveMark({
  size = 22,
  animated = false,
}: IconProps & { animated?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 12"
      width={size}
      height={size / 2}
      aria-hidden="true"
      focusable="false"
      className={animated ? "wave-mark wave-mark--animated" : "wave-mark"}
    >
      <path
        className="wave-mark__path"
        d={
          animated
            ? "M-14 6c2.5-6 5-6 7.5 0s5 6 7.5 0 5-6 7.5 0 5 6 7.5 0 5-6 7.5 0 5 6 7.5 0"
            : "M1 6c2.5-6 5-6 7.5 0s5 6 7.5 0 5-6 7.5 0"
        }
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

const strokeProps = {
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
};

export function ShuffleIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M2 4.5h2.2c3.3 0 4.3 7 7.6 7H14M2 11.5h2.2c1 0 1.8-.5 2.4-1.2M9.4 5.7c.6-.7 1.4-1.2 2.4-1.2H14" {...strokeProps} />
      <path d="M12 2.5l2 2-2 2M12 9.5l2 2-2 2" {...strokeProps} />
    </Svg>
  );
}

export function RepeatIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M3 7.5V7a2 2 0 0 1 2-2h8M13 8.5V9a2 2 0 0 1-2 2H3" {...strokeProps} />
      <path d="M11 3l2 2-2 2M5 9l-2 2 2 2" {...strokeProps} />
    </Svg>
  );
}

export function RepeatOneIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M3 7.5V7a2 2 0 0 1 2-2h8M13 8.5V9a2 2 0 0 1-2 2H3" {...strokeProps} />
      <path d="M11 3l2 2-2 2M5 9l-2 2 2 2" {...strokeProps} />
      <path d="M7.2 6.9l1.1-.8v3.8" {...strokeProps} strokeWidth={1.2} />
    </Svg>
  );
}

export function MutedIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M2 6h2.5L8 3v10L4.5 10H2V6z" fill="currentColor" />
      <path d="M10.5 6l3.5 4M14 6l-3.5 4" {...strokeProps} />
    </Svg>
  );
}

export function EqIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M3 2v12M8 2v12M13 2v12" {...strokeProps} />
      <circle cx="3" cy="10" r="1.9" fill="currentColor" />
      <circle cx="8" cy="5" r="1.9" fill="currentColor" />
      <circle cx="13" cy="8.5" r="1.9" fill="currentColor" />
    </Svg>
  );
}

/** Half-filled circle: the usual "appearance" glyph. */
export function ContrastIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <circle cx="8" cy="8" r="6" {...strokeProps} />
      <path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor" />
    </Svg>
  );
}

export function HeartIcon({ size, filled }: IconProps & { filled?: boolean }) {
  return (
    <Svg size={size}>
      <path
        d="M8 13.6S2.2 10.2 2.2 6.2A3 3 0 0 1 8 5a3 3 0 0 1 5.8 1.2c0 4-5.8 7.4-5.8 7.4z"
        {...strokeProps}
        fill={filled ? "currentColor" : "none"}
      />
    </Svg>
  );
}

export function MoonIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M12.8 9.6A5.3 5.3 0 0 1 6.4 3.2a5.3 5.3 0 1 0 6.4 6.4z" {...strokeProps} />
    </Svg>
  );
}

export function MoreIcon({ size }: IconProps) {
  return (
    <Svg size={size}>
      <circle cx="8" cy="3.5" r="1.3" fill="currentColor" />
      <circle cx="8" cy="8" r="1.3" fill="currentColor" />
      <circle cx="8" cy="12.5" r="1.3" fill="currentColor" />
    </Svg>
  );
}

export function GoogleIcon({ size = 18 }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}
