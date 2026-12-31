import { Link } from "@void/react";
import { ArrowRight } from "lucide-react";
import { Card, LinkButton } from "@utakata-ui/react";

import { SectionHeading } from "./section-heading";
import { overviewTransitionNames, yearTransitionName } from "@/lib/view-transition";
import type { annualOverviewData } from "@/lib/year-record";

/** 公開済みの年だけを案内。未公開の目標は本文も直リンクも出さない。 */
export function AnnualSection({
  annual,
}: {
  annual: ReturnType<typeof annualOverviewData> | null;
}) {
  const previous = annual?.latestRecord;
  return (
    <section
      id="year"
      aria-labelledby="annual-heading"
      className="flex scroll-mt-20 flex-col gap-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHeading
          id="annual-heading"
          eyebrow="01 / ANNUAL OBSERVATION"
          title="目標・年次記録"
          transitionName={overviewTransitionNames.annual}
        />
        <LinkButton
          variant="outline"
          className="min-h-11"
          href="/year"
          render={<Link href="/year" />}
        >
          年次記録を詳しく見る <ArrowRight aria-hidden="true" />
        </LinkButton>
      </div>
      <p className="portfolio-copy text-muted-foreground">
        一年ごとの目標と、作ったもの・学んだことを記録しています。
      </p>
      {annual && (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Card.Root
            className="home-annual-goal border-border"
            style={{ viewTransitionName: yearTransitionName(annual.goalYear) }}
          >
            <Card.Content className="grid gap-3 px-5 sm:px-7">
              <h3 className="text-[clamp(1.5rem,3vw,2.25rem)] font-semibold leading-tight text-balance">
                {annual.goalYear}年の目標
              </h3>
              {annual.featuredGoal ? (
                <>
                  <p className="portfolio-copy text-primary">{annual.featuredGoal.theme}</p>
                  <p className="text-sm text-muted-foreground">
                    {annual.featuredGoal.planCount}件の目標
                  </p>
                  <LinkButton
                    variant="link"
                    className="w-fit min-h-11 px-0 text-left"
                    href={`/year/${annual.goalYear}`}
                  >
                    目標・チェックリストを見る
                  </LinkButton>
                </>
              ) : (
                <p className="flex items-center gap-2 text-base text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full border border-current"
                  />
                  公開準備中
                </p>
              )}
            </Card.Content>
          </Card.Root>
          {previous && (
            <Card.Root
              className="home-annual-record border-border"
              style={{ viewTransitionName: yearTransitionName(previous.year) }}
            >
              <Card.Content className="grid gap-3 px-5 sm:px-7">
                <h3 className="text-xl font-semibold leading-tight text-balance sm:text-2xl">
                  {previous.heading}
                </h3>
                <p className="portfolio-copy text-primary">{previous.theme}</p>
                <LinkButton
                  variant="link"
                  className="w-fit min-h-11 px-0 text-left"
                  href={`/year/${previous.year}`}
                >
                  活動記録を読む
                </LinkButton>
              </Card.Content>
            </Card.Root>
          )}
        </div>
      )}
      {annual === null && (
        <p className="text-sm text-muted-foreground">年次記録は詳細ページでご確認ください。</p>
      )}
    </section>
  );
}
