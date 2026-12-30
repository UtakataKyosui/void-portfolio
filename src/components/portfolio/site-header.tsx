import { Menu, MoveRight, X } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { navItems, site } from "@/content/portfolio";

function Brand() {
  return (
    <span className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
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
export function SiteHeader() {
  const navigatingToAnchor = useRef(false);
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
          className="flex min-h-11 items-center rounded-lg px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Brand />
        </a>

        <nav
          aria-label="メインメニュー"
          className="hidden shrink-0 items-center gap-1 md:flex lg:gap-4"
        >
          {navItems.map((item) => (
            <Button key={item.href} asChild variant="ghost" className="min-h-11 px-2.5 lg:px-4">
              <a href={item.href}>{item.label}</a>
            </Button>
          ))}
        </nav>

        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 md:hidden"
              aria-label="メニューを開く"
            >
              <Menu aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="top"
            showCloseButton={false}
            onCloseAutoFocus={(event) => {
              // ページ内移動では移動先がフォーカスを受け取る。メニューボタンへの復帰は
              // mandatory snap でヘッダーの本来の文書位置（海面）まで引き戻すことがある。
              if (navigatingToAnchor.current) {
                event.preventDefault();
                navigatingToAnchor.current = false;
              }
            }}
            className="max-h-dvh overflow-y-auto rounded-b-xl bg-card/95 backdrop-blur-xl"
          >
            <SheetHeader className="relative min-h-16 justify-center pr-16">
              <SheetTitle>
                <Brand />
              </SheetTitle>
              <SheetDescription className="sr-only">
                サイト内のページやセクションへ移動できます。
              </SheetDescription>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2.5 right-4 size-11"
                  aria-label="メニューを閉じる"
                >
                  <X aria-hidden="true" />
                </Button>
              </SheetClose>
            </SheetHeader>
            <nav aria-label="モバイルメニュー" className="flex flex-col gap-1 px-4 pb-6">
              {navItems.map((item) => (
                <SheetClose key={item.href} asChild>
                  <Button asChild variant="ghost" className="min-h-11 justify-between px-4">
                    <a
                      href={item.href}
                      onClick={(event) => {
                        navigatingToAnchor.current =
                          location.pathname === "/" &&
                          item.href.startsWith("/#") &&
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey &&
                          !event.altKey;
                      }}
                    >
                      <span>{item.label}</span>
                      <MoveRight aria-hidden="true" className="text-primary" />
                    </a>
                  </Button>
                </SheetClose>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
