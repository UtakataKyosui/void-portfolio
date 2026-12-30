import { Link } from "@void/react";
import { routeUrl } from "void/routes";
import { ArrowLeft } from "lucide-react";

import { ArticleBlocks } from "@/components/portfolio/article-blocks";
import { Card, LinkButton } from "@utakata-ui/react";

import type { Props } from "./article.server";

const mainClass =
  "relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28";

export default function WorkArticlePage(props: Props) {
  const { work } = props;
  const detailHref = routeUrl("/hobby/[slug]", { params: { slug: work.slug } });

  if (props.state !== "ok") {
    const unavailable = props.state === "unavailable";
    return (
      <main id="top" className={mainClass}>
        <h1 className="text-4xl font-semibold text-balance">
          {unavailable ? "記事を読み込めませんでした" : "記事が見つかりません"}
        </h1>
        <p
          className="max-w-2xl leading-relaxed text-muted-foreground"
          role={unavailable ? "alert" : undefined}
        >
          {unavailable
            ? "時間をおいて、もう一度開いてください。"
            : `「${work.title}」の記事は、まだ公開していません。`}
        </p>
        <nav aria-label="記事の関連リンク" className="flex flex-wrap gap-3">
          <LinkButton className="min-h-11" href={detailHref} render={<Link href={detailHref} />}>
            作品詳細へ戻る
          </LinkButton>
          <LinkButton
            variant="outline"
            className="min-h-11"
            href="/hobby"
            render={<Link href="/hobby" />}
          >
            趣味の開発一覧へ戻る
          </LinkButton>
          <LinkButton
            variant="outline"
            className="min-h-11"
            href={unavailable ? "/#contact" : "/"}
            render={<Link href={unavailable ? "/#contact" : "/"} />}
          >
            {unavailable ? "お問い合わせ" : "ホームへ戻る"}
          </LinkButton>
        </nav>
      </main>
    );
  }

  const { article } = props;
  return (
    <main id="top" className={mainClass}>
      <LinkButton
        variant="ghost"
        className="-ml-3 min-h-11 self-start px-3 text-muted-foreground"
        href={detailHref}
        render={<Link href={detailHref} />}
      >
        <ArrowLeft aria-hidden="true" />
        {work.title}の詳細へ戻る
      </LinkButton>

      <Card.Root className="gap-0 border-border bg-card px-5 py-8 backdrop-blur-md sm:px-10 sm:py-10">
        <article className="flex flex-col gap-10">
          <header className="grid gap-4">
            <p className="text-sm text-muted-foreground">{work.title}の制作記事</p>
            <h1 className="text-4xl font-semibold leading-tight text-balance sm:text-5xl">
              {article.title}
            </h1>
            {article.updatedAt && (
              <p className="text-sm text-muted-foreground">
                最終更新: <time dateTime={article.updatedAt}>{article.updatedAt}</time>
              </p>
            )}
          </header>
          <ArticleBlocks blocks={article.blocks} />
        </article>
      </Card.Root>

      <nav aria-label="記事の関連リンク" className="flex flex-wrap gap-3">
        <LinkButton
          variant="outline"
          className="min-h-11"
          href={detailHref}
          render={<Link href={detailHref} />}
        >
          作品詳細へ戻る
        </LinkButton>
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
