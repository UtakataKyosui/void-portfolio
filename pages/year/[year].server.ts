import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { calendarStore } from "@/lib/calendar-store";
import { annualStore } from "@/lib/annual-store";
import { ogImageMeta } from "@/lib/og-meta";
import { Temporal } from "@/lib/time";
import { findYearRecord, yearHeading, yearStatus } from "@/lib/year-record";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const yearRecords = await annualStore(c.env).published();
  const record = findYearRecord(c.req.param("year") ?? "", yearRecords);
  if (!record) {
    return c.notFound();
  }
  // 年をまたいだ最初のリクエストから表示を切り替える。公開済みの原稿だけを読み、HTMLはキャッシュしない。
  c.header("Cache-Control", "no-store");
  const now = Temporal.Now.instant();
  const status = yearStatus(record.year, now);
  const milestones = status === "past" ? [] : await calendarStore(c.env).published(record.year);
  return {
    milestones,
    record,
    status,
    years: yearRecords.map(({ year }) => ({ year, status: yearStatus(year, now) })),
  };
});

export const head = defineHead<Props>((_c, { record, status }) => {
  const title = `${yearHeading(record.year, status)} | ${site.name}`;
  const description =
    status === "past" ? record.summary || record.introduction : record.introduction;
  return {
    title,
    meta: [
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      ...ogImageMeta("/year", "年次観測記録"),
    ],
  };
});
