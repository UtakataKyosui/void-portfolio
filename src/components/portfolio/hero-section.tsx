import { ArrowDown, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { site, socials } from "@/content/portfolio";

export function HeroSection() {
  const github = socials.find((social) => social.label === "GitHub");

  return (
    <section
      aria-labelledby="hero-heading"
      className="grid grid-cols-1 items-center gap-12 pt-4 lg:grid-cols-12 lg:pt-12 lg:pb-8"
    >
      <div className="flex flex-col gap-6 lg:col-span-7">
        <div className="flex flex-col gap-3">
          <h1
            id="hero-heading"
            className="font-name text-5xl leading-tight font-semibold tracking-wide sm:text-6xl"
          >
            {site.name}
          </h1>
          <p className="text-base font-medium text-primary sm:text-lg">{site.role}</p>
        </div>

        <div className="space-y-3">
          <p className="font-name text-xl leading-relaxed tracking-wide sm:text-2xl">
            <span className="inline-block">心地よく使える画面と、</span>
            <span className="inline-block">つくり続けやすい仕組みを。</span>
          </p>
          <p className="portfolio-copy text-base text-muted-foreground sm:text-lg">{site.intro}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button asChild className="min-h-11 px-6">
            <a href="#hobby">
              趣味の開発を見る
              <ArrowDown aria-hidden="true" />
            </a>
          </Button>
          {github ? (
            <Button
              asChild
              variant="outline"
              className="min-h-11 border-primary/40 bg-card px-6 text-foreground backdrop-blur-sm hover:border-primary hover:bg-secondary"
            >
              <a href={github.href} target="_blank" rel="noopener noreferrer">
                GitHub
                <ArrowUpRight aria-hidden="true" />
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      {/* 広い画面では右側を余白にし、水中の光だけを淡く置く */}
      <div aria-hidden="true" className="relative col-span-5 hidden h-80 lg:block">
        <div className="absolute inset-0 rounded-full bg-primary/5 blur-3xl" />
      </div>
    </section>
  );
}
