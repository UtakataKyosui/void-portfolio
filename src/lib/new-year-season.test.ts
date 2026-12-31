import { describe, expect, it } from "vitest";
import {
  isSeasonalPortfolioPath,
  millisecondsUntilJapanMidnight,
  newYearSeason,
  seasonalTheme,
} from "./new-year-season";
import { Temporal } from "./time";

describe("Japanese New Year season", () => {
  it.each([
    ["2026-12-31T14:59:59.999Z", null],
    ["2026-12-31T15:00:00Z", 2027],
    ["2027-01-01T00:00:00Z", 2027],
    ["2027-01-03T14:59:59.999Z", 2027],
    ["2027-01-03T15:00:00Z", null],
    ["2027-12-31T15:00:00Z", 2028],
  ])("chooses the Japanese calendar season at %s", (instant, expected) => {
    expect(newYearSeason(Temporal.Instant.from(instant))).toBe(expected);
  });

  it("schedules the exact Japanese midnight boundary", () => {
    expect(millisecondsUntilJapanMidnight(Temporal.Instant.from("2026-12-31T14:59:59.999Z"))).toBe(
      1,
    );
    expect(millisecondsUntilJapanMidnight(Temporal.Instant.from("2026-12-31T15:00:00Z"))).toBe(
      86_400_000,
    );
  });

  it("defaults to the sunrise, allows the normal view only during that year and resets", () => {
    expect(seasonalTheme(2027, null)).toBe("new-year");
    expect(seasonalTheme(2027, "2027:standard")).toBe("standard");
    expect(seasonalTheme(2027, "2027:new-year")).toBe("new-year");
    expect(seasonalTheme(2027, "2026:standard")).toBe("new-year");
    expect(seasonalTheme(2028, "2027:standard")).toBe("new-year");
    expect(seasonalTheme(null, "2027:new-year")).toBe("standard");
    expect(seasonalTheme(2027, "invalid")).toBe("new-year");
  });

  it.each(["/", "/year/2027", "/profile", "/hobby/zenn-book-studio/article"])(
    "includes public portfolio page %s",
    (path) => expect(isSeasonalPortfolioPath(path)).toBe(true),
  );

  it.each(["/dashboard", "/api/dashboard", "/utils-tools/money-check", "/yearly", "/og"])(
    "preserves operational or non-page route %s",
    (path) => expect(isSeasonalPortfolioPath(path)).toBe(false),
  );
});
