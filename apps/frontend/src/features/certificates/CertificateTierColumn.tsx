import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Award } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import type { CertificateDto } from "@portfolio/shared-types";
import { CertLogo } from "@/components/common/CertLogo";
import {
  CERT_TIER_METRICS,
  CERT_TIER_SPRING,
  getArcDotPosition,
  getVerticalCircularOffset,
} from "./certificateTierMath";

type TierAccent = "gold" | "blue";

interface CurvedCertificateCardProps {
  certificate: CertificateDto;
  index: number;
  total: number;
  virtualIndex: MotionValue<number>;
  isActive: boolean;
  accent: TierAccent;
  onFocusCenter: (index: number) => void;
  onOpenCertificate: (certificate: CertificateDto) => void;
}

function CurvedCertificateCard({
  certificate,
  index,
  total,
  virtualIndex,
  isActive,
  accent,
  onFocusCenter,
  onOpenCertificate,
}: CurvedCertificateCardProps) {
  const prefersReducedMotion = useReducedMotion();

  const wrappedOffset = useTransform(() =>
    getVerticalCircularOffset(index, virtualIndex.get(), total),
  );

  const fadeLimit =
    total <= 2 ? 1.15 : Math.min(2.05, Math.max(1.2, total / 2 - 0.1));

  const y = useTransform(() => {
    const d = wrappedOffset.get();
    const abs = Math.abs(d);
    const sign = d < 0 ? -1 : 1;
    if (total === 2 && abs > 0.5) {
      return 1 * CERT_TIER_METRICS.step1Y;
    }
    if (abs <= 1) return d * CERT_TIER_METRICS.step1Y;
    if (abs <= 2) {
      return (
        sign *
        (CERT_TIER_METRICS.step1Y +
          (abs - 1) * (CERT_TIER_METRICS.step2Y - CERT_TIER_METRICS.step1Y))
      );
    }
    return (
      sign *
      (CERT_TIER_METRICS.step2Y +
        Math.min(abs - 2, 1) *
          (CERT_TIER_METRICS.edgeY - CERT_TIER_METRICS.step2Y))
    );
  });

  const scale = useTransform(() => {
    const abs = Math.abs(wrappedOffset.get());
    if (abs <= 1) return 1 - abs * 0.11;
    if (abs <= 2) return 0.89 - (abs - 1) * 0.15;
    return 0.72;
  });

  // Top cards tilt top-edge back (+rotateX), bottom cards tilt bottom-edge back (-rotateX)
  const rotateX = useTransform(() => {
    if (prefersReducedMotion) return 0;
    const d = wrappedOffset.get();
    const abs = Math.abs(d);
    const sign = d < 0 ? -1 : 1;
    if (abs <= 1) return -d * CERT_TIER_METRICS.angle1;
    if (abs <= 2) {
      return (
        -sign *
        (CERT_TIER_METRICS.angle1 +
          (abs - 1) * (CERT_TIER_METRICS.angle2 - CERT_TIER_METRICS.angle1))
      );
    }
    return -sign * (CERT_TIER_METRICS.angle2 + Math.min(abs - 2, 1) * 8);
  });

  const opacity = useTransform(() => {
    const abs = Math.abs(wrappedOffset.get());
    if (total === 2) {
      return abs <= 1.05 ? 1 - abs * 0.22 : 0;
    }
    if (abs <= 1) return 1 - abs * 0.22;
    if (abs >= fadeLimit) return 0;
    return Math.max(
      0,
      0.78 * (1 - (abs - 1) / Math.max(0.12, fadeLimit - 1)),
    );
  });

  const zIndex = useTransform(() => {
    const abs = Math.abs(wrappedOffset.get());
    if (abs < 0.45) return 30;
    if (abs < 1.35) return 20;
    return 10;
  });

  const pointerEvents = useTransform(() =>
    Math.abs(wrappedOffset.get()) > Math.min(1.35, Math.max(1.05, total / 2 - 0.1))
      ? "none"
      : "auto",
  );

  const activeStyleClass =
    accent === "gold"
      ? "surface-card-gold border-[var(--border-strong)] shadow-[var(--shadow-elevated),0_0_24px_-8px_var(--glow-gold)]"
      : "surface-card border-[var(--accent-blue)]/55 shadow-[var(--shadow-elevated),0_0_24px_-8px_var(--glow-blue)]";

  return (
    <motion.button
      type="button"
      data-cert-id={certificate.id}
      data-active={isActive ? "true" : "false"}
      tabIndex={isActive ? 0 : -1}
      aria-label={
        isActive
          ? `View ${certificate.name}`
          : `Focus ${certificate.name}`
      }
      onClick={() => {
        if (isActive) {
          onOpenCertificate(certificate);
        } else {
          onFocusCenter(index);
        }
      }}
      style={{
        height: CERT_TIER_METRICS.cardHeight,
        y,
        scale,
        rotateX,
        opacity,
        zIndex,
        pointerEvents,
        transformPerspective: CERT_TIER_METRICS.perspective,
      }}
      className={`group absolute inset-x-2.5 flex items-center justify-between gap-3.5 rounded-2xl border px-4 py-3 text-left select-none transition-[border-color,box-shadow,background-color] duration-300 focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] ${
        isActive
          ? `${activeStyleClass} cursor-pointer`
          : "surface-card cursor-pointer border-[var(--border-subtle)] shadow-[var(--shadow-card)] hover:border-[var(--border-medium)]"
      }`}
    >
      <div className="flex w-16 shrink-0 items-center justify-start">
        <CertLogo logoKey={certificate.logoKey} className="h-7 w-full" />
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className={`line-clamp-2 text-[13px] leading-snug font-semibold transition-colors ${
            isActive
              ? "text-[var(--text-primary)]"
              : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
          }`}
        >
          {certificate.name}
        </h3>
      </div>

      <span
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 text-[var(--accent-gold)] transition-transform duration-200 group-hover:scale-105"
        aria-hidden="true"
      >
        <Award className="h-3.5 w-3.5" />
      </span>
    </motion.button>
  );
}

