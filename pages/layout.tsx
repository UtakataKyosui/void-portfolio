import { useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/portfolio/site-footer";
import { SiteHeader } from "@/components/portfolio/site-header";
import { UnderwaterBackground } from "@/components/portfolio/underwater-background";
import { CursorBubbles } from "@/components/cursor-bubbles";
import { SmoothScroll } from "@/components/smooth-scroll";
import "../src/index.css";

const pauseStorageKey = "portfolio:background-paused";
const pauseChangeEvent = "portfolio:background-pause-change";

function subscribeToBackgroundPause(notify: () => void) {
  window.addEventListener(pauseChangeEvent, notify);
  return () => window.removeEventListener(pauseChangeEvent, notify);
}

function getBackgroundPause(): boolean | null {
  try {
    return sessionStorage.getItem(pauseStorageKey) === "true";
  } catch {
    return null;
  }
}

function getServerBackgroundPause(): null {
  return null;
}

/**
 * 全ページ共通の枠。レイアウトはページ間の移動でも作り直されないため、
 * WebGPU の背景やカーソルの泡は描画を続けたまま、中身だけが切り替わる。
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  const [fallbackPaused, setFallbackPaused] = useState<boolean | null>(null);
  const storedPaused = useSyncExternalStore(
    subscribeToBackgroundPause,
    getBackgroundPause,
    getServerBackgroundPause,
  );
  const backgroundPaused = fallbackPaused ?? storedPaused ?? false;

  function toggleBackground() {
    const paused = !backgroundPaused;
    try {
      sessionStorage.setItem(pauseStorageKey, String(paused));
      setFallbackPaused(null);
      window.dispatchEvent(new Event(pauseChangeEvent));
    } catch {
      setFallbackPaused(paused);
    }
  }

  return (
    <>
      <SmoothScroll />
      <UnderwaterBackground paused={backgroundPaused} />
      {!backgroundPaused && <CursorBubbles />}
      <SiteHeader backgroundPaused={backgroundPaused} onToggleBackground={toggleBackground} />
      {children}
      <SiteFooter />
    </>
  );
}
