import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { contact } from "@/content/portfolio";
import type { Project } from "@/content/portfolio";
import { ContactSection } from "./contact-section";
import { WorksSection } from "./works-section";

describe("Home observation points", () => {
  it("places the work index link before the featured cards", () => {
    const project: Project = {
      slug: "example",
      title: "Example project",
      category: "app",
      description: "Example description",
      role: "Example role",
      startedOn: "2026-01-01",
      tags: ["TypeScript"],
      href: "https://example.com",
    };
    const html = renderToStaticMarkup(<WorksSection projects={[project]} />);
    expect(html).toContain('href="/hobby"');
    expect(html).toContain("趣味の開発をすべて見る");
    expect(html.indexOf("趣味の開発をすべて見る")).toBeLessThan(html.indexOf(project.title));
  });

  it("features only the first work, keeps public order and handles empty records", () => {
    const works = [
      { slug: "first", title: "First", description: "First description" },
      { slug: "second", title: "Second", description: "Second description" },
      { slug: "third", title: "Third", description: "Third description" },
    ].map((work): Project => ({
      ...work,
      category: "app",
      role: "Detail",
      startedOn: "2026-01-01",
      tags: ["TypeScript"],
      href: "https://example.com",
    }));
    const html = renderToStaticMarkup(<WorksSection projects={works} />);
    expect(html.match(/home-featured-work/g)).toHaveLength(1);
    expect(html.match(/home-supporting-work/g)).toHaveLength(2);
    expect(html.indexOf("First description")).toBeLessThan(html.indexOf("Second description"));
    expect(html.indexOf("Second description")).toBeLessThan(html.indexOf("Third description"));
    for (const project of works) {
      expect(html).toContain(`href="/hobby/${project.slug}"`);
    }
    expect(renderToStaticMarkup(<WorksSection projects={[]} />)).toContain(
      "作品一覧から公開作品をご確認ください。",
    );
  });

  it("keeps the contact information without advertising development consultations", () => {
    const html = renderToStaticMarkup(<ContactSection />);
    expect(html).not.toContain("Webアプリのフロントエンド開発のご相談や");
    expect(html).toContain("公開している作品についてのご質問は、メールでお送りください。");
    expect(html).toContain(`href="mailto:${contact.email}"`);
  });
});
