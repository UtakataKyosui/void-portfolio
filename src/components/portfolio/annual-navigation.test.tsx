import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import YearIndexPage from "../../../pages/year/index";
import { yearRecords } from "@/content/year-records";
import { navItems } from "@/content/portfolio";
import { annualIndexData } from "@/lib/year-record";
import { Temporal } from "@/lib/time";
import { SiteHeader } from "./site-header";

const now = Temporal.Instant.from("2026-12-30T13:00:00Z");

function renderYears(published: typeof yearRecords) {
  return renderToStaticMarkup(
    <YearIndexPage initialNow={now.toString()} {...annualIndexData(published, now)} />,
  );
}

describe("annual navigation", () => {
  it("offers goals in the shared PC/mobile navigation", () => {
    expect(navItems).toContainEqual({ label: "目標・年次記録", href: "/year" });
    const html = renderToStaticMarkup(<SiteHeader />);
    expect(html).toContain('aria-label="メインメニュー"');
    expect(html).toContain('aria-label="メニューを開く"');
    expect(html).toContain('href="/year"');
    expect(html).toContain("目標・年次記録");
  });

  it("prioritizes the upcoming year's published goals above other records", () => {
    const html = renderYears(yearRecords);
    expect(html.indexOf("2027年の目標")).toBeLessThan(html.indexOf("2026年の計画と記録"));
    expect(html).toContain("AI Agentと開発する環境を育てる");
    expect(html).toContain('href="/year/2027"');
    expect(html).toContain('href="/year/2026"');
  });

  it("displays only an announcement when the target year's record is unpublished", () => {
    const html = renderYears(yearRecords.filter(({ year }) => year === 2026));
    expect(html).toContain("2027年の目標");
    expect(html).toContain("目標は公開され次第");
    expect(html).not.toContain('href="/year/2027"');
    expect(html).not.toContain("AI Agentと開発する環境を育てる");
    expect(html).toContain('href="/year/2026"');
  });
});
