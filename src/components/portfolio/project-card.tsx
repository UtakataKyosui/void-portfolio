import { Link } from "@void/react";
import { ArrowRight } from "lucide-react";
import { routeUrl } from "void/routes";

import { ProjectVisual } from "@/components/portfolio/project-visual";

import { Badge, Card, LinkButton } from "@utakata-ui/react";
import { projectCategories } from "@/content/portfolio";
import type { Project } from "@/content/portfolio";
import { workTransitionNames } from "@/lib/view-transition";

export function ProjectCard({
  project,
  showYear = false,
  showCategory = false,
  heading = "h3",
  compact = false,
}: {
  project: Project;
  showYear?: boolean;
  showCategory?: boolean;
  heading?: "h2" | "h3";
  compact?: boolean;
}) {
  const Heading = heading;
  const transitionNames = workTransitionNames(project.slug);
  const href = routeUrl("/hobby/[slug]", { params: { slug: project.slug } });

  return (
    <Card.Root
      className="h-full gap-0 overflow-hidden border-border bg-card py-0 backdrop-blur-md transition-colors focus-within:border-primary/60 hover:border-primary/40"
      style={{ viewTransitionName: transitionNames.card }}
    >
      {project.caseStudy && (
        <div className={compact ? "hidden md:block" : undefined}>
          <ProjectVisual visual={project.caseStudy.visual} thumbnail />
        </div>
      )}
      <div
        className={
          compact ? "flex grow flex-col gap-2 p-4 md:gap-4 md:p-5" : "flex grow flex-col gap-4 p-5"
        }
      >
        <div className="grid gap-2">
          {(showCategory || showYear) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {showCategory && <span>{projectCategories[project.category]}</span>}
              {showYear && (
                <time dateTime={project.startedOn}>{project.startedOn.slice(0, 4)}年</time>
              )}
            </div>
          )}
          <Heading
            className={
              compact
                ? "w-fit text-xl font-medium leading-tight md:text-2xl"
                : "w-fit text-2xl font-medium leading-tight"
            }
            style={{ viewTransitionName: transitionNames.title }}
          >
            {project.title}
          </Heading>
          <p
            className={
              compact
                ? "line-clamp-2 text-sm leading-relaxed text-muted-foreground md:line-clamp-3"
                : "leading-relaxed text-muted-foreground"
            }
          >
            {project.description}
          </p>
        </div>
        {!compact && (
          <>
            <p className="text-sm leading-relaxed">
              <span className="text-muted-foreground">担当</span> {project.role}
            </p>
            <ul className="flex flex-wrap gap-2" aria-label="使用技術">
              {project.tags.map((tag) => (
                <li key={tag}>
                  <Badge variant="subtle" className="rounded-full border-border px-2 py-1">
                    {tag}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        )}
        <div
          className={
            compact
              ? "mt-auto border-t border-border/60 md:pt-2"
              : "mt-auto border-t border-border/60 pt-2"
          }
        >
          <LinkButton
            variant="link"
            className="-ml-1 min-h-11 px-1 text-primary"
            href={href}
            aria-label={`${project.title}の詳細を見る`}
            render={<Link href={href} prefetch />}
          >
            詳細を見る
            <ArrowRight aria-hidden="true" />
          </LinkButton>
        </div>
      </div>
    </Card.Root>
  );
}
