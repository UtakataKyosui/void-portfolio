import { useEffect } from "react";

/**
 * ページ全体のスムーススクロール。描画するものはない。
 * 動きを減らす設定ではブラウザ標準のスクロールのままにし、設定の切り替えにも追従する。
 */
export function SmoothScroll() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending: AbortController | undefined;
    let unmount: (() => void) | undefined;

    function stop() {
      pending?.abort();
      unmount?.();
      unmount = undefined;
    }

    function update(reduced: boolean) {
      stop();
      if (reduced) {
        return;
      }

      pending = new AbortController();
      const { signal } = pending;
      void import("@/lib/smooth-scroll")
        .then(({ mountSmoothScroll }) => {
          if (!signal.aborted) {
            unmount = mountSmoothScroll();
          }
        })
        .catch(() => {
          // 読み込めなくても、CSS の scroll-behavior でページ内リンクはなめらかに動く。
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

  return null;
}
