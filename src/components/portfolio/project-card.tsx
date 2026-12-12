import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Project } from "@/content/portfolio";

type ProjectCardProps = {
  project: Project;
  /** サムネイル画像。未指定なら水中風のグラデーションを表示する。 */
  imageSrc?: string;
};

export function ProjectCard({ project, imageSrc }: ProjectCardProps) {
  return (
    <Card className="h-full gap-0 overflow-hidden border-border bg-card py-0 backdrop-blur-md transition-colors hover:border-primary/40">
      {/* サムネイルはモバイルのみ。画像が未設定の間、広い画面ではテキストだけのカードにする */}
      <div
        className={
          "aspect-video w-full overflow-hidden bg-background" + (imageSrc ? "" : " md:hidden")
        }
      >
        {imageSrc ? (
          <img src={imageSrc} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <div
            aria-hidden="true"
            className="size-full bg-[radial-gradient(ellipse_at_30%_20%,oklch(0.8_0.13_200/25%),transparent_60%),linear-gradient(to_bottom,var(--glow),var(--abyss))]"
          />
        )}
      </div>

      <CardHeader className="gap-2 px-5 pt-5 sm:px-6 md:pt-6">
        <CardTitle className="text-2xl font-medium">
          <h3>{project.title}</h3>
        </CardTitle>
        <CardDescription className="text-base leading-relaxed">
          {project.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5 pt-4 sm:px-6">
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
      </CardContent>

      <CardFooter className="mt-auto px-5 pt-1 pb-4 sm:px-6 md:mx-6 md:mt-6 md:border-t md:border-border/60 md:px-0 md:pt-3 md:pb-3">
        <Button asChild variant="link" className="-ml-1 min-h-11 px-1 text-primary">
          <a href={project.href}>
            {project.linkLabel}
            <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}
