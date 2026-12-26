interface TechLogoProps {
  iconKey: string;
  className?: string;
}

/**
 * Official SVG technology marks.
 * Light/Dark neutral logos (Next.js, Express.js, Prisma, GitHub, Shadcn, Rive)
 * use `currentColor` bound to `var(--text-primary)` so they remain crisp on both
 * Obsidian Black and Pearl White surfaces without wrapping containers.
 */
export function TechLogo({ iconKey, className = "h-8 w-8" }: TechLogoProps) {
  switch (iconKey) {
    case "react":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.2" fill="#61DAFB" />
          <g stroke="#61DAFB" strokeWidth="1.25">
            <ellipse cx="12" cy="12" rx="10" ry="4.1" />
            <ellipse cx="12" cy="12" rx="10" ry="4.1" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="10" ry="4.1" transform="rotate(120 12 12)" />
          </g>
        </svg>
      );
    case "nextjs":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--text-primary)]`}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="9.75"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          <path
            d="M8.5 16.5V7.5L16.8 18.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 7.5V13.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "typescript":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#3178C6" />
          <path
            d="M7 10.6H12.2M9.6 10.6V17.4M17.9 11.4C17.2 10.7 16.2 10.4 15.2 10.6C13.9 10.8 13.5 12 14.3 12.8C15 13.4 17.8 13.7 18.2 15.2C18.6 16.7 17.3 17.8 15.4 17.6C14.3 17.5 13.5 17 13 16.4"
            stroke="#FFFFFF"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "javascript":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#F7DF1E" />
          <path
            d="M10.8 10.5V15.6C10.8 17 10 17.7 8.8 17.7C8 17.7 7.4 17.4 7 16.8M17.8 11.2C17.2 10.5 16.2 10.3 15.2 10.5C14 10.8 13.6 12 14.4 12.8C15.1 13.4 17.7 13.7 18 15.3C18.3 16.7 17.1 17.7 15.4 17.6C14.2 17.5 13.4 17 13 16.3"
            stroke="#111827"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "tailwindcss":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 6.2C9.3 6.2 7.6 7.55 6.95 10.25C7.95 8.9 9.1 8.4 10.4 8.75C11.15 8.95 11.68 9.5 12.27 10.1C13.23 11.08 14.34 12.2 16.75 12.2C19.45 12.2 21.15 10.85 21.8 8.15C20.8 9.5 19.65 10 18.35 9.65C17.6 9.45 17.07 8.9 16.48 8.3C15.52 7.32 14.41 6.2 12 6.2ZM6.25 12.2C3.55 12.2 1.85 13.55 1.2 16.25C2.2 14.9 3.35 14.4 4.65 14.75C5.4 14.95 5.93 15.5 6.52 16.1C7.48 17.08 8.59 18.2 11 18.2C13.7 18.2 15.4 16.85 16.05 14.15C15.05 15.5 13.9 16 12.6 15.65C11.85 15.45 11.32 14.9 10.73 14.3C9.77 13.32 8.66 12.2 6.25 12.2Z"
            fill="#38BDF8"
          />
        </svg>
      );
    case "shadcn":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--text-primary)]`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M19.5 11.5L11.5 19.5M17.5 5.5L5.5 17.5"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case "html5":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4 3L5.45 19.1L12 21L18.55 19.1L20 3H4Z" fill="#E34F26" />
          <path d="M12 4.3V19.6L17.3 18.1L18.5 4.3H12Z" fill="#EF652A" />
          <path
            d="M16.6 8H9.2L9.5 11H16.3L15.7 16.4L12 17.4L8.3 16.4L8.05 13.8H10.1L10.25 15L12 15.5L13.75 15L13.95 12.9H7.7L7.1 6.1H16.8L16.6 8Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case "css3":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4 3L5.45 19.1L12 21L18.55 19.1L20 3H4Z" fill="#1572B6" />
          <path d="M12 4.3V19.6L17.3 18.1L18.5 4.3H12Z" fill="#33A9DC" />
          <path
            d="M7.3 6.2H16.7L16.4 8.2H11.5L16.2 10.1L15.7 16.4L12 17.4L8.3 16.4L8.05 13.8H10.05L10.25 15L12 15.5L13.8 15L14 12H8L7.8 10.1H13.6L7.5 8.1L7.3 6.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case "nodejs":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 2.2L20.5 7.1V16.9L12 21.8L3.5 16.9V7.1L12 2.2Z"
            fill="#5FA04E"
            fillOpacity="0.16"
            stroke="#5FA04E"
            strokeWidth="1.6"
          />
          <text
            x="12"
            y="14.2"
            textAnchor="middle"
            fill="#5FA04E"
            fontSize="7"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
          >
            JS
          </text>
        </svg>
      );
    case "expressjs":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--text-primary)]`}
          fill="none"
          aria-hidden="true"
        >
          <text
            x="12"
            y="15.5"
            textAnchor="middle"
            fill="currentColor"
            fontSize="11.5"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
            letterSpacing="-0.5"
          >
            ex
          </text>
        </svg>
      );
    case "nestjs":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M5.5 16.5C3.8 13.8 4.4 9.5 7.2 7.2C8.6 6 10.5 5.4 12.2 5.4C14.7 5.4 17 6.8 18.2 9.1C19.6 11.7 19.2 15.1 17 17.2C15.5 18.6 13.2 19.2 11 18.8C12.8 18.1 14 16.4 14 14.5C14 12.1 12.1 10.2 9.8 10.2C8.2 10.2 6.8 11.1 6.1 12.4C5.6 13.4 5.4 14.9 5.5 16.5Z"
            fill="#E0234E"
          />
          <circle cx="9.6" cy="13.8" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case "python":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M11.9 3C8.8 3 9 4.35 9 4.35V6.6H12.1V7.3H7.7C7.7 7.3 5.5 7.05 5.5 10.2C5.5 13.35 7.4 13.25 7.4 13.25H8.6V11.3C8.6 11.3 8.55 9.4 10.45 9.4H13.85C13.85 9.4 15.6 9.42 15.6 7.7V4.75C15.6 4.75 15.88 3 11.9 3Z"
            fill="#3776AB"
          />
          <path
            d="M12.1 21C15.2 21 15 19.65 15 19.65V17.4H11.9V16.7H16.3C16.3 16.7 18.5 16.95 18.5 13.8C18.5 10.65 16.6 10.75 16.6 10.75H15.4V12.7C15.4 12.7 15.45 14.6 13.55 14.6H10.15C10.15 14.6 8.4 14.58 8.4 16.3V19.25C8.4 19.25 8.12 21 12.1 21Z"
            fill="#FFD43B"
          />
          <circle cx="10.4" cy="4.9" r="0.65" fill="#FFFFFF" />
          <circle cx="13.6" cy="19.1" r="0.65" fill="#3776AB" />
        </svg>
      );
    case "fastapi":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#009688" />
          <path d="M12.9 6.2L8.4 13H12L11.1 17.8L15.6 11H12L12.9 6.2Z" fill="#FFFFFF" />
        </svg>
      );
    case "rest-apis":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--accent-gold)]`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8.5 6.5C7 6.5 6.5 7.3 6.5 8.6V10.1C6.5 11.1 5.9 11.6 5 11.9C5.9 12.2 6.5 12.7 6.5 13.7V15.4C6.5 16.7 7 17.5 8.5 17.5M15.5 6.5C17 6.5 17.5 7.3 17.5 8.6V10.1C17.5 11.1 18.1 11.6 19 11.9C18.1 12.2 17.5 12.7 17.5 13.7V15.4C17.5 16.7 17 17.5 15.5 17.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="12" r="1" fill="currentColor" />
          <circle cx="13.8" cy="12" r="1" fill="currentColor" />
        </svg>
      );
    case "postgresql":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M17.2 7.2C16.2 5 14 4 12 4C9.5 4 7.4 5.4 6.8 7.5C6.2 9.5 6.9 12.6 8.3 14.3L8.8 18.4C8.9 19.3 9.7 20 10.6 20H11.5C12.2 20 12.7 19.4 12.7 18.7V15.6C14 15.6 15.1 15 15.8 14L17 16.6C17.4 17.5 18.5 17.7 19.1 17C19.8 16.2 19.7 14.9 18.9 13.8C19.6 11.6 18.6 9.3 17.2 7.2Z"
            fill="#336791"
            fillOpacity="0.22"
            stroke="#5C9DFF"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <circle cx="14.3" cy="8.5" r="0.9" fill="#5C9DFF" />
        </svg>
      );
    case "mongodb":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 3.2C12 3.2 16.6 7.4 16.6 12.6C16.6 16.2 14.3 18.6 12 19.6C9.7 18.6 7.4 16.2 7.4 12.6C7.4 7.4 12 3.2 12 3.2Z"
            fill="#47A248"
          />
          <path
            d="M12 19.6V21.5M12 7.5V19.6"
            stroke="#8AE28B"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "prisma":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--text-primary)]`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12.3 3.5L5.2 15.8L9.8 20L18.8 17.2L12.3 3.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12.3 3.5L9.8 20" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "redis":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M12 5L19.5 8.5L12 12L4.5 8.5L12 5Z" fill="#DC382D" />
          <path
            d="M4.5 12L12 15.5L19.5 12"
            stroke="#DC382D"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 15.5L12 19L19.5 15.5"
            stroke="#DC382D"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "pytorch":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M15.8 6.4C18.3 8.8 18.6 12.8 16.3 15.6C14 18.3 9.9 18.6 7.2 16.3C4.5 14 4.2 10 6.5 7.2L12 2.4V6.2"
            stroke="#EE4C2C"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="15.3" cy="6.6" r="1.4" fill="#EE4C2C" />
        </svg>
      );
    case "huggingface":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="11.5" r="7.5" fill="#FFD21E" />
          <circle cx="9.4" cy="10.2" r="1" fill="#1F2937" />
          <circle cx="14.6" cy="10.2" r="1" fill="#1F2937" />
          <path
            d="M9 13.1C9.8 14.5 11 15 12 15C13 15 14.2 14.5 15 13.1"
            stroke="#1F2937"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M6.4 15.2C5.4 15.8 5.2 17 6 17.8C6.7 18.5 7.9 18.3 8.6 17.5M17.6 15.2C18.6 15.8 18.8 17 18 17.8C17.3 18.5 16.1 18.3 15.4 17.5"
            stroke="#F59E0B"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "transformers":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="6.5" cy="7.5" r="2.2" fill="#67D9E8" />
          <circle cx="17.5" cy="7.5" r="2.2" fill="#5C9DFF" />
          <circle cx="12" cy="17.2" r="2.4" fill="#E9BD72" />
          <path
            d="M8.5 8.5L15.5 8.5M7.5 9.5L11 15M16.5 9.5L13 15"
            stroke="#8290A3"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "tinybert":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect
            x="6.5"
            y="6.5"
            width="11"
            height="11"
            rx="2.4"
            stroke="#9585D8"
            strokeWidth="1.65"
          />
          <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="#9585D8" />
          <path
            d="M9.5 4V6.5M14.5 4V6.5M9.5 17.5V20M14.5 17.5V20M4 9.5H6.5M4 14.5H6.5M17.5 9.5H20M17.5 14.5H20"
            stroke="#67D9E8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "aws":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <text
            x="12"
            y="12.6"
            textAnchor="middle"
            fill="currentColor"
            className="text-[var(--text-primary)]"
            fontSize="7.4"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
          >
            aws
          </text>
          <path
            d="M6.2 15.8C9.8 18 14.4 18 17.8 15.6"
            stroke="#FF9900"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M16.2 14.9L18.4 15.3L17.6 17.4"
            stroke="#FF9900"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "cloudflare-r2":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M17.5 16.5H7.2C5.2 16.5 3.6 15 3.6 13.1C3.6 11.4 4.8 10 6.4 9.7C7.1 7.4 9.3 5.8 11.9 5.8C14.8 5.8 17.2 7.9 17.6 10.6C19.3 10.9 20.5 12.2 20.5 13.8C20.5 15.3 19.2 16.5 17.5 16.5Z"
            fill="#F38020"
          />
        </svg>
      );
    case "neon":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect
            x="4.5"
            y="4.5"
            width="15"
            height="15"
            rx="3.4"
            stroke="#34D399"
            strokeWidth="1.75"
          />
          <path
            d="M8.5 15.8V8.2L15.5 15.8V8.2"
            stroke="#34D399"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "upstash":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M6.5 13.5C6.5 10.2 9.1 7.5 12.5 7.5C14.4 7.5 16.1 8.4 17.2 9.8M8.8 16.5C8.8 14.3 10.6 12.5 12.8 12.5C14.2 12.5 15.5 13.3 16.2 14.4M12 18.2H14.5"
            stroke="#00E9A3"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
    case "git":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect
            x="4.2"
            y="12"
            width="11"
            height="11"
            rx="2"
            transform="rotate(-45 4.2 12)"
            fill="#F05032"
          />
          <circle cx="12" cy="8.8" r="1.35" fill="#FFFFFF" />
          <circle cx="12" cy="15.2" r="1.35" fill="#FFFFFF" />
          <circle cx="15.2" cy="12" r="1.35" fill="#FFFFFF" />
          <path d="M12 10.1V13.9M12 12H13.9" stroke="#FFFFFF" strokeWidth="1.3" />
        </svg>
      );
    case "github":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--text-primary)]`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.5C6.75 2.5 2.5 6.85 2.5 12.22C2.5 16.52 5.22 20.17 8.99 21.45C9.46 21.54 9.63 21.24 9.63 20.99C9.63 20.76 9.62 20.03 9.62 19.22C7.24 19.67 6.62 18.63 6.43 18.08C6.32 17.8 5.86 16.95 5.46 16.72C5.13 16.54 4.66 16.1 5.45 16.09C6.19 16.08 6.72 16.79 6.9 17.08C7.75 18.53 9.11 18.12 9.66 17.87C9.75 17.24 9.99 16.82 10.26 16.58C8.15 16.34 5.94 15.5 5.94 11.79C5.94 10.74 6.31 9.87 6.92 9.2C6.82 8.95 6.49 7.94 7.01 6.58C7.01 6.58 7.81 6.32 9.63 7.57C10.39 7.36 11.2 7.25 12 7.25C12.8 7.25 13.61 7.36 14.37 7.57C16.19 6.31 16.99 6.58 16.99 6.58C17.51 7.94 17.18 8.95 17.08 9.2C17.69 9.87 18.06 10.73 18.06 11.79C18.06 15.51 15.84 16.34 13.73 16.58C14.07 16.88 14.36 17.46 14.36 18.36C14.36 19.65 14.35 20.68 14.35 20.99C14.35 21.25 14.52 21.55 15 21.45C18.78 20.17 21.5 16.51 21.5 12.22C21.5 6.85 17.25 2.5 12 2.5Z"
          />
        </svg>
      );
    case "postman":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" fill="#FF6C37" />
          <path
            d="M14.8 9.2L9.4 13.6L11.2 15.2L16.4 10.8M14.6 8.4L16.8 10.6"
            stroke="#FFFFFF"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "figma":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M9.25 3H12V8.5H9.25C7.73122 8.5 6.5 7.26878 6.5 5.75C6.5 4.23122 7.73122 3 9.25 3Z"
            fill="#F24E1E"
          />
          <path
            d="M12 3H14.75C16.2688 3 17.5 4.23122 17.5 5.75C17.5 7.26878 16.2688 8.5 14.75 8.5H12V3Z"
            fill="#FF7262"
          />
          <path
            d="M9.25 8.5H12V14H9.25C7.73122 14 6.5 12.7688 6.5 11.25C6.5 9.73122 7.73122 8.5 9.25 8.5Z"
            fill="#A259FF"
          />
          <circle cx="14.75" cy="11.25" r="2.75" fill="#1ABCFE" />
          <path
            d="M9.25 14H12V16.75C12 18.2688 10.7688 19.5 9.25 19.5C7.73122 19.5 6.5 18.2688 6.5 16.75C6.5 15.2312 7.73122 14 9.25 14Z"
            fill="#0ACF83"
          />
        </svg>
      );
    case "gsap":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M13.6 3.5L6.5 13H11.6L10.4 20.5L17.5 11H12.4L13.6 3.5Z"
            fill="#88CE02"
          />
        </svg>
      );
    case "motion":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M4.5 17L8.2 7H11.4L7.7 17H4.5ZM10.4 17L14.1 7H17.3L13.6 17H10.4ZM16.3 17L18.4 11.4H21.2L19.1 17H16.3Z"
            fill="#E9BD72"
          />
        </svg>
      );
    case "rive":
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${className} text-[var(--text-primary)]`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7 18V6.5H13.4C15.5 6.5 17 7.8 17 9.8C17 11.5 15.8 12.7 14 13L17.4 18"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "lottie":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.2" stroke="#00DDB3" strokeWidth="1.8" />
          <path
            d="M9 12.8C9.8 10.6 11.2 9.4 14.8 9"
            stroke="#00DDB3"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke="var(--accent-gold)" strokeWidth="1.6" />
        </svg>
      );
  }
}
