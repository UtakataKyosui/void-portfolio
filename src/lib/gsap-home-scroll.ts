import { gsap } from "gsap";
import { Observer } from "gsap/Observer";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { observationSnapOffset } from "./home-scroll";

gsap.registerPlugin(Observer, ScrollTrigger);

const isLocked = () => document.body.hasAttribute("data-scroll-locked") ||
  document.querySelector("dialog[data-new-year-welcome][open]") !== null;

function isElement(node: EventTarget): node is Element {
  return "nodeType" in node && node.nodeType === Node.ELEMENT_NODE;
}

function isWheelEvent(event: Event): event is WheelEvent {
  return event.type === "wheel";
}

type Geometry = {
  stops: ReadonlyArray<number>;
  viewport: number;
};

/** Native scroll を維持し、入力の検知と吸着の補間を GSAP に委ねる。 */
export function mountHomeScroll(getGeometry: () => Geometry, updateDepth: () => void) {
  const root = document.scrollingElement ?? document.documentElement;
  const html = document.documentElement;
  const htmlBehavior = html.style.scrollBehavior;
  const bodyBehavior = document.body.style.scrollBehavior;
  let userScroll = false;

  const trigger = ScrollTrigger.create({
    start: 0,
    end: () => Math.max(1, ScrollTrigger.maxScroll(window)),
    onUpdate: updateDepth,
    onRefresh: updateDepth,
    snap: {
      inertia: false,
      delay: 0.12,
      duration: { min: 0.35, max: 0.75 },
      ease: "power2.inOut",
      snapTo: (progress, self) => {
        if (!self || !userScroll || isLocked()) { return progress; }
        const { stops, viewport } = getGeometry();
        const scroll = root.scrollTop;
        const target = observationSnapOffset(stops, scroll, viewport, self.direction);
        if (Math.abs(target - scroll) < 1) {
          userScroll = false;
          return progress;
        }
        return target / self.end;
      },
      onComplete: () => { userScroll = false; },
    },
  });

  function cancelSnap() {
    userScroll = false;
    // ScrollTrigger の snap tween は未実行時に 0 を返すことがある。
    // disable/enable で内部の参照も公式 API に任せて解除する。
    if (typeof trigger.getTween(true) === "object") {
      trigger.disable(false);
      trigger.enable(false, false);
    }
  }

  const input = Observer.create({
    target: window,
    type: "wheel,touch",
    preventDefault: false,
    debounce: false,
    ignoreCheck: (event) => {
      if (isLocked() || event.defaultPrevented) { return true; }
      if (isWheelEvent(event) &&
        (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          Math.abs(event.deltaX) >= Math.abs(event.deltaY))) { return true; }
      return event.composedPath().some((node) => {
        if (!isElement(node) || node === html || node === document.body) { return false; }
        return node.matches("input, select, textarea, [contenteditable], [role=dialog], [data-scroll-region]") ||
          (node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY));
      });
    },
    onChangeY: () => { userScroll = true; },
    // ネイティブのタッチ慣性が pointercancel の後も継続することを考慮する。
    onPress: () => { userScroll = true; },
  });

  // フォーカス、アンカー、戻る/進む、キーボード、ダイアログは吸着より優先。
  const cancelEvents = ["focusin", "click", "keydown", "popstate", "hashchange"] as const;
  cancelEvents.forEach((event) => window.addEventListener(event, cancelSnap, true));
  const lockObserver = new MutationObserver(cancelSnap);
  lockObserver.observe(document.body, { attributeFilter: ["data-scroll-locked"] });

  return {
    refresh() {
      cancelSnap();
      trigger.refresh();
    },
    destroy() {
      cancelEvents.forEach((event) => window.removeEventListener(event, cancelSnap, true));
      lockObserver.disconnect();
      input.kill();
      trigger.kill();
      html.style.scrollBehavior = htmlBehavior;
      document.body.style.scrollBehavior = bodyBehavior;
    },
  };
}
