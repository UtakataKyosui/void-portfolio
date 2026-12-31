import { Link } from "@void/react";
import { ArrowRight } from "lucide-react";

import { ProjectCard } from "@/components/portfolio/project-card";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { LinkButton } from "@utakata-ui/react";
import { overviewTransitionNames } from "@/lib/view-transition";
import type { Project } from "@/content/portfolio";

/** Home の代表作。projects は D1 の featured_order 順で渡す */
export function WorksSection({ projects }: { projects: ReadonlyArray<Project> }) {
  return (
    <section
      id="hobby"
      aria-labelledby="works-heading"
      className="flex scroll-mt-20 flex-col gap-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <SectionHeading
          id="works-heading"
          eyebrow="03 / FEATURED CREATIONS"
          title="趣味の個人開発"
          transitionName={overviewTransitionNames.works}
        />
        <LinkButton
          variant="outline"
          className="min-h-11 shrink-0"
          href="/hobby"
          render={<Link href="/hobby" />}
        >
          趣味の開発をすべて見る
          <ArrowRight aria-hidden="true" />
        </LinkButton>
      </div>
      <div className="home-selected-works grid min-w-0 grid-cols-1 gap-4">
        {projects.map((project, index) => (
          <ProjectCard
            key={project.slug}
            project={project}
            compact
            featured={index === 0}
            showCategory
          />
        ))}
        {projects.length === 0 && (
          <p className="portfolio-copy text-muted-foreground">
            作品一覧から公開作品をご確認ください。
          </p>
        )}
      </div>
    </section>
  );
}
