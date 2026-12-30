import { ArrowLeft, MoveRight } from "lucide-react";

import { LinkButton } from "@utakata-ui/react";
import { ObservationCountdowns } from "@/components/portfolio/observation-countdowns";
import { overviewTransitionNames, yearTransitionName } from "@/lib/view-transition";
import { site } from "@/content/portfolio";
import { yearHeading, yearStatusLabel } from "@/lib/year-record";
import type { Props } from "./index.server";

export default function YearIndexPage({ years, initialNow, goalYear, featuredGoal }: Props) {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-10 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <LinkButton
        variant="ghost"
        className="-ml-3 min-h-11 self-start text-muted-foreground"
        href="/"
      >
        <ArrowLeft aria-hidden="true" /> ホームへ戻る
      </LinkButton>
      <header className="grid gap-3">
        <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
          <span aria-hidden="true" className="observatory-porthole" /> ANNUAL OBSERVATION
        </p>
        <h1
          style={{ viewTransitionName: overviewTransitionNames.annual }}
          className="text-4xl font-semibold sm:text-5xl"
        >
          目標・年次記録
        </h1>
        <p className="portfolio-copy text-muted-foreground">
          一年ごとに何を作り、何を学び、次に何を目指すのかを記録する場所。{site.brand}
          の航路をたどれます。
        </p>
      </header>
      <section
        id="goals"
        style={{ viewTransitionName: yearTransitionName(goalYear) }}
        aria-labelledby="annual-goals-heading"
        className="scroll-mt-24 rounded-2xl border border-primary/40 bg-card p-5 sm:p-8"
      >
        <div className="grid gap-5">
          <header className="grid gap-2">
            <p className="text-xs font-medium tracking-widest text-primary">NEXT COURSE / GOALS</p>
            <h2 id="annual-goals-heading" className="text-3xl font-semibold sm:text-4xl">
              {goalYear}年の目標
            </h2>
          </header>
          {featuredGoal ? (
            <>
              <div className="grid gap-2">
                <p className="font-name text-xl text-primary sm:text-2xl">{featuredGoal.theme}</p>
                <p className="portfolio-copy text-muted-foreground">{featuredGoal.introduction}</p>
              </div>
              {featuredGoal.planTitles.length > 0 ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {featuredGoal.planTitles.map((title, index) => (
                    <li
                      key={`${index}-${title}`}
                      className="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-background/50 p-3"
                    >
                      <span aria-hidden="true" className="mt-1 text-xs font-semibold text-primary">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 break-words font-medium">{title}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {featuredGoal.planCount > featuredGoal.planTitles.length ? (
                <p className="text-sm text-muted-foreground">
                  ほか {featuredGoal.planCount - featuredGoal.planTitles.length} 件の目標
                </p>
              ) : null}
              <LinkButton className="min-h-11 w-fit" href={`/year/${goalYear}`}>
                目標とチェックリストを見る <MoveRight aria-hidden="true" />
              </LinkButton>
            </>
          ) : (
            <p className="portfolio-copy text-muted-foreground">
              目標は公開され次第、こちらで紹介します。
            </p>
          )}
        </div>
      </section>
      {years.length > 0 ? (
        <section aria-labelledby="annual-records-heading" className="grid gap-4">
          <h2 id="annual-records-heading" className="text-xl font-semibold sm:text-2xl">
            その他の年次記録
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {years.map(({ year, theme, introduction, status }) => (
              <li key={year}>
                <a
                  href={`/year/${year}`}
                  style={{ viewTransitionName: yearTransitionName(year) }}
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
                    <h3 className="text-2xl font-semibold">{yearHeading(year, status)}</h3>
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
        </section>
      ) : null}
      <ObservationCountdowns initialNow={initialNow} />
    </main>
  );
}
