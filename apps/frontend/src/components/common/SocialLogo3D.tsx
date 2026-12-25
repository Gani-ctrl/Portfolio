import { useState } from "react";
import { Mail } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

export type SocialPlatform3D = "instagram" | "linkedin" | "github" | "email";

interface SocialLogo3DProps {
  platform: SocialPlatform3D;
  label: string;
}

const ACCENT_STYLES: Record<
  SocialPlatform3D,
  {
    glow: string;
    rim: string;
    badgeBg: string;
  }
> = {
  instagram: {
    glow: "radial-gradient(circle at 50% 45%, rgba(233, 189, 114, 0.34), rgba(149, 133, 216, 0.16) 55%, transparent 75%)",
    rim: "rgba(233, 189, 114, 0.45)",
    badgeBg: "linear-gradient(145deg, #241E28 0%, #141A29 100%)",
  },
  linkedin: {
    glow: "radial-gradient(circle at 50% 45%, rgba(92, 157, 255, 0.34), rgba(103, 217, 232, 0.14) 55%, transparent 75%)",
    rim: "rgba(92, 157, 255, 0.48)",
    badgeBg: "linear-gradient(145deg, #102442 0%, #0D1729 100%)",
  },
  github: {
    glow: "radial-gradient(circle at 50% 45%, rgba(103, 217, 232, 0.28), rgba(233, 189, 114, 0.12) 58%, transparent 75%)",
    rim: "rgba(103, 217, 232, 0.42)",
    badgeBg: "linear-gradient(145deg, #162133 0%, #0B111B 100%)",
  },
  email: {
    glow: "radial-gradient(circle at 50% 45%, rgba(233, 189, 114, 0.38), rgba(245, 209, 138, 0.14) 58%, transparent 75%)",
    rim: "rgba(233, 189, 114, 0.52)",
    badgeBg: "linear-gradient(145deg, #231D15 0%, #101622 100%)",
  },
};

function BrandSvg({ platform }: { platform: SocialPlatform3D }) {
  if (platform === "instagram") {
    return (
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ig-sculpt" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5D18A" />
            <stop offset="50%" stopColor="#E98A68" />
            <stop offset="100%" stopColor="#9585D8" />
          </linearGradient>
        </defs>
        <rect
          x="4.5"
          y="4.5"
          width="23"
          height="23"
          rx="6.8"
          stroke="url(#ig-sculpt)"
          strokeWidth="2.3"
        />
        <circle cx="16" cy="16" r="5.3" stroke="url(#ig-sculpt)" strokeWidth="2.2" />
        <circle cx="22.4" cy="9.6" r="1.45" fill="#F5D18A" />
      </svg>
    );
  }

  if (platform === "linkedin") {
    return (
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" rx="6" fill="#0A66C2" />
        <path
          d="M10.8 13.7V22.2M10.8 9.8V10.1"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M15.4 22.2V13.9M15.4 16.5C15.4 14.9 16.7 13.8 18.4 13.8C20.2 13.8 21.3 15 21.3 17V22.2"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (platform === "github") {
    return (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2.4C6.69 2.4 2.4 6.76 2.4 12.14C2.4 16.45 5.15 20.1 8.96 21.39C9.44 21.48 9.61 21.18 9.61 20.93C9.61 20.7 9.6 19.96 9.6 19.15C7.19 19.6 6.57 18.56 6.38 18.01C6.27 17.73 5.8 16.88 5.4 16.65C5.07 16.47 4.59 16.03 5.39 16.02C6.14 16.01 6.67 16.72 6.85 17.01C7.71 18.46 9.08 18.05 9.64 17.8C9.73 17.17 9.97 16.75 10.25 16.51C8.11 16.27 5.88 15.43 5.88 11.71C5.88 10.65 6.26 9.78 6.87 9.11C6.77 8.86 6.44 7.85 6.96 6.49C6.96 6.49 7.77 6.23 9.61 7.48C10.38 7.27 11.19 7.16 12 7.16C12.81 7.16 13.62 7.27 14.39 7.48C16.23 6.22 17.04 6.49 17.04 6.49C17.56 7.85 17.23 8.86 17.13 9.11C17.74 9.78 18.12 10.65 18.12 11.71C18.12 15.44 15.88 16.27 13.73 16.51C14.08 16.81 14.37 17.39 14.37 18.29C14.37 19.58 14.36 20.62 14.36 20.93C14.36 21.19 14.53 21.49 15.02 21.39C18.85 20.1 21.6 16.44 21.6 12.14C21.6 6.76 17.31 2.4 12 2.4Z"
        />
      </svg>
    );
  }

  return <Mail className="h-7 w-7 text-[#F5D18A]" aria-hidden="true" />;
}

/**
 * Tactile CSS 3D Social Emblem:
 * Built with layered Z-depth planes, cursor-reactive spring tilt,
 * specular glass rim lighting, and graceful reduced-motion fallback.
 */
export function SocialLogo3D({ platform, label }: SocialLogo3DProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springX = useSpring(pointerX, { stiffness: 260, damping: 22 });
  const springY = useSpring(pointerY, { stiffness: 260, damping: 22 });

  const rotateX = useTransform(springY, [-0.5, 0.5], [14, -14]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-14, 14]);
  const highlightX = useTransform(springX, [-0.5, 0.5], ["25%", "75%"]);
  const highlightY = useTransform(springY, [-0.5, 0.5], ["25%", "75%"]);

  const styleMeta = ACCENT_STYLES[platform];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      role="img"
      aria-label={`${label} 3D emblem`}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: "900px" }}
      className="relative flex h-16 w-16 shrink-0 items-center justify-center select-none"
    >
      {/* Ambient Depth Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2 rounded-2xl transition-opacity duration-300 ${
          hovered ? "opacity-100" : "opacity-55"
        }`}
        style={{ background: styleMeta.glow }}
      />

      {/* Sculpted 3D Pedestal */}
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: hovered ? 1.07 : 1,
                y: hovered ? -3 : 0,
              }
        }
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex h-14 w-14 items-center justify-center rounded-2xl shadow-[0_14px_26px_-10px_rgba(0,0,0,0.65)]"
      >
        {/* Back Bevel Depth Shadow Plate */}
        <div
          aria-hidden="true"
          style={{
            transform: "translateZ(-8px)",
            background: "var(--bg-deep-navy)",
            border: `1px solid ${styleMeta.rim}`,
          }}
          className="absolute inset-0 rounded-2xl opacity-80"
        />

        {/* Core 3D Jewel Surface */}
        <div
          style={{
            background: styleMeta.badgeBg,
            border: `1px solid ${styleMeta.rim}`,
            boxShadow:
              "inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -6px 14px rgba(0,0,0,0.45)",
          }}
          className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl"
        >
          {/* Moving Specular Light Reflection */}
          <motion.div
            aria-hidden="true"
            style={{
              left: highlightX,
              top: highlightY,
              background:
                "radial-gradient(circle, rgba(255,255,255,0.24) 0%, transparent 65%)",
            }}
            className="pointer-events-none absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 opacity-60"
          />

          {/* Floating Foreground Official Glyph */}
          <div
            style={
              prefersReducedMotion
                ? undefined
                : { transform: "translateZ(16px)" }
            }
            className="relative z-10 flex items-center justify-center drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
          >
            <BrandSvg platform={platform} />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
