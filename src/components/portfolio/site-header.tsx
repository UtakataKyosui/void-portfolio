import { Menu, MoveRight, Pause, Play, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button, IconButton, LinkButton, Sheet } from "@utakata-ui/react";
import { useSeasonalTheme } from "./seasonal-theme";
import { navItems, site } from "@/content/portfolio";

function Brand() {
  return (
    <span className="flex items-center gap-2 font-heading text-base sm:gap-2.5 sm:text-lg font-bold tracking-tight text-foreground lg:text-xl">
      <span aria-hidden="true" className="observatory-porthole observatory-brand-mark shrink-0" />
      <span className="flex min-w-0 flex-col leading-tight">
        {site.brand}
        <span className="text-[10px] font-medium tracking-wide text-muted-foreground">
          Underwater Observatory
        </span>
      </span>
    </span>
  );
}

/** 上部ナビゲーション。モバイルはシート形式のメニュー、md 以上はインライン表示。 */
export function SiteHeader({
  backgroundPaused = false,
  onToggleBackground,
}: {
  backgroundPaused?: boolean;
  onToggleBackground?: () => void;
} = {}) {
  const { seasonYear, theme, toggleTheme } = useSeasonalTheme();
  const navigatingToAnchor = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header
      data-site-header
      className="sticky top-0 z-50 w-full border-b border-border/60 bg-card/80 backdrop-blur-md supports-[backdrop-filter]:bg-card/60"
      // ページの移動中もヘッダーを作品カードより手前に保つため、独立した要素として扱う
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 py-2 md:px-6 md:py-3">
        <a
          href="/#top"
          className="flex min-h-11 min-w-0 items-center rounded-lg px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Brand />
        </a>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <nav
            aria-label="メインメニュー"
            className="hidden shrink-0 items-center gap-1 md:flex lg:gap-4"
          >
            {navItems.map((item) => (
              <LinkButton
                key={item.href}
                href={item.href}
                variant="ghost"
                className="min-h-11 px-2.5 lg:px-4"
              >
                {item.label}
              </LinkButton>
            ))}
          </nav>

          {onToggleBackground && (
            <IconButton
              icon={backgroundPaused ? <Play /> : <Pause />}
              label="背景のアニメーションを停止"
              title={backgroundPaused ? "背景の動きを再開" : "背景の動きを停止"}
              aria-pressed={backgroundPaused}
              variant="ghost"
              className="size-11 motion-reduce:hidden"
              onClick={onToggleBackground}
            />
          )}

          <Sheet.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Sheet.Trigger
              render={
                <IconButton
                  icon={<Menu />}
                  label="メニューを開く"
                  variant="ghost"
                  className="size-11 md:hidden"
                />
              }
            />
            <Sheet.Portal>
              <Sheet.Backdrop className="z-[55] bg-black/50" />
              <Sheet.Popup
                side="top"
                finalFocus={() => {
                  // ページ内移動のフォーカスは既存のGSAPアンカー処理に委ねる。
                  const restore = !navigatingToAnchor.current;
                  navigatingToAnchor.current = false;
                  return restore;
                }}
                className="z-[60] flex max-h-dvh flex-col gap-4 overflow-y-auto rounded-b-xl bg-card/95 p-0 backdrop-blur-xl"
              >
                <div className="relative flex min-h-16 flex-col justify-center p-4 pr-16">
                  <Sheet.Title>
                    <Brand />
                  </Sheet.Title>
                  <Sheet.Description className="sr-only">
                    サイト内のページやセクションへ移動できます。
                  </Sheet.Description>
                  <Sheet.Close
                    render={
                      <IconButton
                        icon={<X />}
                        label="メニューを閉じる"
                        variant="ghost"
                        className="absolute top-2.5 right-4 size-11"
                      />
                    }
                  />
                </div>
                <nav aria-label="モバイルメニュー" className="flex flex-col gap-1 px-4 pb-6">
                  {navItems.map((item) => (
                    <LinkButton
                      key={item.href}
                      href={item.href}
                      variant="ghost"
                      className="min-h-11 justify-between px-4"
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                          return;
                        }
                        navigatingToAnchor.current =
                          location.pathname === "/" && item.href.startsWith("/#");
                        setMenuOpen(false);
                      }}
                    >
                      <span>{item.label}</span>
                      <MoveRight aria-hidden="true" className="text-primary" />
                    </LinkButton>
                  ))}
                </nav>
              </Sheet.Popup>
            </Sheet.Portal>
          </Sheet.Root>
        </div>
      </div>
      {seasonYear !== null && (
        <div className="new-year-theme-bar border-t border-border/60">
          <div className="mx-auto flex min-w-0 max-w-[1120px] items-center justify-between gap-2 px-4 sm:px-6">
            <p className="text-sm leading-tight text-foreground">
              <span className="hidden sm:inline">{seasonYear}年 </span>
              正月プレビュー
              <span className="hidden sm:inline">
                {" "}
                · {theme === "new-year" ? "初日の出" : "通常表示"}
              </span>
            </p>
            <Button
              variant="ghost"
              onClick={toggleTheme}
              className="min-h-11 shrink-0 px-2 text-primary sm:px-3"
            >
              {theme === "new-year" ? "通常版に切り替え" : "お正月版に切り替え"}
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
