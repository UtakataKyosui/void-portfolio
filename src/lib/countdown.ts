import { JAPAN_TIME_ZONE, Temporal } from "@/lib/time";

/** 32ビット符号付き Unix 秒で初めて表現できなくなる瞬間（最後の値は 2^31 - 1）。 */
export const UNIX_2038_INSTANT = Temporal.Instant.fromEpochMilliseconds(2_147_483_648_000);

export type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
};

/** UTCの日は常に24時間。残り1秒未満でも到達していなければ1秒と表示する。 */
export function countdownUntil(target: Temporal.Instant, now: Temporal.Instant): Countdown {
  if (Temporal.Instant.compare(now, target) >= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const { days, hours, minutes, seconds } = now
    .toZonedDateTimeISO("UTC")
    .until(target.toZonedDateTimeISO("UTC"), {
      largestUnit: "days",
      smallestUnit: "seconds",
      roundingMode: "ceil",
    });
  return { days, hours, minutes, seconds, reached: false };
}

const birthday = Temporal.PlainMonthDay.from({ month: 1, day: 19 });

/** 日本時間の誕生日当日は一日中「今日」。翌日から次の年を数える。 */
export function birthdayCountdown(now: Temporal.Instant) {
  const today = now.toZonedDateTimeISO(JAPAN_TIME_ZONE).toPlainDate();
  const dateThisYear = birthday.toPlainDate({ year: today.year });
  const order = Temporal.PlainDate.compare(today, dateThisYear);
  const targetDate = order > 0 ? birthday.toPlainDate({ year: today.year + 1 }) : dateThisYear;
  const target = targetDate.toZonedDateTime(JAPAN_TIME_ZONE).toInstant();
  return {
    targetDate: targetDate.toString(),
    target,
    isBirthday: order === 0,
    countdown: countdownUntil(target, now),
  };
}

const pad = (part: number) => String(part).padStart(2, "0");

export function formatJapanTime(instant: Temporal.Instant): string {
  const value = instant.toZonedDateTimeISO(JAPAN_TIME_ZONE);
  // SSRとブラウザーでICUのロケール表記が異なってもhydration mismatchを起こさない。
  return `${value.year}年${value.month}月${value.day}日 ${pad(value.hour)}:${pad(value.minute)}:${pad(value.second)}`;
}
