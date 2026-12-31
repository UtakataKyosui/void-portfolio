import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PortfolioLayout } from "../../../pages/layout";
import { HeroSection } from "./hero-section";
import { NewYearSunrise } from "./new-year-sunrise";
import { shouldShowNewYearWelcome } from "./new-year-welcome";

describe("New Year sunrise SSR", () => {
  it("shows sunrise, greeting and the switch by default during the three days", () => {
    const html = renderToStaticMarkup(
      <PortfolioLayout initialSeasonYear={2027}>
        <HeroSection />
      </PortfolioLayout>,
    );
    expect(html).toContain('data-portfolio-theme="new-year"');
    expect(html).toContain("new-year-sunrise");
    expect(html).toContain("謹賀新年");
    expect(html).toContain("data-new-year-welcome");
    expect(html).toContain("あけまして");
    expect(html).toContain("おめでとうございます！");
    expect(html).not.toMatch(/<dialog[^>]*\sopen(?:[\s=>]|$)/);
    const svgIds = [...html.matchAll(/id="(new-year-(?:water-gradient|seigaiha)-[^"]+)"/g)]
      .map((match) => match[1]);
    expect(svgIds).toHaveLength(4);
    expect(new Set(svgIds).size).toBe(4);
    expect(html).toContain("新春");
    expect(html).toContain("new-year-fuji");
    expect(html).toContain("new-year-seigaiha");
    expect(html).toContain("2027");
    expect(html).toContain("海上の観測基地");
    expect(html).toContain("通常版に切り替え");
    expect(html).not.toContain('src="/observatory-station.svg"');
    expect(html).not.toContain("ocean-bubble");
    expect(html).toContain('href="#year"');
  });

  it("preserves the normal artwork outside the period", () => {
    const html = renderToStaticMarkup(
      <PortfolioLayout initialSeasonYear={null}>
        <HeroSection />
      </PortfolioLayout>,
    );
    expect(html).toContain('data-portfolio-theme="standard"');
    expect(html).toContain('src="/observatory-station.svg"');
    expect(html).toContain("海中の観測基地");
    expect(html).not.toContain("new-year-theme-bar");
    expect(html).not.toContain("data-new-year-welcome");
    expect(html).not.toContain("謹賀新年");
    expect(html).not.toContain("new-year-fuji");
    expect(html).not.toContain("new-year-seigaiha");
  });

  it("keeps the dashboard and utility pages visually normal", () => {
    const html = renderToStaticMarkup(
      <PortfolioLayout initialSeasonYear={2027} seasonalPortfolio={false}>
        <span>管理画面</span>
      </PortfolioLayout>,
    );
    expect(html).toContain('data-portfolio-theme="standard"');
    expect(html).not.toContain("new-year-theme-bar");
    expect(html).not.toContain("data-new-year-welcome");
    expect(html).not.toContain("new-year-sunrise");
  });

  it("lets the existing motion control stop the sunrise reflection", () => {
    const html = renderToStaticMarkup(<NewYearSunrise paused />);
    expect(html).toContain('data-background-paused=""');
    expect(html).toContain("new-year-reflection");
  });
});

describe("New Year sunrise layers", () => {
  it("lets the sun emerge from behind the sea, in front of the night sky", () => {
    const html = renderToStaticMarkup(<NewYearSunrise />);
    const order = ["sky", "night", "dawn", "sun", "fuji", "sea", "reflection", "horizon", "dusk", "scrim"]
      .map((layer) => html.indexOf(`class="new-year-${layer}"`));
    expect(order).not.toContain(-1);
    expect(order.slice(1).every((position, index) => position > order[index])).toBe(true);
    expect(html).not.toContain("data-background-paused");
  });
});

describe("first New Year greeting in a session", () => {
  it("opens the first time and does not reopen for the same year", () => {
    expect(shouldShowNewYearWelcome(2027, null)).toBe(true);
    expect(shouldShowNewYearWelcome(2027, "2027")).toBe(false);
    expect(shouldShowNewYearWelcome(2028, "2027")).toBe(true);
  });
});
