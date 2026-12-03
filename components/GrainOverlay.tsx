import { useId } from "react";

/**
 * Tactile paper/leather grain overlay using inline SVG feTurbulence.
 * Applied at low opacity over #E9F5DB editorial surfaces per DESIGN_RULES.md.
 */
export function GrainOverlay({ className = "" }: { className?: string }) {
  const rawId = useId();
  const filterId = `grain-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full opacity-[0.035] ${className}`}
    >
      <filter id={filterId}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.82"
          numOctaves="3"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${filterId})`} />
    </svg>
  );
}
