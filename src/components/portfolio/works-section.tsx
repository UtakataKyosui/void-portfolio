import { Link } from "@void/react";
import { ArrowRight } from "lucide-react";

import { ProjectCard } from "@/components/portfolio/project-card";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { Button } from "@/components/ui/button";
import { selectedProjects } from "@/content/portfolio";

export function WorksSection() {
  return (
    <section
      id="works"
      aria-labelledby="works-heading"
      className="flex scroll-mt-20 flex-col gap-8"
    >
      <SectionHeading id="works-heading" eyebrow="01 / SELECTED WORKS" title="代表作" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {selectedProjects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
      <Button asChild variant="outline" className="min-h-11 self-start">
        <Link href="/works">
          すべての作品を見る
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </section>
  );
}
