import { JAPAN_TIME_ZONE, Temporal } from "@/lib/time";
import { record } from "@/lib/dashboard/shared";

export type Milestone = {
  title: string;
  description: string;
  allDay: boolean;
  /** 終日予定は PlainDate、時刻指定は UTC Instant。終端はいずれも排他的。 */
  start: string;
  end: string;
};
export type MilestoneEntry = {
  id: string;
  draft: Milestone | null;
  published: Milestone | null;
  revision: number;
  connected: boolean;
};
export type Direction = "pull" | "push";
export type SyncChange = {
  id: string | null;
  revision: number | null;
  googleId: string;
  etag: string | null;
  local: Milestone | null;
  remote: Milestone | null;
  direction: Direction | "conflict";
};
export type CalendarOverview = { entries: Array<MilestoneEntry>; configured: boolean };
export type SyncPreview = { changes: Array<SyncChange>; skipped: number };

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
export const milestoneLimits = { title: 120, description: 1000 } as const;

export function validateMilestone(value: unknown): Milestone | null {
  const input = record(value);
  if (
    !input ||
    typeof input.title !== "string" ||
    !input.title.trim() ||
    input.title.length > milestoneLimits.title ||
    typeof input.description !== "string" ||
    input.description.length > milestoneLimits.description ||
    typeof input.allDay !== "boolean" ||
    typeof input.start !== "string" ||
    typeof input.end !== "string"
  ) {
    return null;
  }
  try {
    let start: string;
    let end: string;
    if (input.allDay) {
      if (!datePattern.test(input.start) || !datePattern.test(input.end)) {
        return null;
      }
      const from = Temporal.PlainDate.from(input.start);
      const until = Temporal.PlainDate.from(input.end);
      if (from.year < 1000 || until.year > 9999 || Temporal.PlainDate.compare(from, until) >= 0) {
        return null;
      }
      start = from.toString();
      end = until.toString();
    } else {
      const from = Temporal.Instant.from(input.start);
      const until = Temporal.Instant.from(input.end);
      if (
        from.toZonedDateTimeISO(JAPAN_TIME_ZONE).year < 1000 ||
        until.toZonedDateTimeISO(JAPAN_TIME_ZONE).year > 9999 ||
        Temporal.Instant.compare(from, until) >= 0
      ) {
        return null;
      }
      start = from.toString();
      end = until.toString();
    }
    return {
      title: input.title.trim(),
      description: input.description,
      allDay: input.allDay,
      start,
      end,
    };
  } catch {
    return null;
  }
}

export function milestoneYear(event: Milestone) {
  return event.allDay
    ? Temporal.PlainDate.from(event.start).year
    : Temporal.Instant.from(event.start).toZonedDateTimeISO(JAPAN_TIME_ZONE).year;
}

const formatEventTime = (value: string) =>
  Temporal.Instant.from(value)
    .toZonedDateTimeISO(JAPAN_TIME_ZONE)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" })
    .replace("T", " ");

export function eventLabel(event: Milestone) {
  if (event.allDay) {
    const until = Temporal.PlainDate.from(event.end).subtract({ days: 1 }).toString();
    return event.start === until ? event.start + "（終日）" : `${event.start} ～ ${until}（終日）`;
  }
  return `${formatEventTime(event.start)} ～ ${formatEventTime(event.end)} JST`;
}

export function sameMilestone(a: Milestone | null, b: Milestone | null) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** 三方向比較。両側で異なる変更があれば本人に選択を求める。 */
export function syncDirection(
  local: Milestone | null,
  remote: Milestone | null,
  base: Milestone | null,
): Direction | "conflict" | null {
  if (sameMilestone(local, remote)) {
    return sameMilestone(local, base) ? null : "pull";
  }
  if (sameMilestone(local, base)) {
    return "pull";
  }
  if (sameMilestone(remote, base)) {
    return "push";
  }
  return "conflict";
}

const localInstant = (value: string) =>
  Temporal.PlainDateTime.from(value).toZonedDateTime(JAPAN_TIME_ZONE).toInstant().toString();

/** 入力欄の日本時間を UTC に変換。終日にはタイムゾーン変換を行わない。 */
export function formMilestone(
  title: string,
  description: string,
  allDay: boolean,
  start: string,
  end: string,
) {
  try {
    return validateMilestone({
      title,
      description,
      allDay,
      start: allDay ? start : localInstant(start),
      end: allDay ? end : localInstant(end),
    });
  } catch {
    return null;
  }
}

export function formDate(value: string, allDay: boolean) {
  return allDay
    ? value
    : Temporal.Instant.from(value)
        .toZonedDateTimeISO(JAPAN_TIME_ZONE)
        .toPlainDateTime()
        .toString({ smallestUnit: "second" });
}
