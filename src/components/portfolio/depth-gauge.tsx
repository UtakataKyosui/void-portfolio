import { useEffect, useRef } from "react";

/** 深度は物理的な水深ではなく、ページ全体に対する現在のスクロール率。 */
export function scrollDepth(scrollTop: number, scrollHeight: number, viewportHeight: number) {
  const range = scrollHeight - viewportHeight;
  if (range <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, scrollTop / range));
}

/** 海面から海底までの読み進め方を示す、Home 専用の深度計。 */
export function DepthGauge() {
  const gaugeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gauge = gaugeRef.current;
    if (!gauge) {
      return;
    }
    const root = document.scrollingElement ?? document.documentElement;
    let frame = 0;

    function update() {
      frame = 0;
      const depth = scrollDepth(root.scrollTop, root.scrollHeight, root.clientHeight);
      gauge?.style.setProperty("--depth", `${depth * 100}%`);
      gauge?.toggleAttribute("data-bottom", depth >= 0.995);
    }

    function schedule() {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    }

    // スクロール時は CSS 変数だけを一フレームに一度変更し、React の再描画を起こさない。
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    update();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={gaugeRef} className="depth-gauge">
      <span aria-hidden="true" className="depth-gauge-label">海面</span>
      <div className="depth-gauge-rail">
        <span aria-hidden="true" className="depth-gauge-fill" />
        {[0, 25, 50, 75, 100].map((position) => (
          <span key={position} aria-hidden="true" className="depth-gauge-tick" style={{ top: `${position}%` }} />
        ))}
        <a
          href="#top"
          aria-label="水面へ戻る（ページの先頭）"
          title="水面へ戻る"
          className="depth-gauge-submarine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <svg aria-hidden="true" width="29" height="24" viewBox="0 0 32 26" fill="none">
            <path d="M13 7V3h5v2h3M4 13H1M3 10v6M26 13l4-4v8l-4-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="4" y="7" width="23" height="13" rx="6.5" fill="#17395a" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="11" cy="13.5" r="2.2" fill="currentColor" />
            <circle cx="18" cy="13.5" r="2.2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M13 20v2h7v-2" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
      <span aria-hidden="true" className="depth-gauge-label">
        <span className="depth-gauge-seabed">海底</span>
        <span className="depth-gauge-return">浮上 ↑</span>
      </span>
    </div>
  );
}
