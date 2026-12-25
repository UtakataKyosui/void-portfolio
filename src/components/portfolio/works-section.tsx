import { Link } from "@void/react";
import { ArrowRight } from "lucide-react";

import { ProjectCard } from "@/components/portfolio/project-card";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { Button } from "@/components/ui/button";
import type { Project } from "@/content/portfolio";

/** Home の代表作。projects は D1 の featured_order 順で渡す */
export function WorksSection({ projects }: { projects: ReadonlyArray<Project> }) {
  return (
    <section
      id="hobby"
      aria-labelledby="works-heading"
      className="flex scroll-mt-20 flex-col gap-8"
    >
      <SectionHeading id="works-heading" eyebrow="01 / FEATURED CREATIONS" title="趣味の個人開発" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
      <Button asChild variant="outline" className="min-h-11 self-start">
        <Link href="/hobby">
          趣味の開発をすべて見る
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </section>
  );
}
