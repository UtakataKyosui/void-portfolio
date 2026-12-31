import { useEffect, useRef } from "react";

import { AmbientBubbles } from "@/components/portfolio/ambient-bubbles";

/** ブラウザーの手が空かなくても、ページの読み込み後この時間で背景シーンの読み込みを始める */
const IDLE_TIMEOUT = 3000;
/** requestIdleCallback が無い環境（Safari など）では、ページの読み込み後この時間だけ待つ */
const IDLE_FALLBACK_DELAY = 1500;

type NavigatorWithHints = Navigator & {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
};

/**
 * 背景シーン（three/webgpu を含み gzip で約220KB）を読み込まず、CSS の背景だけにする環境か。
 * - 省データ設定: 装飾のために数百KBを追加で取得しない
 * - 論理コアが2つ以下、または端末メモリが2GB以下: シーンの読み込みとシェーダーのコンパイルで
 *   スクロールや操作が重くなりやすい。CSS の背景だけでも見た目は成り立つので、明らかに非力な端末だけを外す
 * どちらの値も取れないブラウザーでは判定せず、従来どおり読み込む。
 */
function prefersCssBackground() {
  const hints = navigator as NavigatorWithHints;
  if (hints.connection?.saveData) {
    return true;
  }
  const cores = navigator.hardwareConcurrency;
  if (cores > 0 && cores <= 2) {
    return true;
  }
  return hints.deviceMemory !== undefined && hints.deviceMemory <= 2;
}

/** ページの読み込みが終わり、ブラウザーの手が空いてから callback を呼ぶ。signal が中断されたら呼ばない */
function whenIdle(signal: AbortSignal, callback: () => void) {
  let idleHandle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function run() {
    if (!signal.aborted) {
      callback();
    }
  }

  function schedule() {
    if (signal.aborted) {
      return;
    }
    if ("requestIdleCallback" in window) {
      idleHandle = window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT });
    } else {
      timer = setTimeout(run, IDLE_FALLBACK_DELAY);
    }
  }

  signal.addEventListener(
    "abort",
    () => {
      if (idleHandle !== undefined) {
        window.cancelIdleCallback(idleHandle);
      }
      clearTimeout(timer);
    },
    { once: true },
  );

  if (document.readyState === "complete") {
    schedule();
  } else {
    window.addEventListener("load", schedule, { once: true, signal });
  }
}

export function UnderwaterBackground({ paused = false }: { paused?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const host = hostRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cssOnly = prefersCssBackground();
    let pending: AbortController | undefined;
    let stopScene: (() => void) | undefined;

    function stop() {
      pending?.abort();
      stopScene?.();
      stopScene = undefined;
    }

    function update(reduced: boolean) {
      stop();
      if (paused || reduced || cssOnly) {
        return;
      }

      pending = new AbortController();
      const { signal } = pending;
      // 最初の描画とハイドレーションを優先し、大きなチャンクの取得は手が空いてから始める
      whenIdle(signal, () => {
        void import("@/lib/underwater-scene")
          .then(({ mountUnderwaterScene }) => {
            if (!signal.aborted) {
              stopScene = mountUnderwaterScene(host);
            }
          })
          .catch(() => {
            // The CSS background is already visible.
          });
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
  }, [paused]);

  return (
    <div
      aria-hidden="true"
      data-background-paused={paused ? "" : undefined}
      className="ocean pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div ref={hostRef} className="underwater-background absolute inset-0 z-10" />
      {!paused && <AmbientBubbles />}
      <div className="observatory-reading-scrim" />
    </div>
  );
}
