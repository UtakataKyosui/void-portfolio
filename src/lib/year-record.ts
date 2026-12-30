import type { YearChecklistItem, YearRecord } from "@/content/year-records";
import { JAPAN_TIME_ZONE, Temporal } from "@/lib/time";

export type YearStatus = "past" | "current" | "future";

/** 年末には次の一年の目標を先に案内する。年が明けても表示対象は変わらない。 */
export function featuredGoalYear(now = Temporal.Now.instant()): number {
  const japan = now.toZonedDateTimeISO(JAPAN_TIME_ZONE);
  return japan.month === 12 ? japan.year + 1 : japan.year;
}

/** 公開済みのスナップショットだけを受け取り、注目年と年次記録を分ける。 */
export function annualIndexData(published: ReadonlyArray<YearRecord>, now: Temporal.Instant) {
  const goalYear = featuredGoalYear(now);
  const goal = published.find((record) => record.year === goalYear);
  return {
    goalYear,
    featuredGoal: goal
      ? {
          theme: goal.theme,
          introduction: goal.introduction,
          planTitles: goal.plans.slice(0, 4).map(({ title }) => title),
          planCount: goal.plans.length,
        }
      : null,
    years: published
      .flatMap(({ year, theme, introduction }) =>
        year === goalYear ? [] : [{ year, theme, introduction, status: yearStatus(year, now) }],
      )
      .sort((a, b) => b.year - a.year),
  };
}

/** TOP用には公開済みのテーマ・件数と最近の記録だけを渡す。 */
export function annualOverviewData(published: ReadonlyArray<YearRecord>, now: Temporal.Instant) {
  const { goalYear, featuredGoal, years } = annualIndexData(published, now);
  const latest = years.find(({ status }) => status !== "future");
  return {
    goalYear,
    featuredGoal: featuredGoal
      ? { theme: featuredGoal.theme, planCount: featuredGoal.planCount }
      : null,
    latestRecord: latest
      ? { year: latest.year, theme: latest.theme, heading: yearHeading(latest.year, latest.status) }
      : null,
  };
}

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
