import { ArrowDown } from "lucide-react";

import { LinkButton } from "@utakata-ui/react";
import { useSeasonalTheme } from "./seasonal-theme";
import { site } from "@/content/portfolio";

export function HeroSection() {
  const { theme, seasonYear } = useSeasonalTheme();
  const newYear = theme === "new-year";
  return (
    <section
      aria-labelledby="hero-heading"
      data-new-year-hero={newYear ? "" : undefined}
      className="relative flex flex-col gap-6 pt-4 lg:gap-10 lg:pt-12 lg:pb-8"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="hero-copy flex min-w-0 flex-col gap-6 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-2 text-sm font-medium tracking-wide text-primary">
              <span aria-hidden="true" className="observatory-porthole" />
              {newYear ? "海上の観測基地" : "海中の観測基地"}
            </p>
            {newYear && (
              <div className="new-year-greeting">
                <p className="new-year-greeting-title font-name">謹賀新年</p>
                <span className="new-year-seal">
                  {seasonYear}
                  <span>新春</span>
                </span>
              </div>
            )}
            <h1
              id="hero-heading"
              className="font-name text-[clamp(2.5rem,5.2vw,4.75rem)] leading-[1.12] font-semibold tracking-normal"
            >
              {site.name}
            </h1>
            <p className="text-base font-medium text-primary sm:text-lg">{site.role}</p>
          </div>

          <div className="space-y-3">
            <p className="font-name text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.42] font-medium text-foreground">
              {site.tagline.map((phrase) => (
                <span key={phrase} className="block">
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

        {newYear ? (
          <div aria-hidden="true" className="new-year-hero-view min-w-0 lg:col-span-6" />
        ) : (
          <div aria-hidden="true" className="observatory-window min-w-0 lg:col-span-6">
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
        )}
      </div>
      {!newYear && (
        <img
          src="/observatory-wave.svg"
          width={1200}
          height={40}
          alt=""
          className="h-7 w-full object-fill opacity-60"
        />
      )}
    </section>
  );
}
