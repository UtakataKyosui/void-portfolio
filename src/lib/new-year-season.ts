import { JAPAN_TIME_ZONE } from "@/lib/time";
import type { Temporal } from "@/lib/time";

export type PortfolioTheme = "standard" | "new-year";

/** The three New Year days use Japanese calendar dates, independent of visitor timezone. */
export function newYearSeason(now: Temporal.Instant): number | null {
  const day = now.toZonedDateTimeISO(JAPAN_TIME_ZONE);
  return day.month === 1 && day.day <= 3 ? day.year : null;
}

/** Update open tabs at the next Japanese midnight, including the Jan 4 expiry. */
export function millisecondsUntilJapanMidnight(now: Temporal.Instant): number {
  const next = now
    .toZonedDateTimeISO(JAPAN_TIME_ZONE)
    .toPlainDate()
    .add({ days: 1 })
    .toZonedDateTime(JAPAN_TIME_ZONE)
    .toInstant();
  return Math.max(1, next.epochMilliseconds - now.epochMilliseconds);
}

/** Preferences are year-scoped; a prior year's normal view never suppresses a new season. */
export function seasonalTheme(year: number | null, preference: string | null): PortfolioTheme {
  if (year === null || preference === `${year}:standard`) {
    return "standard";
  }

  return "new-year";
}

/** Owner-only dashboard and utility apps retain their operational theme. */
export function isSeasonalPortfolioPath(path: string): boolean {
  return (
    path === "/" ||
    ["/profile", "/hobby", "/year"].some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  );
}
