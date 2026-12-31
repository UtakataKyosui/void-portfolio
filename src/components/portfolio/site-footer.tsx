import { LinkButton } from "@utakata-ui/react";
import { navItems, site } from "@/content/portfolio";

export function SiteFooter() {
  return (
    <footer data-site-footer className="relative z-10 w-full bg-abyss/80">
      <img
        src="/observatory-wave.svg"
        width={1200}
        height={40}
        alt=""
        className="mx-auto block h-7 w-full max-w-[1120px] object-fill opacity-60"
      />
      <div className="mx-auto flex w-full max-w-[1120px] flex-col items-center gap-4 px-4 py-8 text-center sm:flex-row sm:justify-between sm:px-6 sm:py-10 sm:text-left">
        <nav
          aria-label="フッターメニュー"
          className="flex flex-wrap justify-center gap-1 sm:-ml-4 sm:justify-start sm:gap-2"
        >
          {navItems.map((item) => (
            <LinkButton
              key={item.href}
              variant="ghost"
              size="sm"
              className="min-h-11 px-2 text-muted-foreground sm:px-4"
              href={item.href}
            >
              {item.label}
            </LinkButton>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-1 sm:items-end">
          <p className="text-sm text-muted-foreground">閲覧専用のデザインプレビュー（公開済みサンプル）</p>
          <p className="text-xs text-muted-foreground">{site.themeName}</p>
          <p className="text-sm text-muted-foreground">{site.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
