import { ArrowLeft, MoveRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ObservationCountdowns } from "@/components/portfolio/observation-countdowns";
import { site } from "@/content/portfolio";
import { yearHeading, yearStatusLabel } from "@/lib/year-record";
import type { Props } from "./index.server";

export default function YearIndexPage({ years, initialNow }: Props) {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-10 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <Button asChild variant="ghost" className="-ml-3 min-h-11 self-start text-muted-foreground">
        <a href="/">
          <ArrowLeft aria-hidden="true" /> ホームへ戻る
        </a>
      </Button>
      <header className="grid gap-3">
        <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
          <span aria-hidden="true" className="observatory-porthole" /> ANNUAL OBSERVATION
        </p>
        <h1 className="text-4xl font-semibold sm:text-5xl">年次観測記録</h1>
        <p className="portfolio-copy text-muted-foreground">
          一年ごとに何を作り、何を学び、次に何を目指すのかを記録する場所。{site.brand}
          の航路をたどれます。
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2">
        {years.map(({ year, theme, introduction, status }) => (
          <li key={year}>
            <a
              href={`/year/${year}`}
              className="group grid h-full gap-5 rounded-2xl border border-border bg-card p-6 hover:border-primary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-heading text-5xl font-bold tracking-tight text-primary">
                  {year}
                </span>
                <span className="rounded-full border border-primary/40 bg-secondary px-3 py-1 text-xs font-medium text-primary">
                  {yearStatusLabel(status)}
                </span>
              </div>
              <div className="grid gap-2">
                <h2 className="text-2xl font-semibold">{yearHeading(year, status)}</h2>
                <p className="font-name text-xl text-primary">{theme}</p>
                <p className="portfolio-copy text-muted-foreground">{introduction}</p>
              </div>
              <span className="mt-auto flex min-h-11 items-center gap-2 font-medium text-primary">
                記録を読む <MoveRight aria-hidden="true" className="size-4" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <ObservationCountdowns initialNow={initialNow} />
    </main>
  );
}
