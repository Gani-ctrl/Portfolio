import type { CertificateLogoKey } from "@portfolio/shared-types";

interface CertLogoProps {
  logoKey: CertificateLogoKey;
  className?: string;
}

export function CertLogo({ logoKey, className = "h-8 w-auto" }: CertLogoProps) {
  if (logoKey === "aws") {
    return (
      <svg viewBox="0 0 88 38" className={className} fill="none" aria-hidden="true">
        <text
          x="44"
          y="19"
          textAnchor="middle"
          fill="currentColor"
          className="text-[var(--text-primary)]"
          fontSize="19"
          fontWeight="800"
          fontFamily="Inter, sans-serif"
          letterSpacing="-0.5"
        >
          aws
        </text>
        <path
          d="M16 26C33 34.5 55 34.5 72 25.5"
          stroke="#FF9900"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M66.5 23.2L73.5 24.4L70.8 31"
          stroke="#FF9900"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (logoKey === "servicenow") {
    return (
      <svg viewBox="0 0 116 32" className={className} fill="none" aria-hidden="true">
        <text
          x="6"
          y="22"
          fill="currentColor"
          className="text-[var(--text-primary)]"
          fontSize="17"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
          letterSpacing="-0.4"
        >
          servicen
        </text>
        <circle cx="80" cy="17.2" r="5.2" stroke="#4FBF9F" strokeWidth="2.5" />
        <text
          x="87"
          y="22"
          fill="currentColor"
          className="text-[var(--text-primary)]"
          fontSize="17"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
          letterSpacing="-0.4"
        >
          w
        </text>
      </svg>
    );
  }

  if (logoKey === "salesforce") {
    return (
      <svg viewBox="0 0 92 48" className={className} fill="none" aria-hidden="true">
        <path
          d="M27.5 39H66.5C74.2 39 80 33.4 80 26.2C80 19.8 75.3 14.5 69.1 13.7C66.6 8.3 61.1 5 54.8 5C48.3 5 42.8 8.7 40.3 14.1C38.5 13 36.2 12.4 33.8 12.4C27.2 12.4 22 17.5 22 23.9C22 24.4 22.1 24.9 22.2 25.4C17.2 26.2 13.5 30.2 13.5 35.1C13.5 37.3 14.5 39 17.5 39H27.5Z"
          fill="#00A1E0"
        />
        <text
          x="48"
          y="27"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
        >
          salesforce
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 84 36" className={className} fill="none" aria-hidden="true">
      <circle
        cx="42"
        cy="18"
        r="14"
        fill="var(--surface-2)"
        stroke="var(--accent-gold)"
        strokeWidth="1.6"
      />
      <path
        d="M36 18.2L40.2 22.2L48.5 13.8"
        stroke="var(--accent-gold)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
