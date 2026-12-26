import { defineHandler } from "void";
import { annualStore } from "@/lib/annual-store";
import { findYearRecord } from "@/lib/year-record";
import { ogCardResponse } from "@/lib/og-card";

// 年をまたいでも変わらないカード。ページタイトルと本文はその年の状態に応じて切り替わる。
export const GET = defineHandler(async (c) => {
  const record = findYearRecord(c.req.param("year") ?? "", await annualStore(c.env).published());
  if (!record) {
    return c.notFound();
  }
  return ogCardResponse({
    label: "ANNUAL LOG",
    title: `${record.year} 年次観測記録`,
    description: "一年ごとの活動と、これから取り組みたいこと。",
  });
});
