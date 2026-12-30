import { ArrowDown } from "lucide-react";

import { LinkButton } from "@utakata-ui/react";
import { site } from "@/content/portfolio";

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
              日常や開発の手間を、プログラムで解消しています。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 sm:flex sm:flex-wrap sm:items-center">
            <LinkButton className="col-span-2 min-h-11 px-5 sm:px-6" href="#year">
              目標・年次記録を見る
              <ArrowDown aria-hidden="true" />
            </LinkButton>
          </div>
        </div>

        <div aria-hidden="true" className="observatory-window min-w-0 lg:col-span-5">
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
        </div>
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
