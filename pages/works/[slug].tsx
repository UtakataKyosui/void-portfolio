import { Link } from "@void/react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { workTransitionNames } from "@/lib/view-transition";
import type { Props } from "./[slug].server";

/** 作品の詳細ページ。トップページの作品カードから View Transition でつながる。 */
export default function WorkPage({ project }: Props) {
  const transitionNames = workTransitionNames(project.slug);

  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <Button asChild variant="ghost" className="-ml-3 min-h-11 self-start px-3 text-muted-foreground">
        <Link href="/#works">
          <ArrowLeft aria-hidden="true" />
          作品一覧へ戻る
        </Link>
      </Button>

      <Card
        className="gap-6 border-border bg-card px-5 py-8 backdrop-blur-md sm:px-10 sm:py-10"
        // トップページの作品カードと同じ名前
        style={{ viewTransitionName: transitionNames.card }}
      >
        <p className="text-sm font-medium tracking-wide text-primary">Works</p>
        <h1
          className="w-fit text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl"
          style={{ viewTransitionName: transitionNames.title }}
        >
          {project.title}
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground">
          {project.description}
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="Technologies">
          {project.tags.map((tag) => (
            <li key={tag}>
              <Badge
                variant="secondary"
                className="rounded-full border-border px-3 py-1 text-muted-foreground"
              >
                {tag}
              </Badge>
            </li>
          ))}
        </ul>
        <Button asChild className="min-h-11 self-start px-6">
          <a href={project.href}>
            {project.linkLabel}
            <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
      </Card>
    </main>
  );
}
