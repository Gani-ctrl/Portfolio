import { useId } from "react";

export type SocialBrandKey = "instagram" | "linkedin" | "github" | "discord" | "x";

interface SocialBrandIconProps {
  platform: SocialBrandKey;
  variant?: "brand" | "mono";
  className?: string;
}

/**
 * Transparent authentic brand marks with zero surrounding container boxes.
 */
export function SocialBrandIcon({
  platform,
  variant = "brand",
  className = "h-10 w-10",
}: SocialBrandIconProps) {
  const igGradId = useId();

  if (platform === "instagram") {
    if (variant === "mono") {
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="5.5"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" />
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={igGradId} x1="4" y1="32" x2="32" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEDA75" />
            <stop offset="28%" stopColor="#FA7E1E" />
            <stop offset="56%" stopColor="#D62976" />
            <stop offset="82%" stopColor="#962FBF" />
            <stop offset="100%" stopColor="#4F5BD5" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="30" height="30" rx="9" fill={`url(#${igGradId})`} />
        <rect
          x="8.2"
          y="8.2"
          width="19.6"
          height="19.6"
          rx="5.8"
          stroke="#FFFFFF"
          strokeWidth="2.2"
        />
        <circle cx="18" cy="18" r="4.5" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="23.9" cy="12.1" r="1.35" fill="#FFFFFF" />
      </svg>
    );
  }

  if (platform === "linkedin") {
    if (variant === "mono") {
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="3.8"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M8.1 10.6V16.8M8.1 7.6V7.85"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M11.7 16.8V10.7M11.7 12.7C11.7 11.4 12.7 10.5 14 10.5C15.3 10.5 16.1 11.4 16.1 13V16.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
        <rect x="3" y="3" width="30" height="30" rx="7.5" fill="#0A66C2" />
        <path
          d="M11.6 15.2V25.2M11.6 10.5V10.8"
          stroke="#FFFFFF"
          strokeWidth="2.9"
          strokeLinecap="round"
        />
        <path
          d="M16.8 25.2V15.4M16.8 18.4C16.8 16.4 18.3 15.1 20.4 15.1C22.5 15.1 23.9 16.5 23.9 19V25.2"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (platform === "github") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.48 2 2 6.58 2 12.23C2 16.75 4.86 20.58 8.84 21.93C9.34 22.02 9.52 21.71 9.52 21.44C9.52 21.2 9.51 20.41 9.51 19.56C6.99 20.03 6.34 18.93 6.14 18.36C6.03 18.06 5.54 17.16 5.12 16.92C4.77 16.73 4.27 16.26 5.11 16.25C5.9 16.24 6.46 16.99 6.65 17.3C7.55 18.83 8.98 18.4 9.56 18.14C9.65 17.47 9.91 17.02 10.2 16.77C7.97 16.51 5.63 15.63 5.63 11.71C5.63 10.6 6.02 9.68 6.66 8.97C6.56 8.71 6.21 7.64 6.76 6.2C6.76 6.2 7.6 5.93 9.52 7.25C10.32 7.02 11.17 6.91 12.02 6.91C12.87 6.91 13.72 7.02 14.52 7.25C16.44 5.92 17.28 6.2 17.28 6.2C17.83 7.64 17.48 8.71 17.38 8.97C18.02 9.68 18.41 10.59 18.41 11.71C18.41 15.64 16.06 16.51 13.82 16.77C14.19 17.09 14.51 17.71 14.51 18.67C14.51 20.04 14.5 21.14 14.5 21.44C14.5 21.71 14.68 22.03 15.19 21.93C19.15 20.58 22 16.74 22 12.23C22 6.58 17.52 2 12 2Z"
        />
      </svg>
    );
  }

  if (platform === "x") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  // Discord Official Clyde Mark
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={variant === "mono" ? "currentColor" : "#5865F2"}
      aria-hidden="true"
    >
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}
