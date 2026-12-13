import { Link } from "@void/react";
import { ArrowLeft } from "lucide-react";

import { ProjectCard } from "@/components/portfolio/project-card";
import { Button } from "@/components/ui/button";
import { projectsByDate } from "@/content/portfolio";

export default function WorksPage() {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <Button asChild variant="ghost" className="-ml-3 min-h-11 self-start text-muted-foreground">
        <Link href="/">
          <ArrowLeft aria-hidden="true" />
          ホームへ戻る
        </Link>
      </Button>
      <header className="grid gap-3">
        <h1 className="text-4xl font-semibold sm:text-5xl">作品一覧</h1>
        <p className="leading-relaxed text-muted-foreground">
          執筆ツール、UIライブラリ、日々の開発や作業を支えるツールを紹介します。掲載年と並び順は公開リポジトリの作成日をもとにしています。
        </p>
      </header>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projectsByDate.map((project) => (
          <li key={project.slug}>
            <ProjectCard project={project} showYear heading="h2" />
          </li>
        ))}
      </ul>
      <Button asChild variant="outline" className="min-h-11 self-start">
        <Link href="/#contact">お問い合わせ</Link>
      </Button>
    </main>
  );
}
