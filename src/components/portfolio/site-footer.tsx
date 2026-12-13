import { Button } from "@/components/ui/button";
import { navItems, site } from "@/content/portfolio";

export function SiteFooter() {
  return (
    <footer className="relative z-10 w-full bg-black/40">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col items-center gap-4 px-4 py-8 text-center sm:flex-row sm:justify-between sm:px-6 sm:py-10 sm:text-left">
        <nav
          aria-label="フッターメニュー"
          className="flex flex-wrap justify-center gap-1 sm:-ml-4 sm:justify-start sm:gap-2"
        >
          {navItems.map((item) => (
            <Button
              key={item.href}
              asChild
              variant="ghost"
              size="sm"
              className="min-h-11 px-2 text-muted-foreground sm:px-4"
            >
              <a href={item.href}>{item.label}</a>
            </Button>
          ))}
        </nav>
        <p className="text-sm text-muted-foreground">{site.copyright}</p>
      </div>
    </footer>
  );
}
