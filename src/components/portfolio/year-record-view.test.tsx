import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { yearRecords } from "@/content/year-records";
import { Temporal } from "@/lib/time";
import { yearStatus } from "@/lib/year-record";
import { YearRecordView } from "./year-record-view";

function renderYear(year: number, at: string) {
  const record = yearRecords.find((item) => item.year === year);
  if (!record) {
    throw new Error("Missing year fixture");
  }
  const now = Temporal.Instant.from(at);
  return renderToStaticMarkup(
    <YearRecordView
      record={record}
      status={yearStatus(year, now)}
      years={yearRecords.map((item) => ({ year: item.year, status: yearStatus(item.year, now) }))}
    />,
  );
}

describe("yearly page", () => {
  it("shows the current year's plan and actual activity together", () => {
    const html = renderYear(2026, "2026-12-26T00:00:00Z");
    expect(html).toContain("ここまでの活動記録");
    expect(html).toContain("これから取り組みたいこと");
    expect(html).toContain("Utakata-UI");
    expect(html).toContain('href="/year/2027"');
  });

  it("shows only plans for a future year", () => {
    const html = renderYear(2027, "2026-12-26T00:00:00Z");
    expect(html).toContain("2027年の計画");
    expect(html).toContain("これから取り組みたいこと");
    expect(html).not.toContain("ここまでの活動記録");
    expect(html).not.toContain("一年の活動記録");
  });

  it("shows the review rather than plans after the Japanese year boundary", () => {
    const html = renderYear(2026, "2026-12-31T15:00:00Z");
    expect(html).toContain("2026年の振り返り");
    expect(html).toContain("一年の活動記録");
    expect(html).not.toContain("これから取り組みたいこと");
    expect(html).toContain("Utakata-UI");
  });

  it("does not turn uncompleted plans into claimed achievements", () => {
    const html = renderYear(2027, "2027-12-31T15:00:00Z");
    expect(html).toContain("2027年の振り返り");
    expect(html).toContain("公開済みの活動記録はまだありません");
    expect(html).not.toContain("Utakata-UIをさらに育てる");
  });
});
