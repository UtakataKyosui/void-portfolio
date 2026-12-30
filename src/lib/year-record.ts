import type { YearChecklistItem, YearRecord } from "@/content/year-records";
import { JAPAN_TIME_ZONE, Temporal } from "@/lib/time";

export type YearStatus = "past" | "current" | "future";

// 年の境界は訪問者の端末時刻ではなく、日本時間で統一する。
export function currentYear(now = Temporal.Now.instant()): number {
  return now.toZonedDateTimeISO(JAPAN_TIME_ZONE).year;
}

export function yearStatus(year: number, now = Temporal.Now.instant()): YearStatus {
  const current = currentYear(now);
  if (year < current) {
    return "past";
  }
  return year === current ? "current" : "future";
}

export function findYearRecord(value: string, yearRecords: ReadonlyArray<YearRecord>) {
  if (!/^\d{4}$/.test(value)) {
    return undefined;
  }
  return yearRecords.find((record) => String(record.year) === value);
}

export function yearHeading(year: number, status: YearStatus): string {
  if (status === "past") {
    return `${year}年の振り返り`;
  }
  return status === "current" ? `${year}年の計画と記録` : `${year}年の計画`;
}

export function yearStatusLabel(status: YearStatus): string {
  if (status === "past") {
    return "振り返り";
  }
  return status === "future" ? "これから" : "現在進行中";
}

/** A count of completed checklist items, not a claim that the goal itself was achieved. */
export function checklistProgress(items: ReadonlyArray<YearChecklistItem>) {
  return { completed: items.filter((item) => item.completed).length, total: items.length };
}
