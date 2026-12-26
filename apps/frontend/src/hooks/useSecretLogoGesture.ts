import { useCallback, useEffect, useRef } from "react";

interface UseSecretLogoGestureOptions {
  requiredTaps?: number;
  resetDelayMs?: number;
  onUnlock: () => void;
}

/**
 * Tracks 5 consecutive pointer/click taps on the existing GD monogram logo
 * without exposing any visible admin UI hints. Resets automatically on delay
 * expiration, outside interaction, Escape key, or page scroll.
 */
export function useSecretLogoGesture({
  requiredTaps = 5,
  resetDelayMs = 1800,
  onUnlock,
}: UseSecretLogoGestureOptions) {
  const countRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const lastEventAtRef = useRef(0);
  const anchorScrollYRef = useRef(0);

  const resetSequence = useCallback(() => {
    countRef.current = 0;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onGlobalClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target || !target.closest("[data-secret-logo='true']")) {
        resetSequence();
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        resetSequence();
      }
    };

    const onScroll = () => {
      if (
        countRef.current > 0 &&
        Math.abs(window.scrollY - anchorScrollYRef.current) > 80
      ) {
        resetSequence();
      }
    };

    window.addEventListener("click", onGlobalClick, { capture: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("click", onGlobalClick, { capture: true });
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      resetSequence();
    };
  }, [resetSequence]);

  const registerTap = useCallback(
    (source: "pointer" | "click") => {
      const now = Date.now();
      // De-duplicate synthetic click fired right after touch pointerdown/pointerup
      if (source === "click" && now - lastEventAtRef.current < 45) {
        return countRef.current;
      }
      lastEventAtRef.current = now;

      if (countRef.current === 0) {
        anchorScrollYRef.current = window.scrollY;
      }

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }

      const next = countRef.current + 1;
      if (next >= requiredTaps) {
        resetSequence();
        onUnlock();
        return 0;
      }

      countRef.current = next;
      timerRef.current = window.setTimeout(resetSequence, resetDelayMs);
      return next;
    },
    [onUnlock, requiredTaps, resetDelayMs, resetSequence],
  );

  return { registerTap, resetSequence };
}
