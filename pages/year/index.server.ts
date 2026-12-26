import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { annualStore } from "@/lib/annual-store";
import { ogImageMeta } from "@/lib/og-meta";
import { Temporal } from "@/lib/time";
import { yearStatus } from "@/lib/year-record";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const yearRecords = await annualStore(c.env).published();
  c.header("Cache-Control", "no-store");
  const now = Temporal.Now.instant();
  return {
    initialNow: now.toString(),
    years: yearRecords
      .map(({ year, theme, introduction }) => ({
        year,
        theme,
        introduction,
        status: yearStatus(year, now),
      }))
      .reverse(),
  };
});

export const head = defineHead(() => ({
  title: `年次観測記録 | ${site.name}`,
  meta: [
    { name: "description", content: "一年ごとの活動と、これから取り組みたいことを記録する場所。" },
    { property: "og:title", content: `年次観測記録 | ${site.name}` },
    {
      property: "og:description",
      content: "一年ごとの活動と、これから取り組みたいことを記録する場所。",
    },
    ...ogImageMeta("/year", "年次観測記録"),
  ],
}));
