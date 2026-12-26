/** Native Snap の大きいセクション内では通常スクロールし、その境界だけ次の観測ポイントへ移動する。 */
export function nextObservationOffset(
  stops: ReadonlyArray<number>,
  scrollTop: number,
  viewport: number,
  direction: 1 | -1,
): number | null {
  for (let index = 0; index < stops.length - 1; index++) {
    const start = stops[index];
    const next = stops[index + 1];
    const interiorEnd = Math.max(start, next - viewport);
    if (next - interiorEnd <= 2) {
      continue;
    }
    if (direction === 1 && Math.abs(scrollTop - interiorEnd) <= 2) {
      return next;
    }
    if (direction === -1 && Math.abs(scrollTop - next) <= 2) {
      return interiorEnd;
    }
  }
  return null;
}

function isElement(node: EventTarget): node is Element {
  return "nodeType" in node && node.nodeType === Node.ELEMENT_NODE;
}

function nestedScroll(event: WheelEvent) {
  for (const node of event.composedPath()) {
    if (!isElement(node) || node === document.body || node === document.documentElement) {
      continue;
    }
    if (node.matches("input, select, textarea, [contenteditable], [role=dialog], [data-lenis-prevent]")) {
      return true;
    }
    if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY)) {
      return true;
    }
  }
  return false;
}

/**
 * トラックパッドの小さな wheel が mandatory の同じ位置に吸着し続ける事を防ぐ。
 * 境界にいるときだけ一つのジェスチャーを一つの観測ポイントへの移動として扱う。
 * 長いセクションの途中、タッチ・キー操作、子要素のスクロールには介入しない。
 */
export function mountObservationWheel(getGeometry: () => {
  stops: ReadonlyArray<number>;
  scrollTop: number;
  viewport: number;
}) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lastWheel = -Infinity;
  let lastDirection = 0;
  let accumulated = 0;
  let consumed = false;
  let pendingTarget: number | null = null;
  let settlingSince = 0;

  function onWheel(event: WheelEvent) {
    if (
      event.defaultPrevented || !event.cancelable || motion.matches ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
      document.body.hasAttribute("data-scroll-locked") || nestedScroll(event)
    ) {
      return;
    }
    const direction = event.deltaY > 0 ? 1 : -1;
    const now = performance.now();
    const geometry = getGeometry();
    const settling = pendingTarget !== null &&
      Math.abs(geometry.scrollTop - pendingTarget) > 2 &&
      now - settlingSince < 900;
    if (direction !== lastDirection || (now - lastWheel > 160 && !settling)) {
      accumulated = 0;
      consumed = false;
      pendingTarget = null;
    }
    lastWheel = now;
    lastDirection = direction;
    if (consumed) {
      // 同一のトラックパッド慣性で別の観測ポイントまで飛ばない。
      event.preventDefault();
      return;
    }

    const { stops, scrollTop, viewport } = geometry;
    const target = nextObservationOffset(stops, scrollTop, viewport, direction);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport : 1;
    accumulated += Math.abs(event.deltaY) * scale;
    if (accumulated >= 24) {
      consumed = true;
      pendingTarget = target;
      settlingSince = now;
      window.scrollTo({ top: target, behavior: "smooth" });
    }
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  return () => window.removeEventListener("wheel", onWheel);
}
