import Lenis from "lenis";

/** Radix のダイアログ（モバイルのメニュー）が背面のスクロールを止めている間、body に付く属性。 */
const SCROLL_LOCK_ATTRIBUTE = "data-scroll-locked";

/** CSS Scroll Snap とホイールの JS 補間を同時に動かさない。共通レイアウトの画面遷移にも追従する。 */
function usesNativeHomeScroll() {
  return document.querySelector("main[data-home-scroll]") !== null;
}

function isScrollLocked() {
  return document.body.hasAttribute(SCROLL_LOCK_ATTRIBUTE);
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
  if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) {
    return null;
  }

  const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
  return target ? { hash: url.hash, target } : null;
}

/** 移動先へフォーカスを移し、キーボードやスクリーンリーダーの読み上げ位置も合わせる。 */
function focusTarget(target: HTMLElement) {
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
  }
  target.focus({ preventScroll: true });
}

/**
 * ホイール操作とページ内リンクの移動に慣性をつけ、水中をゆっくり進むようなスクロールにする。
 * タッチ操作はブラウザ標準のスクロールのまま。戻り値の関数で元に戻す。
 */
export function mountSmoothScroll() {
  const lenis = new Lenis({
    autoRaf: true,
    // 既定の 0.1 より少し遅く追従させ、水の抵抗のような余韻を出す。
    lerp: 0.08,
    // ダイアログやスクロールできる子要素の中では、その要素を通常どおりスクロールさせる。
    allowNestedScroll: true,
    prevent: (node) => usesNativeHomeScroll() || node.getAttribute("role") === "dialog",
  });

  let pending: { hash: string; target: HTMLElement } | undefined;
  let unlockFrame = 0;

  function scrollToTarget({ hash, target }: { hash: string; target: HTMLElement }) {
    if (location.hash !== hash) {
      history.pushState(null, "", hash);
    }
    // Home はブラウザーの Scroll Snap とネイティブのアンカー移動を使う。
    if (usesNativeHomeScroll()) {
      if (hash === "#top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        target.scrollIntoView({ block: "start", behavior: "smooth" });
      }
      focusTarget(target);
      return;
    }
    // #top はヘッダーの高さぶんずれないよう、ページの先頭まで戻す。
    lenis.scrollTo(hash === "#top" ? 0 : target, {
      duration: 1.2,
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
      lenis.stop();
      return;
    }

    lenis.start();
    if (pending) {
      // Sheet の復帰フォーカスと mandatory snap の再計算が先に完了してから着地させる。
      // 同じフレームで移動するとブラウザーが以前の snap point に戻すことがある。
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

  const lockObserver = new MutationObserver(onLockChange);
  lockObserver.observe(document.body, { attributeFilter: [SCROLL_LOCK_ATTRIBUTE] });
  document.addEventListener("click", onClick);
  if (isScrollLocked()) {
    lenis.stop();
  }

  return () => {
    cancelAnimationFrame(unlockFrame);
    lockObserver.disconnect();
    document.removeEventListener("click", onClick);
    lenis.destroy();
  };
}
