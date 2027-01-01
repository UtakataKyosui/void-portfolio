import { LinkButton } from "@utakata-ui/react";
import { navItems, site } from "@/content/portfolio";
import { currentYear } from "@/lib/year-record";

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
          <a
            href="/dashboard"
            rel="nofollow"
            className="inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            開発ダッシュボード（本人用）
          </a>
          <p className="text-xs text-muted-foreground">{site.themeName}</p>
          <p className="text-sm text-muted-foreground">{`© ${currentYear()} ${site.brand}`}</p>
        </div>
      </div>
    </footer>
  );
}
