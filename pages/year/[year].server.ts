import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { yearRecords } from "@/content/year-records";
import { ogImageMeta } from "@/lib/og-meta";
import { Temporal } from "@/lib/time";
import { findYearRecord, yearHeading, yearStatus } from "@/lib/year-record";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const record = findYearRecord(c.req.param("year") ?? "");
  if (!record) {
    return c.notFound();
  }
  // 年をまたいだ最初のリクエストから表示を切り替える。静的な記録を使うがHTMLはキャッシュしない。
  c.header("Cache-Control", "no-store");
  const now = Temporal.Now.instant();
  return {
    record,
    status: yearStatus(record.year, now),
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
      ...ogImageMeta(`/year/${record.year}`, `${record.year} 年次観測記録`),
    ],
  };
});
