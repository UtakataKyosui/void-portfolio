import { defineHandler } from "void";
import { findYearRecord } from "@/lib/year-record";
import { ogCardResponse } from "@/lib/og-card";

// 年をまたいでも変わらないカード。ページタイトルと本文はその年の状態に応じて切り替わる。
export const GET = defineHandler((c) => {
  const record = findYearRecord(c.req.param("year") ?? "");
  if (!record) {
    return c.notFound();
  }
  return ogCardResponse({
    label: "ANNUAL LOG",
    title: `${record.year} 年次観測記録`,
    description: record.theme,
  });
});
