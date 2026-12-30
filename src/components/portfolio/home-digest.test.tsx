import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import HomePage from "../../../pages/index";
import ProfilePage from "../../../pages/profile";
import YearIndexPage from "../../../pages/year/index";
import WorksPage from "../../../pages/hobby/index";
import { annualIndexData, annualOverviewData } from "@/lib/year-record";
import { yearRecords } from "@/content/year-records";
import { profile } from "@/content/portfolio";
import type { Project } from "@/content/portfolio";
import { Temporal } from "@/lib/time";
import { overviewTransitionNames } from "@/lib/view-transition";

const now = Temporal.Instant.from("2026-12-30T13:00:00Z");
const published = yearRecords.filter(({ year }) => year === 2026);
const annual = annualOverviewData(published, now);
const project: Project = {
  slug: "example",
  title: "Example project",
  category: "app",
  description: "Example description",
  role: "RESPONSIBILITY DETAILS",
  startedOn: "2026-01-01",
  tags: ["EXAMPLE TECH"],
  href: "https://example.com",
};

describe("Home digest and details", () => {
  it("presents five vertically ordered stops and no long profile or private goal", () => {
    const html = renderToStaticMarkup(<HomePage selectedWorks={[project]} annual={annual} />);
    const sections = ["year", "profile", "hobby", "contact"].map((id) =>
      html.indexOf(`id="${id}"`),
    );
    expect(sections.every((index, i) => index > 0 && (i === 0 || index > sections[i - 1]))).toBe(
      true,
    );
    expect(html).toContain(project.title);
    expect(html).not.toContain(project.role);
    expect(html).not.toContain("EXAMPLE TECH");
    expect(html).not.toContain(profile.quote);
    expect(html).toContain("2027年の目標");
    expect(html).not.toContain('href="/year/2027"');
    expect(html).not.toContain("AI Agentと開発する環境を育てる");
    expect(html).toContain('href="/year/2026"');
    expect(html).toContain('href="/profile"');
  });

  it("retains the full information and pairs unique transition names across routes", () => {
    const home = renderToStaticMarkup(<HomePage selectedWorks={[project]} annual={annual} />);
    const works = renderToStaticMarkup(<WorksPage works={[project]} />);
    const profilePage = renderToStaticMarkup(
      <ProfilePage
        achievements={[
          {
            id: "1",
            title: "Public achievement",
            date: "2026-12-01",
            summary: "Public details",
            href: "",
          },
        ]}
      />,
    );
    const year = renderToStaticMarkup(
      <YearIndexPage initialNow={now.toString()} {...annualIndexData(published, now)} />,
    );
    expect(works).toContain(project.role);
    expect(works).toContain("EXAMPLE TECH");
    expect(profilePage).toContain(profile.quote);
    expect(profilePage).toContain("Public achievement");
    for (const [name, detail] of [
      [overviewTransitionNames.works, works],
      [overviewTransitionNames.profile, profilePage],
      [overviewTransitionNames.profileCard, profilePage],
      [overviewTransitionNames.annual, year],
      ["annual-card-2026", year],
      ["annual-card-2027", year],
    ]) {
      expect(home.match(new RegExp(`view-transition-name:${name}`, "g"))).toHaveLength(1);
      expect(detail.match(new RegExp(`view-transition-name:${name}`, "g"))).toHaveLength(1);
    }
  });

  it("keeps the overview available when annual data cannot be fetched", () => {
    const html = renderToStaticMarkup(<HomePage selectedWorks={[]} annual={null} />);
    expect(html).toContain('href="/year"');
    expect(html).not.toContain('href="/year/2027"');
  });
});