interface CertificateTierColumnProps {
  columnLabel: string;
  certificates: CertificateDto[];
  accent: TierAccent;
  onOpenCertificate: (certificate: CertificateDto) => void;
}

const WHEEL_COOLDOWN_MS = 220;

export function CertificateTierColumn({
  columnLabel,
  certificates,
  accent,
  onOpenCertificate,
}: CertificateTierColumnProps) {
  const total = certificates.length;
  const initialIndex = total >= 3 ? 1 : 0;
  const arcGradId = useId();
  const prefersReducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isDragging, setIsDragging] = useState(false);

  const virtualIndex = useMotionValue(initialIndex);
  const targetVirtualRef = useRef(initialIndex);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockUntilRef = useRef(0);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    startVirtual: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startY: 0,
    startVirtual: initialIndex,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const normalizeIndex = useCallback(
    (idx: number) => {
      if (total <= 0) return 0;
      return ((idx % total) + total) % total;
    },
    [total],
  );

  // Sync gracefully if certificate count changes dynamically
  useEffect(() => {
    if (total === 0) return;
    const nextStart = total >= 3 ? 1 : 0;
    if (activeIndex >= total) {
      setActiveIndex(nextStart);
      targetVirtualRef.current = nextStart;
      virtualIndex.set(nextStart);
    }
  }, [activeIndex, total, virtualIndex]);

  const animateToVirtual = useCallback(
    (nextVirtual: number) => {
      animRef.current?.stop();
      targetVirtualRef.current = nextVirtual;
      setActiveIndex(normalizeIndex(Math.round(nextVirtual)));

      if (prefersReducedMotion) {
        virtualIndex.set(nextVirtual);
        return;
      }

      animRef.current = animate(virtualIndex, nextVirtual, CERT_TIER_SPRING);
    },
    [normalizeIndex, prefersReducedMotion, virtualIndex],
  );

  const stepBy = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      animateToVirtual(targetVirtualRef.current + delta);
    },
    [animateToVirtual, total],
  );

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (total <= 1) return;
      const shortest = getVerticalCircularOffset(
        targetIdx,
        targetVirtualRef.current,
        total,
      );
      animateToVirtual(targetVirtualRef.current + shortest);
    },
    [animateToVirtual, total],
  );

  // Independent mouse wheel / trackpad vertical scroll scoped strictly to this column
  useEffect(() => {
    const el = stageRef.current;
    if (!el || total <= 1) return;

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 4) return;
      event.preventDefault();
      event.stopPropagation();

      const now = performance.now();
      if (now < wheelLockUntilRef.current) return;

      wheelLockUntilRef.current = now + WHEEL_COOLDOWN_MS;
      stepBy(event.deltaY > 0 ? 1 : -1);
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [stepBy, total]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    animRef.current?.stop();
    const now = performance.now();
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startY: event.clientY,
      startVirtual: virtualIndex.get(),
      lastY: event.clientY,
      lastTime: now,
      velocityY: 0,
      moved: false,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    const dy = event.clientY - state.startY;
    if (!state.moved && Math.abs(dy) > 6) {
      state.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore when unavailable in synthetic test runners
      }
    }

    const now = performance.now();
    const dt = Math.max(8, now - state.lastTime);
    state.velocityY = (event.clientY - state.lastY) / dt;
    state.lastY = event.clientY;
    state.lastTime = now;

    if (state.moved) {
      virtualIndex.set(state.startVirtual - dy / CERT_TIER_METRICS.step1Y);
    }
  };

  const endPointerDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    state.active = false;
    state.pointerId = null;
    setIsDragging(false);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore cleanup errors
    }

    if (state.moved) {
      const current = virtualIndex.get();
      const flingBias =
        Math.abs(state.velocityY) > 0.32 ? -Math.sign(state.velocityY) * 0.28 : 0;
      animateToVirtual(Math.round(current + flingBias));
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      stepBy(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goToIndex(total - 1);
    }
  };

  if (total === 0) return null;

  const { cx, cy } = getArcDotPosition(activeIndex, total);
  const strokeAccent =
    accent === "gold" ? "var(--accent-gold)" : "var(--accent-blue)";

  return (
    <div className="flex flex-col items-center">
      {/* Curved 3D Vertical Drum (zero outer box, zero scrollbar, zero arrows) */}
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={columnLabel}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointerDrag}
        onPointerCancel={endPointerDrag}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={handleClickCapture}
        className={`relative flex h-[288px] w-full max-w-[348px] items-center justify-center overflow-hidden touch-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] md:max-w-none ${
          total > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
      >
        {certificates.map((certificate, index) => (
          <CurvedCertificateCard
            key={certificate.id}
            certificate={certificate}
            index={index}
            total={total}
            virtualIndex={virtualIndex}
            isActive={index === activeIndex}
            accent={accent}
            onFocusCenter={goToIndex}
            onOpenCertificate={onOpenCertificate}
          />
        ))}
      </div>

      {/* Subtle Curved Circular Progress Arc Indicator beneath each column */}
      <svg
        viewBox="0 0 220 26"
        className="mt-2 h-6 w-52 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={arcGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={strokeAccent} stopOpacity="0" />
            <stop offset="50%" stopColor={strokeAccent} stopOpacity="0.65" />
            <stop offset="100%" stopColor={strokeAccent} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M 18 6 Q 110 20 202 6"
          fill="none"
          stroke={`url(#${arcGradId})`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle
          cx={cx}
          cy={cy}
          r="5"
          fill={strokeAccent}
          fillOpacity="0.22"
          className="transition-all duration-300 ease-out"
        />
        <circle
          cx={cx}
          cy={cy}
          r="3"
          fill={strokeAccent}
          className="transition-all duration-300 ease-out"
        />
      </svg>
    </div>
  );
}
