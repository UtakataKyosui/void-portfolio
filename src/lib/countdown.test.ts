import { describe, expect, it } from "vitest";

import { Temporal } from "@/lib/time";
import { birthdayCountdown, countdownUntil, formatJapanTime, UNIX_2038_INSTANT } from "./countdown";

describe("2038 countdown", () => {
  it("targets the first Unix second not representable by a signed 32-bit integer", () => {
    expect(UNIX_2038_INSTANT.toString()).toBe("2038-01-19T03:14:08Z");
    expect(UNIX_2038_INSTANT.epochMilliseconds).toBe(2_147_483_648_000);
    expect(UNIX_2038_INSTANT.toZonedDateTimeISO("Asia/Tokyo").toString()).toContain(
      "2038-01-19T12:14:08",
    );
    expect(formatJapanTime(UNIX_2038_INSTANT)).toBe("2038年1月19日 12:14:08");
  });

  it("computes elapsed days, hours, minutes and seconds in UTC", () => {
    const now = Temporal.Instant.from("2038-01-18T02:12:05Z");
    expect(countdownUntil(UNIX_2038_INSTANT, now)).toEqual({
      days: 1,
      hours: 1,
      minutes: 2,
      seconds: 3,
      reached: false,
    });
  });

  it("rounds up subsecond durations, then clamps at the exact target", () => {
    expect(
      countdownUntil(UNIX_2038_INSTANT, Temporal.Instant.from("2038-01-19T03:14:07.999Z")),
    ).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1, reached: false });
    const zero = { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
    expect(countdownUntil(UNIX_2038_INSTANT, UNIX_2038_INSTANT)).toEqual(zero);
    expect(countdownUntil(UNIX_2038_INSTANT, UNIX_2038_INSTANT.add({ seconds: 1 }))).toEqual(zero);
  });
});

describe("birthday countdown", () => {
  it("uses the next January 19 at midnight in Japan", () => {
    const value = birthdayCountdown(Temporal.Instant.from("2026-12-26T09:00:00Z"));
    expect(value.targetDate).toBe("2027-01-19");
    expect(value.target.toString()).toBe("2027-01-18T15:00:00Z");
    expect(value.isBirthday).toBe(false);
  });

  it("keeps birthday state for the whole Japanese calendar day", () => {
    const prior = birthdayCountdown(Temporal.Instant.from("2027-01-18T14:59:59Z"));
    expect(prior.countdown.seconds).toBe(1);
    expect(prior.isBirthday).toBe(false);
    const midnight = birthdayCountdown(Temporal.Instant.from("2027-01-18T15:00:00Z"));
    expect(midnight.isBirthday).toBe(true);
    expect(midnight.countdown.reached).toBe(true);
    expect(birthdayCountdown(Temporal.Instant.from("2027-01-19T14:59:59Z")).isBirthday).toBe(true);
    const next = birthdayCountdown(Temporal.Instant.from("2027-01-19T15:00:00Z"));
    expect(next.targetDate).toBe("2028-01-19");
    expect(next.isBirthday).toBe(false);
    expect(next.countdown.reached).toBe(false);
  });

  it("continues to count birthdays after the 2038 overflow", () => {
    const value = birthdayCountdown(Temporal.Instant.from("2038-01-20T00:00:00Z"));
    expect(value.targetDate).toBe("2039-01-19");
    expect(value.countdown.reached).toBe(false);
  });
});
