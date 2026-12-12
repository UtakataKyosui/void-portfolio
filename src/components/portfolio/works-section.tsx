import { ProjectCard } from "@/components/portfolio/project-card";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { projects } from "@/content/portfolio";

export function WorksSection() {
  return (
    <section
      id="works"
      aria-labelledby="works-heading"
      className="flex scroll-mt-20 flex-col gap-8"
    >
      <SectionHeading
        id="works-heading"
        title="Selected Works"
        description="Recent systems, interfaces, and interactive experiments."
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard key={project.title} project={project} />
        ))}
      </div>
    </section>
  );
}
