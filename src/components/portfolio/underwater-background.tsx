import { useEffect, useRef } from "react";

import { AmbientBubbles } from "@/components/portfolio/ambient-bubbles";

export function UnderwaterBackground() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const host = hostRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending: AbortController | undefined;
    let stopScene: (() => void) | undefined;

    function stop() {
      pending?.abort();
      stopScene?.();
      stopScene = undefined;
    }

    function update(reduced: boolean) {
      stop();
      if (reduced) {
        return;
      }

      pending = new AbortController();
      const { signal } = pending;
      void import("@/lib/underwater-scene")
        .then(({ mountUnderwaterScene }) => {
          if (!signal.aborted) {
            stopScene = mountUnderwaterScene(host);
          }
        })
        .catch(() => {
          // The CSS background is already visible.
        });
    }

    function onMotionChange(event: MediaQueryListEvent) {
      update(event.matches);
    }

    motion.addEventListener("change", onMotionChange);
    update(motion.matches);

    return () => {
      motion.removeEventListener("change", onMotionChange);
      stop();
    };
  }, []);

  return (
    <div aria-hidden="true" className="ocean pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div ref={hostRef} className="underwater-background absolute inset-0 z-10" />
      <AmbientBubbles />
    </div>
  );
}
