import { ArrowUpRight } from "lucide-react";

import { SectionHeading } from "@/components/portfolio/section-heading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { profile, site } from "@/content/portfolio";
import type { Achievement } from "@/lib/notion";

export function ProfileSection({ achievements }: { achievements: ReadonlyArray<Achievement> }) {
  return (
    <section
      id="profile"
      aria-labelledby="profile-heading"
      className="flex scroll-mt-20 flex-col gap-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHeading
          id="profile-heading"
          eyebrow="02 / TOOLKIT & KNOWLEDGE"
          title="私について"
        />
        <a
          href="/profile"
          className="inline-flex min-h-11 items-center gap-2 rounded-md font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          技術の探索マップを見る <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      </div>
      <Card className="border-border bg-card backdrop-blur-md">
        <CardContent className="grid grid-cols-1 gap-6 px-5 sm:px-6 md:grid-cols-12 md:items-start md:gap-8 md:px-8">
          <div className="flex flex-col gap-2 md:col-span-4">
            <h3 className="font-name text-2xl font-medium">{site.name}</h3>
            <p className="text-sm text-muted-foreground">{site.role}</p>
          </div>

          <div className="flex flex-col gap-6 md:col-span-8">
            <div className="flex flex-col gap-4">
              <p className="portfolio-copy text-foreground">{profile.quote}</p>
              <p className="portfolio-copy text-muted-foreground">{profile.philosophy[0]}</p>
              <p className="portfolio-copy text-muted-foreground">
                フロントエンドを軸に、GoとRustによる開発や新しい言語・ツールの調査へと取り組みを広げています。
              </p>
              <p className="portfolio-copy font-medium text-foreground">
                {profile.currentActivity}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="font-sans text-sm font-medium text-muted-foreground">得意領域</h3>
              <ul className="flex flex-wrap gap-2">
                {profile.stack.map((item) => (
                  <li key={item}>
                    <Badge
                      variant="secondary"
                      className="rounded-full border-border px-3 py-1.5 text-foreground"
                    >
                      {item}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>

            {achievements.length > 0 ? (
              <div className="flex flex-col gap-3">
                <h3 className="font-sans text-sm font-medium text-muted-foreground">
                  実績 / Observation Log
                </h3>
                <ul className="flex flex-col divide-y divide-border">
                  {achievements.map((item) => (
                    <li key={item.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        {item.date ? (
                          <time dateTime={item.date} className="text-xs text-muted-foreground">
                            {item.date.replaceAll("-", ".")}
                          </time>
                        ) : null}
                        <p className="font-medium text-foreground">
                          {item.href ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline-offset-4 hover:underline"
                            >
                              {item.title}
                              <span className="sr-only">（新しいタブで開く）</span>
                            </a>
                          ) : (
                            item.title
                          )}
                        </p>
                      </div>
                      {item.summary ? (
                        <p className="text-sm text-muted-foreground">{item.summary}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
