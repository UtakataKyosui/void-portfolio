import { ArrowDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { site } from "@/content/portfolio";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="grid grid-cols-1 items-center gap-12 pt-4 lg:grid-cols-12 lg:pt-12 lg:pb-8"
    >
      <div className="flex flex-col gap-6 lg:col-span-7">
        <Badge
          variant="outline"
          className="min-h-7 gap-2 self-start rounded-full border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm"
        >
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
          {site.availability}
        </Badge>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium tracking-wide text-primary">{site.name}</p>
          <h1
            id="hero-heading"
            className="text-5xl leading-tight font-semibold tracking-tight text-balance"
          >
            {site.role}
          </h1>
        </div>

        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{site.intro}</p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button asChild className="min-h-11 px-6">
            <a href="#works">
              Explore Works
              <ArrowDown aria-hidden="true" />
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-11 border-primary/40 bg-card px-6 text-foreground backdrop-blur-sm hover:border-primary hover:bg-secondary"
          >
            <a href="#contact">Get in Touch</a>
          </Button>
        </div>
      </div>

      {/* 広い画面では右側を余白にし、水中の光だけを淡く置く */}
      <div aria-hidden="true" className="relative col-span-5 hidden h-80 lg:block">
        <div className="absolute inset-0 rounded-full bg-primary/5 blur-3xl" />
      </div>
    </section>
  );
}
