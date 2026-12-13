import { Link } from "@void/react";
import { ArrowRight } from "lucide-react";
import { routeUrl } from "void/routes";

import { ProjectVisual } from "@/components/portfolio/project-visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Project } from "@/content/portfolio";
import { workTransitionNames } from "@/lib/view-transition";

export function ProjectCard({
  project,
  showYear = false,
  heading = "h3",
}: {
  project: Project;
  showYear?: boolean;
  heading?: "h2" | "h3";
}) {
  const Heading = heading;
  const transitionNames = workTransitionNames(project.slug);
  const href = routeUrl("/works/[slug]", { params: { slug: project.slug } });

  return (
    <Card
      className="h-full gap-0 overflow-hidden border-border bg-card py-0 backdrop-blur-md transition-colors focus-within:border-primary/60 hover:border-primary/40"
      style={{ viewTransitionName: transitionNames.card }}
    >
      {project.caseStudy && <ProjectVisual visual={project.caseStudy.visual} thumbnail />}
      <div className="flex grow flex-col gap-4 p-5">
        <div className="grid gap-2">
          {showYear && (
            <time dateTime={project.startedOn} className="text-sm text-muted-foreground">
              {project.startedOn.slice(0, 4)}年
            </time>
          )}
          <Heading
            className="w-fit text-2xl font-medium leading-tight"
            style={{ viewTransitionName: transitionNames.title }}
          >
            {project.title}
          </Heading>
          <p className="leading-relaxed text-muted-foreground">{project.description}</p>
        </div>
        <p className="text-sm leading-relaxed">
          <span className="text-muted-foreground">担当</span> {project.role}
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="使用技術">
          {project.tags.map((tag) => (
            <li key={tag}>
              <Badge variant="secondary" className="rounded-full border-border px-2 py-1">
                {tag}
              </Badge>
            </li>
          ))}
        </ul>
        <div className="mt-auto border-t border-border/60 pt-2">
          <Button asChild variant="link" className="-ml-1 min-h-11 px-1 text-primary">
            <Link href={href} prefetch aria-label={`${project.title}の詳細を見る`}>
              詳細を見る
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
