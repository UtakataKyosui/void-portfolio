import type { ReactNode } from "react";

import { SiteFooter } from "@/components/portfolio/site-footer";
import { SiteHeader } from "@/components/portfolio/site-header";
import { UnderwaterBackground } from "@/components/portfolio/underwater-background";
import { CursorBubbles } from "@/components/cursor-bubbles";
import { SmoothScroll } from "@/components/smooth-scroll";
import "../src/index.css";

/**
 * 全ページ共通の枠。レイアウトはページ間の移動でも作り直されないため、
 * WebGPU の背景やカーソルの泡は描画を続けたまま、中身だけが切り替わる。
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <UnderwaterBackground />
      <CursorBubbles />
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
