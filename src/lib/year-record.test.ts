import { describe, expect, it } from "vitest";

import { yearRecords } from "@/content/year-records";
import { Temporal } from "@/lib/time";
import { currentYear, findYearRecord, yearHeading, yearStatus } from "./year-record";

describe("annual observation records", () => {
  it("switches from plan to review at midnight in Japan", () => {
    const before = Temporal.Instant.from("2026-12-31T14:59:59.999Z");
    const after = Temporal.Instant.from("2026-12-31T15:00:00.000Z");
    expect(currentYear(before)).toBe(2026);
    expect(currentYear(after)).toBe(2027);
    expect(yearStatus(2026, before)).toBe("current");
    expect(yearStatus(2027, before)).toBe("future");
    expect(yearStatus(2026, after)).toBe("past");
    expect(yearStatus(2027, after)).toBe("current");
    expect(yearHeading(2026, yearStatus(2026, after))).toBe("2026年の振り返り");
    expect(yearStatus(2027, Temporal.Instant.from("2027-12-31T15:00:00Z"))).toBe("past");
  });

  it("serves only registered canonical years", () => {
    expect(findYearRecord("2026", yearRecords)?.year).toBe(2026);
    expect(findYearRecord("2027", yearRecords)?.year).toBe(2027);
    for (const value of ["2028", "026", "02026", "2026.0", "2026x", " 2026", "-2026", ""]) {
      expect(findYearRecord(value, yearRecords)).toBeUndefined();
    }
  });

  it("keeps public achievements in their own year and separate from plans", () => {
    for (const record of yearRecords) {
      expect(record.achievements.every(({ date }) => date.startsWith(String(record.year)))).toBe(
        true,
      );
      expect(new Set(record.achievements.map(({ title }) => title)).size).toBe(
        record.achievements.length,
      );
    }
    expect(findYearRecord("2027", yearRecords)?.achievements).toEqual([]);
    expect(findYearRecord("2027", yearRecords)?.plans.length).toBeGreaterThan(0);
  });
});
