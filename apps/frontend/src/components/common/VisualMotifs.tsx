import { useState } from "react";
import type { RoleDto, RoleSlug } from "@portfolio/shared-types";

interface RoleIllustrationProps {
  roleId: RoleSlug;
  roleTitle?: string;
  icon?: RoleDto["icon"];
  imageUrl?: string | null;
}

export function RoleIllustration({
  roleId,
  roleTitle,
  icon,
  imageUrl,
}: RoleIllustrationProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  const normalizedImageUrl = imageUrl?.trim() || null;
  const shouldRenderUploadedImage =
    Boolean(normalizedImageUrl) && failedUrl !== normalizedImageUrl;

  if (shouldRenderUploadedImage && normalizedImageUrl) {
    const isLoaded = loadedUrl === normalizedImageUrl;
    return (
      <div className="mt-5 flex w-full items-center justify-center">
        <img
          src={normalizedImageUrl}
          alt={roleTitle ? `${roleTitle} illustration` : "Role illustration"}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedUrl(normalizedImageUrl)}
          onError={() => setFailedUrl(normalizedImageUrl)}
          className={`h-44 w-full max-w-[290px] object-contain transition-opacity duration-300 sm:h-48 sm:max-w-[320px] lg:h-[212px] lg:max-w-full ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  const visualKind =
    roleId === "ui-ux-developer" ||
    roleId === "full-stack-developer" ||
    roleId === "software-developer" ||
    roleId === "ai-engineer"
      ? roleId
      : icon === "palette"
        ? "ui-ux-developer"
        : icon === "laptop"
          ? "software-developer"
          : icon === "cpu"
            ? "ai-engineer"
            : "full-stack-developer";

  return (
    <div className="relative mt-6 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 p-4">
      <svg
        viewBox="0 0 340 170"
        className="h-36 w-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`role-glow-${roleId}`} cx="0.5" cy="0.55" r="0.5">
            <stop
              offset="0%"
              stopColor={
                visualKind === "ui-ux-developer"
                  ? "var(--accent-gold)"
                  : visualKind === "full-stack-developer"
                    ? "var(--accent-blue)"
                    : visualKind === "software-developer"
                      ? "var(--accent-gold-soft)"
                      : "var(--accent-violet)"
              }
              stopOpacity="0.26"
            />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="340" height="170" fill={`url(#role-glow-${roleId})`} />

        {visualKind === "ui-ux-developer" && (
          <>
            <rect
              x="46"
              y="28"
              width="190"
              height="112"
              rx="12"
              fill="var(--surface-1)"
              stroke="var(--accent-gold)"
              strokeOpacity="0.5"
            />
            <rect x="64" y="46" width="68" height="10" rx="5" fill="var(--accent-gold)" fillOpacity="0.5" />
            <rect x="64" y="66" width="154" height="44" rx="8" fill="var(--surface-3)" />
            <rect
              x="164"
              y="56"
              width="126"
              height="82"
              rx="12"
              fill="var(--surface-2)"
              stroke="var(--border-strong)"
            />
            <circle cx="192" cy="84" r="12" fill="var(--accent-gold)" fillOpacity="0.28" stroke="var(--accent-gold)" />
            <rect x="212" y="76" width="60" height="7" rx="3.5" fill="var(--text-primary)" fillOpacity="0.35" />
            <rect x="212" y="90" width="46" height="6" rx="3" fill="var(--text-secondary)" fillOpacity="0.28" />
          </>
        )}

        {visualKind === "full-stack-developer" && (
          <>
            <rect
              x="42"
              y="24"
              width="256"
              height="34"
              rx="8"
              fill="var(--surface-1)"
              stroke="var(--accent-blue)"
              strokeOpacity="0.48"
            />
            <circle cx="62" cy="41" r="5" fill="var(--accent-blue)" />
            <rect x="78" y="37" width="90" height="8" rx="4" fill="var(--text-primary)" fillOpacity="0.3" />
            <rect
              x="42"
              y="70"
              width="120"
              height="74"
              rx="10"
              fill="var(--surface-1)"
              stroke="var(--border-medium)"
            />
            <rect x="56" y="86" width="92" height="8" rx="4" fill="var(--accent-blue)" fillOpacity="0.5" />
            <rect x="56" y="102" width="76" height="7" rx="3.5" fill="var(--text-secondary)" fillOpacity="0.28" />
            <rect
              x="178"
              y="70"
              width="120"
              height="74"
              rx="10"
              fill="var(--surface-1)"
              stroke="var(--accent-gold)"
              strokeOpacity="0.45"
            />
            <ellipse cx="238" cy="96" rx="32" ry="9" fill="var(--accent-gold)" fillOpacity="0.2" stroke="var(--accent-gold)" />
            <path d="M206 96V122C206 127 270 127 270 122V96" stroke="var(--accent-gold)" strokeOpacity="0.7" />
          </>
        )}

        {visualKind === "software-developer" && (
          <>
            <rect
              x="64"
              y="24"
              width="212"
              height="112"
              rx="12"
              fill="var(--surface-1)"
              stroke="var(--accent-gold)"
              strokeOpacity="0.5"
            />
            <path d="M46 140H294L282 150H58L46 140Z" fill="var(--surface-3)" stroke="var(--border-medium)" />
            <text
              x="170"
              y="88"
              textAnchor="middle"
              fill="var(--accent-gold)"
              fontSize="26"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              &lt;/&gt;
            </text>
            <rect x="86" y="42" width="54" height="6" rx="3" fill="var(--text-secondary)" fillOpacity="0.3" />
            <rect x="86" y="108" width="168" height="7" rx="3.5" fill="var(--accent-gold)" fillOpacity="0.35" />
          </>
        )}

        {visualKind === "ai-engineer" && (
          <>
            <circle cx="80" cy="52" r="10" fill="var(--accent-violet)" fillOpacity="0.24" stroke="var(--accent-violet)" />
            <circle cx="80" cy="118" r="10" fill="var(--accent-blue)" fillOpacity="0.24" stroke="var(--accent-blue)" />
            <circle cx="170" cy="85" r="24" fill="var(--surface-1)" stroke="var(--accent-gold)" strokeWidth="1.8" />
            <circle cx="170" cy="85" r="9" fill="var(--accent-gold)" />
            <circle cx="260" cy="52" r="10" fill="var(--accent-gold)" fillOpacity="0.24" stroke="var(--accent-gold)" />
            <circle cx="260" cy="118" r="10" fill="var(--accent-blue)" fillOpacity="0.24" stroke="var(--accent-blue)" />
            <path
              d="M90 54L147 78M90 116L147 92M194 78L250 54M194 92L250 116"
              stroke="var(--border-medium)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}
