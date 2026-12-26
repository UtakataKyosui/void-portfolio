import { ArrowLeft, ArrowUpRight, CalendarDays, MoveRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { eventLabel } from "@/lib/calendar-milestone";
import type { Milestone } from "@/lib/calendar-milestone";
import type { YearRecord } from "@/content/year-records";
import { yearHeading, yearStatusLabel } from "@/lib/year-record";
import type { YearStatus } from "@/lib/year-record";

type YearLink = { year: number; status: YearStatus };

export function YearIndexLink() {
  return (
    <Button asChild variant="ghost" className="-ml-3 min-h-11 self-start text-muted-foreground">
      <a href="/year">
        <ArrowLeft aria-hidden="true" /> 年次観測記録の一覧へ
      </a>
    </Button>
  );
}

export function YearRecordView({
  record,
  status,
  years,
  milestones = [],
}: {
  record: YearRecord;
  milestones?: ReadonlyArray<Milestone>;
  status: YearStatus;
  years: ReadonlyArray<YearLink>;
}) {
  const isPast = status === "past";
  const isFuture = status === "future";
  const summary = record.summary || "この年のまとめはまだ公開していません。";
  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-12 px-4 pt-10 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <YearIndexLink />
        <nav aria-label="年を選択" className="flex flex-wrap gap-2">
          {years.map(({ year, status: linkStatus }) => (
            <a
              key={year}
              href={`/year/${year}`}
              aria-current={year === record.year ? "page" : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${year === record.year ? "border-primary bg-secondary text-primary" : "border-border bg-card text-foreground hover:border-primary/70"}`}
            >
              {year}
              <span className="text-xs text-muted-foreground">{yearStatusLabel(linkStatus)}</span>
            </a>
          ))}
        </nav>
      </div>

      <header className="relative isolate overflow-hidden rounded-2xl border border-border bg-card px-6 py-8 sm:px-10 sm:py-12 lg:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-24 -z-10 size-80 rounded-full border border-primary/20 bg-primary/5 sm:size-96"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-10 -z-10 size-48 rounded-full border border-primary/20 sm:size-64"
        />
        <div className="grid min-w-0 gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] lg:items-center">
          <div className="grid min-w-0 gap-4">
            <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
              <span aria-hidden="true" className="observatory-porthole" /> ANNUAL OBSERVATION /{" "}
              {record.year}
            </p>
            <span className="w-fit rounded-full border border-primary/40 bg-secondary px-3 py-1 text-xs font-medium text-primary">
              {yearStatusLabel(status)}
            </span>
            <h1 className="text-3xl leading-tight font-semibold sm:text-5xl">
              {yearHeading(record.year, status)}
            </h1>
            <p className="font-name text-2xl leading-relaxed text-balance tracking-wide text-primary sm:text-3xl">
              {record.theme}
            </p>
            <p className="portfolio-copy text-muted-foreground">
              {isPast ? summary : record.introduction}
            </p>
          </div>
          <div className="hidden gap-2 border-l border-border pl-7 lg:grid">
            <p className="text-xs tracking-widest text-muted-foreground">OBSERVATION YEAR</p>
            <p
              aria-hidden="true"
              className="font-heading text-[clamp(3.5rem,8vw,6rem)] leading-none font-bold tracking-tight text-foreground"
            >
              {record.year}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {isPast ? "記録を読み返す" : isFuture ? "これからの航路" : "進行中の航路と記録"}
            </p>
          </div>
        </div>
      </header>

      {!isPast && (
        <section aria-labelledby="year-plan-heading" className="grid gap-5">
          <SectionHeading
            id="year-plan-heading"
            title="これから取り組みたいこと"
            eyebrow="NAVIGATION PLAN"
            description="取り組むテーマと時期の目安。内容や順番は、実際に進めながら更新します。"
          />
          {record.plans.length === 0 ? (
            <p className="rounded-xl border border-border bg-card p-6 text-muted-foreground">
              計画はまだ公開していません。
            </p>
          ) : (
            <ol className="grid gap-3">
              {record.plans.map((plan) => (
                <li
                  key={plan.title}
                  className="grid gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6 sm:p-6"
                >
                  <div className="flex items-center gap-2 self-start text-sm font-medium text-primary">
                    <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                    {plan.period}
                  </div>
                  <div className="grid min-w-0 gap-2">
                    <h3 className="text-xl font-semibold">{plan.title}</h3>
                    <p className="portfolio-copy text-muted-foreground">{plan.description}</p>
                    {plan.href && (
                      <a
                        href={plan.href}
                        className="inline-flex min-h-11 w-fit items-center gap-2 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        関連する活動 <ArrowUpRight aria-hidden="true" className="size-4" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {!isPast && milestones.length > 0 && (
        <section aria-labelledby="year-milestones-heading" className="grid gap-5">
          <SectionHeading
            id="year-milestones-heading"
            title="日付付きの計画"
            eyebrow="SCHEDULE"
            description="公開済みの予定。時間は日本時間で表示しています。"
          />
          <ul className="grid gap-3">
            {milestones.map((event, index) => (
              <li
                key={index}
                className="grid gap-2 rounded-xl border border-border bg-card p-5 sm:p-6"
              >
                <p className="text-sm font-medium text-primary">{eventLabel(event)}</p>
                <h3 className="break-words text-xl font-semibold">{event.title}</h3>
                {event.description && (
                  <p className="portfolio-copy whitespace-pre-wrap break-words text-muted-foreground">
                    {event.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!isFuture && (
        <section aria-labelledby="year-activity-heading" className="grid gap-5">
          <SectionHeading
            id="year-activity-heading"
            title={isPast ? "一年の活動記録" : "ここまでの活動記録"}
            eyebrow="OBSERVATION LOG"
            description="公開できる取り組みを記録日順に掲載。作品の作成日や公開日を基準にしています（リリース日とは限りません）。"
          />
          {record.achievements.length === 0 ? (
            <p className="rounded-xl border border-border bg-card p-6 text-muted-foreground">
              公開済みの活動記録はまだありません。
            </p>
          ) : (
            <ol className="grid gap-4 border-l border-primary/30 pl-5 sm:pl-8">
              {[...record.achievements]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((achievement) => (
                  <li
                    key={achievement.title}
                    className="relative grid gap-2 rounded-xl border border-border bg-card p-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-6"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[27px] top-7 size-3 rounded-full border-2 border-background bg-primary sm:-left-[39px]"
                    />
                    <div className="grid self-start gap-1">
                      <time
                        dateTime={achievement.date}
                        className="font-heading text-lg font-semibold text-primary"
                      >
                        {achievement.date.slice(5).replace("-", ".")}
                      </time>
                      <p className="text-xs font-medium text-muted-foreground">
                        {achievement.category}
                      </p>
                    </div>
                    <div className="grid min-w-0 gap-2">
                      <h3 className="text-xl font-semibold">{achievement.title}</h3>
                      <p className="portfolio-copy text-muted-foreground">
                        {achievement.description}
                      </p>
                      <a
                        href={achievement.link.href}
                        className="inline-flex min-h-11 w-fit items-center gap-2 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {achievement.link.label}
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                      </a>
                    </div>
                  </li>
                ))}
            </ol>
          )}
        </section>
      )}

      <section
        aria-labelledby="year-next-heading"
        className="grid gap-4 border-t border-border pt-8"
      >
        <h2 id="year-next-heading" className="text-xl font-semibold">
          次の観測へ
        </h2>
        <div className="flex flex-wrap gap-3">
          {years
            .filter(({ year }) => year !== record.year)
            .map(({ year, status: linkStatus }) => (
              <Button asChild key={year} variant="outline" className="min-h-11">
                <a href={`/year/${year}`}>
                  {year}年の{linkStatus === "past" ? "振り返り" : "計画"}
                  <MoveRight aria-hidden="true" />
                </a>
              </Button>
            ))}
          <Button asChild variant="ghost" className="min-h-11">
            <a href="/year#time-observation">時間の観測</a>
          </Button>
          <Button asChild variant="ghost" className="min-h-11">
            <a href="/hobby">作品一覧</a>
          </Button>
        </div>
      </section>
    </main>
  );
}
