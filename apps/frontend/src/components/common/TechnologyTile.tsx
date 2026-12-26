import { TechLogo } from "./TechLogo";

interface TechnologyTileProps {
  name: string;
  iconKey: string;
  logoUrl?: string | null;
  selected?: boolean;
  onSelect?: () => void;
  size?: "md" | "sm";
}

/**
 * Containerless Technology Presentation:
 * - Zero permanent square boxes, borders, or backgrounds in default, hover, focus, or active states.
 * - Direct logo on parent surface with centered label below.
 * - Smooth scale + soft optical halo around logo only.
 */
export function TechnologyTile({
  name,
  iconKey,
  logoUrl,
  selected = false,
  onSelect,
  size = "md",
}: TechnologyTileProps) {
  const iconSizeClass = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  const labelClass = size === "sm" ? "text-[11px]" : "text-[12px]";
  const padClass = size === "sm" ? "px-1.5 py-2" : "px-2 py-2.5";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group flex flex-col items-center justify-start gap-2 ${padClass} appearance-none border-0 bg-transparent text-center outline-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] focus-visible:outline-offset-2`}
    >
      <span
        className={`inline-flex items-center justify-center transition-all duration-200 ease-out will-change-transform group-hover:scale-[1.1] group-hover:brightness-110 ${
          selected
            ? "scale-[1.1] brightness-110 drop-shadow-[0_0_12px_var(--glow-gold)]"
            : "group-hover:drop-shadow-[0_0_10px_var(--glow-gold)]"
        }`}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt=""
            className={`${iconSizeClass} object-contain`}
            loading="lazy"
          />
        ) : (
          <TechLogo iconKey={iconKey} className={iconSizeClass} />
        )}
      </span>

      <span
        className={`${labelClass} leading-tight font-medium tracking-tight transition-colors duration-200 ${
          selected
            ? "text-[var(--accent-gold)]"
            : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
        }`}
      >
        {name}
      </span>
    </button>
  );
}
