import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";

gsap.registerPlugin(ScrollToPlugin);

/** Radix のダイアログ（モバイルのメニュー）が背面のスクロールを止めている間、body に付く属性。 */
const SCROLL_LOCK_ATTRIBUTE = "data-scroll-locked";

function isScrollLocked() {
  return document.body.hasAttribute(SCROLL_LOCK_ATTRIBUTE) ||
    document.querySelector("dialog[data-new-year-welcome][open]") !== null;
}

function isLink(node: EventTarget): node is HTMLAnchorElement {
  return "nodeName" in node && node.nodeName === "A";
}

/** 同じページ内の見出しへ移動するリンクなら、その移動先の要素を返す。 */
function findInPageTarget(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return null;
  }

  const link = event.composedPath().find(isLink);
  if (!link?.href || (link.target && link.target !== "_self")) {
    return null;
  }

  const url = new URL(link.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) {
    return null;
  }

  try {
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    return target ? { hash: url.hash, target } : null;
  } catch {
    return null;
  }
}

/** 移動先へフォーカスを移し、キーボードやスクリーンリーダーの読み上げ位置も合わせる。 */
function focusTarget(target: HTMLElement) {
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
  }
  target.focus({ preventScroll: true });
}

/**
 * ページ内移動は GSAP ScrollToPlugin でアニメーションする。
 * 通常のスクロール・子要素・タッチ慣性はブラウザー標準に委ねる。
 */
export function mountSmoothScroll() {
  const html = document.documentElement;
  html.setAttribute("data-gsap-scroll", "");
  let tween: gsap.core.Tween | undefined;
  let pending: { hash: string; target: HTMLElement } | undefined;
  let unlockFrame = 0;

  function scrollToTarget({ hash, target }: { hash: string; target: HTMLElement }) {
    if (!target.isConnected) { return; }
    if (location.hash !== hash) {
      history.pushState(null, "", hash);
    }
    tween?.kill();
    const padding = Number.parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
    const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    tween = gsap.to(window, {
      duration: 0.8,
      ease: "power2.inOut",
      scrollTo: { y: hash === "#top" ? 0 : target, offsetY: hash === "#top" ? 0 : padding + margin, autoKill: true },
      overwrite: "auto",
      onComplete: () => focusTarget(target),
    });
  }

  function onClick(event: MouseEvent) {
    const link = findInPageTarget(event);
    if (!link) {
      return;
    }

    event.preventDefault();
    // メニューを閉じるリンクは、背面のスクロール固定が外れてから移動する。
    if (isScrollLocked()) {
      pending = link;
    } else {
      scrollToTarget(link);
    }
  }

  function onLockChange() {
    if (isScrollLocked()) {
      cancelAnimationFrame(unlockFrame);
      tween?.kill();
      return;
    }

    if (pending) {
      // Sheet の復帰フォーカスとスクロール固定解除が完了してから移動する。
      unlockFrame = requestAnimationFrame(() => {
        unlockFrame = requestAnimationFrame(() => {
          if (!isScrollLocked() && pending) {
            const link = pending;
            pending = undefined;
            scrollToTarget(link);
          }
        });
      });
    }
  }

  const lockObserver = new MutationObserver((changes) => {
    if (changes.some(({ target, attributeName }) =>
      (target === document.body && attributeName === SCROLL_LOCK_ATTRIBUTE) ||
      (target.nodeName === "DIALOG" && attributeName === "open")
    )) {
      onLockChange();
    }
  });
  lockObserver.observe(document.body, { subtree: true, attributeFilter: [SCROLL_LOCK_ATTRIBUTE, "open"] });
  document.addEventListener("click", onClick);

  return () => {
    cancelAnimationFrame(unlockFrame);
    lockObserver.disconnect();
    document.removeEventListener("click", onClick);
    tween?.kill();
    html.removeAttribute("data-gsap-scroll");
  };
}
