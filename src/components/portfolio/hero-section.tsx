import { ArrowDown, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { site, socials } from "@/content/portfolio";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex flex-col gap-8 pt-4 lg:pt-12 lg:pb-8"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-2 text-sm font-medium tracking-wide text-primary">
              <span aria-hidden="true" className="observatory-porthole" />
              海中の観測基地
            </p>
            <h1
              id="hero-heading"
              className="font-name text-5xl leading-tight font-semibold tracking-wide sm:text-6xl"
            >
              {site.name}
            </h1>
            <p className="text-base font-medium text-primary sm:text-lg">{site.role}</p>
          </div>

          <div className="space-y-3">
            <p className="font-name text-2xl leading-relaxed tracking-wide sm:text-3xl">
              {site.tagline.map((phrase) => (
                <span key={phrase} className="inline-block">
                  {phrase}
                </span>
              ))}
            </p>
            <p className="portfolio-copy text-base text-muted-foreground sm:text-lg">
              {site.intro}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 sm:flex sm:flex-wrap sm:items-center">
            <Button asChild className="col-span-2 min-h-11 px-5 sm:px-6">
              <a href="#hobby">
                趣味の開発を見る
                <ArrowDown aria-hidden="true" />
              </a>
            </Button>
            {socials.map((social) => (
              <Button
                key={social.href}
                asChild
                variant="outline"
                className="min-h-11 border-primary/40 bg-card px-4 text-foreground backdrop-blur-sm hover:border-primary hover:bg-secondary sm:px-5"
              >
                <a href={social.href} target="_blank" rel="noopener noreferrer">
                  {social.label}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5">
            <a
              href="/profile"
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              課題から広がる技術の探索マップ <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
            <a
              href="/year"
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              一年の活動とこれからの計画を見る{" "}
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>

        <figure className="observatory-window min-w-0 lg:col-span-5">
          <div className="observatory-window-image">
            <img
              src="/observatory-station.svg"
              width={510}
              height={275}
              alt=""
              decoding="async"
              className="block h-auto w-full"
            />
          </div>
          <figcaption className="px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{site.themeName}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                日常の課題を観測し、開発で得た知見を記録する場所。
              </p>
            </div>
          </figcaption>
        </figure>
      </div>
      <img
        src="/observatory-wave.svg"
        width={1200}
        height={40}
        alt=""
        className="h-7 w-full object-fill opacity-60"
      />
    </section>
  );
}
