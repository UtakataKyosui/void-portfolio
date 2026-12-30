import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { explorationRoutes, explorationStatus } from "@/content/exploration";
import { navItems } from "@/content/portfolio";
import { ExplorationMap } from "./exploration-map";
import { HeroSection } from "./hero-section";
import { ProfileSection } from "./profile-section";

describe("exploration map", () => {
  it("renders the purpose before the problems and the related work", () => {
    const html = renderToStaticMarkup(<ExplorationMap />);
    expect(html.indexOf("日常や開発の面倒を、技術で解消する。")).toBeLessThan(
      html.indexOf(explorationRoutes[0]?.problem ?? ""),
    );
    expect(html.match(/<details /g)).toHaveLength(
      1 + explorationRoutes.length + explorationRoutes.flatMap((route) => route.leaves).length,
    );
    expect(html.match(/<summary /g)).toHaveLength(
      1 + explorationRoutes.length + explorationRoutes.flatMap((route) => route.leaves).length,
    );
    // Native details provide working disclosure without a JS event handler.
    expect(html.match(/<details[^>]* open=""/g)).toHaveLength(1);
    expect(html).toMatch(/<details id="exploration-root" open=""/);
    expect(html).toContain("exploration-fanout");
    expect(html.match(/data-map-content="true"/g)).toHaveLength(
      1 + explorationRoutes.length + explorationRoutes.flatMap((route) => route.leaves).length,
    );
    expect(html).not.toContain("data-map-motion=");
    for (const route of explorationRoutes) {
      expect(html).toContain(route.problem);
      for (const leaf of route.leaves) {
        expect(html).toContain(leaf.title.replaceAll("&", "&amp;"));
        expect(html).toContain(explorationStatus[leaf.status]);
        for (const link of leaf.links) {
          expect(html).toContain(`href="${link.href}"`);
        }
      }
    }
  });

  it("does not present future Go backend development and Blood research as proven experience", () => {
    const leaves = explorationRoutes.flatMap((route) => route.leaves);
    expect(leaves.find((leaf) => leaf.title === "Goによるバックエンド開発")?.status).toBe("next");
    expect(leaves.find((leaf) => leaf.technologies.includes("Blood"))?.status).toBe("research");
    expect(leaves.find((leaf) => leaf.title === "フロントエンド開発")?.status).toBe("professional");
    expect(leaves.find((leaf) => leaf.title === "GoのGitHub CLI拡張")?.status).toBe("built");
  });

  it("keeps the existing profile observation point and provides a direct link from Home and navigation", () => {
    expect(navItems.find(({ label }) => label === "プロフィール")?.href).toBe("/profile");
    const profile = renderToStaticMarkup(<ProfileSection achievements={[]} />);
    expect(profile).toContain('id="profile"');
    expect(profile).toContain('href="/profile"');
    expect(renderToStaticMarkup(<HeroSection />)).toContain('href="/profile"');
  });
});
