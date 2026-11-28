import type { CSSProperties } from "react";
import { backend } from "../lib/backend";
import { coverStyle } from "../lib/cover";

interface CoverProps {
  seed: string;
  title: string;
  thumbnailPath?: string | null;
  size: number | "fluid";
  className?: string;
}

export function Cover({ seed, title, thumbnailPath, size, className }: CoverProps) {
  const thumbUrl = backend.getThumbnailUrl(thumbnailPath ?? null);
  const style: CSSProperties =
    size === "fluid"
      ? {
          ...(thumbUrl ? {} : coverStyle(seed)),
          width: "100%",
          aspectRatio: "1",
          fontSize: "clamp(32px, 6vw, 56px)",
        }
      : {
          ...(thumbUrl ? {} : coverStyle(seed)),
          width: size,
          height: size,
          fontSize: Math.round(size * 0.42),
        };
  return (
    <div
      className={className ? `cover ${className}` : "cover"}
      style={style}
      aria-hidden="true"
    >
      {thumbUrl ? (
        <img className="cover__img" src={thumbUrl} alt="" />
      ) : (
        title.trim().charAt(0).toUpperCase()
      )}
    </div>
  );
}
