import { Droplet, Menu, MoveRight } from "lucide-react";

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
    <span className="flex items-center gap-2.5 font-heading text-xl font-bold tracking-tight text-foreground">
      <Droplet aria-hidden="true" className="size-5 text-primary" />
      {site.brand}
    </span>
  );
}

/** 上部ナビゲーション。モバイルはシート形式のメニュー、md 以上はインライン表示。 */
export function SiteHeader() {
  return (
    <header
      className="sticky top-0 z-50 w-full bg-card/80 backdrop-blur-md supports-[backdrop-filter]:bg-card/60"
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

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => (
            <Button key={item.href} asChild variant="ghost" className="min-h-11 px-4">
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
              aria-label="Open navigation menu"
            >
              <Menu aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="top" className="rounded-b-xl bg-card/95 backdrop-blur-xl">
            <SheetHeader>
              <SheetTitle>
                <Brand />
              </SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
            </SheetHeader>
            <nav aria-label="Mobile" className="flex flex-col gap-1 px-4 pb-6">
              {navItems.map((item) => (
                <SheetClose key={item.href} asChild>
                  <Button asChild variant="ghost" className="min-h-11 justify-between px-4">
                    <a href={item.href}>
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
