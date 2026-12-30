import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HeroSection } from "./hero-section";
import { site } from "@/content/portfolio";

describe("Observatory entrance", () => {
  it("keeps the profile identity and shared philosophy in real text", () => {
    const html = renderToStaticMarkup(<HeroSection />);
    expect(html).toContain(site.name);
    expect(html).toContain(site.role);
    expect(site.tagline.join("")).toBe("アイデアは、日常に転がっている。");
    for (const phrase of site.tagline) {
      expect(html).toContain(phrase);
    }
    expect(html).toContain("海中の観測基地");
    expect(html).not.toContain(site.themeName);
  });

  it("keeps the entrance useful without depending on the illustration", () => {
    const html = renderToStaticMarkup(<HeroSection />);
    expect(html).toContain('href="#hobby"');
    expect(html).not.toContain('href="https://github.com/UtakataKyosui"');
    expect(html).not.toContain('href="https://zenn.dev/ayaextech_fill"');
    expect(html).toContain('src="/observatory-station.svg"');
    expect(html).toContain('alt=""');
  });
});
