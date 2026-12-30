import { Link } from "@void/react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { ProjectVisual } from "@/components/portfolio/project-visual";

import { Badge, Card, LinkButton } from "@utakata-ui/react";
import { workTransitionNames } from "@/lib/view-transition";
import type { Props } from "./[slug].server";

export default function WorkPage({ project, hasArticle }: Props) {
  const transitionNames = workTransitionNames(project.slug);
  const study = project.caseStudy;

  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <LinkButton
        variant="ghost"
        className="-ml-3 min-h-11 self-start px-3 text-muted-foreground"
        href="/hobby"
        render={<Link href="/hobby" />}
      >
        <ArrowLeft aria-hidden="true" />
        趣味の開発一覧へ戻る
      </LinkButton>

      <Card.Root
        className="gap-0 border-border bg-card px-5 py-8 backdrop-blur-md sm:px-10 sm:py-10"
        style={{ viewTransitionName: transitionNames.card }}
      >
        <article className="flex flex-col gap-10 sm:gap-12">
          <header className="grid gap-5">
            <h1
              className="w-fit text-4xl font-semibold leading-tight text-balance sm:text-5xl"
              style={{ viewTransitionName: transitionNames.title }}
            >
              {project.title}
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {project.description}
            </p>
            <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm">
              <div className="grid gap-1">
                <dt className="text-muted-foreground">担当</dt>
                <dd>{project.role}</dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-muted-foreground">リポジトリ作成</dt>
                <dd>
                  <time dateTime={project.startedOn}>{project.startedOn.slice(0, 4)}年</time>
                </dd>
              </div>
            </dl>
            <ul className="flex flex-wrap gap-2" aria-label="使用技術">
              {project.tags.map((tag) => (
                <li key={tag}>
                  <Badge variant="subtle" className="rounded-full border-border px-3 py-1">
                    {tag}
                  </Badge>
                </li>
              ))}
            </ul>
          </header>

          {project.tool && (
            <section aria-labelledby="try-tool" className="grid gap-3 border-t border-border pt-7">
              <h2 id="try-tool" className="text-2xl font-semibold">
                ブラウザーで試す
              </h2>
              <p className="max-w-2xl leading-relaxed text-muted-foreground">
                入力したデータはこのブラウザーの中だけで処理し、サーバーへは送りません。
              </p>
              <LinkButton
                className="min-h-11 self-start whitespace-normal"
                href={`/utils-tools/${project.tool.slug}`}
                render={<Link href={`/utils-tools/${project.tool.slug}`} />}
              >
                {project.tool.label}
              </LinkButton>
            </section>
          )}

          <section
            aria-labelledby="completed-work"
            className="grid gap-4 border-t border-border pt-7"
          >
            <h2 id="completed-work" className="text-2xl font-semibold">
              完成したもの
            </h2>
            {study && (
              <>
                <p className="max-w-2xl leading-relaxed text-muted-foreground">{study.completed}</p>
                <div className="w-full max-w-3xl">
                  <ProjectVisual visual={study.visual} />
                </div>
              </>
            )}
            <div className="flex flex-wrap gap-3">
              <LinkButton
                variant="outline"
                className="min-h-11 whitespace-normal"
                href={project.href}
              >
                GitHubでコードを見る
                <ArrowUpRight aria-hidden="true" />
              </LinkButton>
              {study && (
                <LinkButton
                  variant="outline"
                  className="min-h-11 whitespace-normal"
                  href={study.resource.href}
                >
                  {study.resource.label}
                  <ArrowUpRight aria-hidden="true" />
                </LinkButton>
              )}
            </div>
          </section>

          {hasArticle && (
            <section
              aria-labelledby="read-article"
              className="grid gap-3 border-t border-border pt-7"
            >
              <h2 id="read-article" className="text-2xl font-semibold">
                制作記事
              </h2>
              <p className="max-w-2xl leading-relaxed text-muted-foreground">
                制作中の試行錯誤や経緯を、記事にまとめています。
              </p>
              <LinkButton
                variant="outline"
                className="min-h-11 self-start whitespace-normal"
                href={`/hobby/${project.slug}/article`}
                render={<Link href={`/hobby/${project.slug}/article`} />}
              >
                記事を読む
              </LinkButton>
            </section>
          )}

          {study && (
            <div className="grid gap-7">
              {[
                { heading: "課題", text: study.challenge },
                { heading: "判断と実装", text: study.implementation },
                { heading: "結果", text: study.outcome },
              ].map(({ heading, text }) => (
                <section
                  key={heading}
                  className="grid gap-3 border-t border-border pt-6 sm:grid-cols-[10rem_minmax(0,42rem)]"
                >
                  <h2 className="text-xl font-semibold">{heading}</h2>
                  <p className="leading-relaxed text-muted-foreground">{text}</p>
                </section>
              ))}
            </div>
          )}
        </article>
      </Card.Root>

      <nav aria-label="作品詳細の関連リンク" className="flex flex-wrap gap-3">
        <LinkButton
          variant="outline"
          className="min-h-11"
          href="/hobby"
          render={<Link href="/hobby" />}
        >
          趣味の開発一覧へ戻る
        </LinkButton>
        <LinkButton className="min-h-11" href="/#contact" render={<Link href="/#contact" />}>
          お問い合わせ
        </LinkButton>
      </nav>
    </main>
  );
}
