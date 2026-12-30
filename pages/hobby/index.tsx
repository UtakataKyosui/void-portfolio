import { Link } from "@void/react";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

import { ProjectCard } from "@/components/portfolio/project-card";
import { LinkButton } from "@utakata-ui/react";
import {
  filterProjectsByCategory,
  groupProjectsByCategory,
  projectCategories,
} from "@/content/portfolio";
import { overviewTransitionNames } from "@/lib/view-transition";
import type { Props } from "./index.server";

export default function WorksPage({ works }: Props) {
  const [category, setCategory] = useState("all");
  const visibleProjects = filterProjectsByCategory(works, category);
  const groups = groupProjectsByCategory(visibleProjects);

  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <LinkButton
        variant="ghost"
        className="-ml-3 min-h-11 self-start text-muted-foreground"
        href="/"
        render={<Link href="/" />}
      >
        <ArrowLeft aria-hidden="true" />
        ホームへ戻る
      </LinkButton>
      <header className="grid gap-3">
        <h1
          style={{ viewTransitionName: overviewTransitionNames.works }}
          className="text-4xl font-semibold sm:text-5xl"
        >
          趣味の個人開発
        </h1>
        <p className="leading-relaxed text-muted-foreground">
          暮らしや開発の手間を減らすために、趣味で作っているアプリ、ライブラリ、ツールを紹介します。掲載年と並び順は公開リポジトリの作成日をもとにしています。
        </p>
      </header>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <label className="grid min-w-0 gap-2 text-sm font-medium" htmlFor="works-category">
          用途で絞り込む
          <select
            id="works-category"
            className="min-h-11 max-w-full rounded-md border border-muted-foreground bg-background px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            value={category}
            onChange={(event) => setCategory(event.currentTarget.value)}
          >
            <option value="all">すべて</option>
            {Object.entries(projectCategories).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <p role="status" className="pb-2 text-sm text-muted-foreground">
          {visibleProjects.length === 0
            ? "該当する開発はありません"
            : `${visibleProjects.length}件`}
        </p>
      </div>
      {groups.map(({ key, label, projects }) => (
        <section key={key} aria-labelledby={`works-${key}`} className="grid gap-5">
          <h2 id={`works-${key}`} className="text-2xl font-semibold">
            {label}
          </h2>
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <li key={project.slug}>
                <ProjectCard project={project} showYear />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <LinkButton
        variant="outline"
        className="min-h-11 self-start"
        href="/#contact"
        render={<Link href="/#contact" />}
      >
        お問い合わせ
      </LinkButton>
    </main>
  );
}
