import { useEffect, useRef } from "react";
import type { mountHomeScroll } from "@/lib/gsap-home-scroll";

/** 深度は物理的な水深ではなく、ページ全体に対する現在のスクロール率。 */
export function scrollDepth(scrollTop: number, scrollHeight: number, viewportHeight: number) {
  const range = scrollHeight - viewportHeight;
  if (range <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, scrollTop / range));
}

/** CSS の scroll-padding を差し引いた実際の着地位置。最終位置は文書の範囲内に収める。 */
export function observationStop(sectionTop: number, headerHeight: number, scrollHeight: number, viewportHeight: number) {
  return Math.max(0, Math.min(sectionTop - headerHeight, Math.max(0, scrollHeight - viewportHeight)));
}

const stations = ["surface", "hobby", "profile", "year", "contact", "seabed"] as const;

/** 海面から海底までの読み進め方を示す、Home 専用の深度計。 */
export function DepthGauge() {
  const gaugeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gauge = gaugeRef.current;
    const main = document.querySelector("main[data-home-scroll]");
    const header = document.querySelector("[data-site-header]");
    const footer = document.querySelector("[data-site-footer]");
    if (!gauge || !main || !header || !footer) {
      return;
    }
    const root = document.scrollingElement ?? document.documentElement;
    const html = document.documentElement;
    const sections = [...main.querySelectorAll(":scope > section")];
    const ticks = [...gauge.querySelectorAll<HTMLElement>("[data-stop]")];
    let stops: Array<number> = [];
    let headerHeight = 0;
    let frame = 0;
    let layoutDirty = true;
    let controller: ReturnType<typeof mountHomeScroll> | undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;

    function update() {
      frame = 0;
      if (layoutDirty) {
        layoutDirty = false;
        headerHeight = header?.getBoundingClientRect().height ?? 0;
        const footerHeight = footer?.getBoundingClientRect().height ?? 0;
        // CSS のレイアウトと目盛り計算で同じ値を使う。
        html.style.setProperty("--home-header-block", `${headerHeight}px`);
        html.style.setProperty("--home-footer-block", `${footerHeight}px`);
        const scrollHeight = root.scrollHeight;
        const viewportHeight = root.clientHeight;
        stops = [
          0,
          ...sections.slice(1).map((section) =>
            observationStop(section.getBoundingClientRect().top + root.scrollTop, headerHeight, scrollHeight, viewportHeight)
          ),
          Math.max(0, scrollHeight - viewportHeight),
        ];
        ticks.forEach((tick, index) => {
          const offset = stops[index] ?? 0;
          tick.style.top = `${scrollDepth(offset, scrollHeight, viewportHeight) * 100}%`;
          // Contact と海底が同じ位置なら目盛りは一つだけ表示する。
          tick.hidden = index > 0 && Math.abs(offset - (stops[index - 1] ?? offset)) <= 2;
        });
        controller?.refresh();
      }
      updateDepth();
    }

    function updateDepth() {
      const depth = scrollDepth(root.scrollTop, root.scrollHeight, root.clientHeight);
      gauge?.style.setProperty("--depth", `${depth * 100}%`);
      const maxScroll = root.scrollHeight - root.clientHeight;
      gauge?.toggleAttribute("data-bottom", maxScroll > 0 && maxScroll - root.scrollTop <= 2);
      ticks.forEach((tick, index) => {
        tick.toggleAttribute("data-current", Math.abs(root.scrollTop - (stops[index] ?? 0)) <= 2);
      });
    }

    function schedule() {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    }

    function onLayoutChange() {
      layoutDirty = true;
      schedule();
    }

    // ScrollTrigger は実際のスクロール位置を更新する。ロード前や動きを減らす設定では
    // ネイティブ scroll で同じ深度を表示し、どの環境でも操作できるようにする。
    function updateMotion() {
      const current = ++generation;
      controller?.destroy();
      controller = undefined;
      window.addEventListener("scroll", schedule, { passive: true });
      if (motion.matches) { return; }
      void import("@/lib/gsap-home-scroll")
        .then(({ mountHomeScroll }) => {
          if (current !== generation) { return; }
          controller = mountHomeScroll(() => ({
            stops,
            viewport: Math.max(1, root.clientHeight - headerHeight),
          }), updateDepth);
          window.removeEventListener("scroll", schedule);
        })
        .catch(() => {
          // ライブラリーが読み込めなくても通常スクロールと深度計は維持。
        });
    }

    window.addEventListener("resize", onLayoutChange);
    window.visualViewport?.addEventListener("resize", onLayoutChange);
    const observer = new ResizeObserver(onLayoutChange);
    [document.body, main, header, footer, ...sections].forEach((element) => observer.observe(element));
    update();
    motion.addEventListener("change", updateMotion);
    updateMotion();

    return () => {
      generation++;
      motion.removeEventListener("change", updateMotion);
      controller?.destroy();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onLayoutChange);
      window.visualViewport?.removeEventListener("resize", onLayoutChange);
      observer.disconnect();
      cancelAnimationFrame(frame);
      html.style.removeProperty("--home-header-block");
      html.style.removeProperty("--home-footer-block");
    };
  }, []);

  return (
    <div ref={gaugeRef} className="depth-gauge">
      <span aria-hidden="true" className="depth-gauge-label">海面</span>
      <div className="depth-gauge-rail">
        <span aria-hidden="true" className="depth-gauge-fill" />
        {stations.map((station, index) => (
          <span key={station} data-stop={station} aria-hidden="true" className="depth-gauge-tick" style={{ top: `${(index / (stations.length - 1)) * 100}%` }} />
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
