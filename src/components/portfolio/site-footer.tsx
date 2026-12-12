import { Button } from "@/components/ui/button";
import { navItems, site } from "@/content/portfolio";

export function SiteFooter() {
  return (
    <footer className="relative z-10 w-full bg-black/40">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 py-8 text-center">
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-2">
          {navItems.map((item) => (
            <Button key={item.href} asChild variant="ghost" size="sm" className="min-h-11 px-4 text-muted-foreground">
              <a href={item.href}>{item.label}</a>
            </Button>
          ))}
        </nav>
        <p className="text-sm text-muted-foreground">{site.copyright}</p>
      </div>
    </footer>
  );
}
