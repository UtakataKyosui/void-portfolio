import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { resolveArticleView } from "@/lib/article-page";
import { articleSources } from "@/lib/article-sources";
import { ogImageMeta } from "@/lib/og-meta";

export type Props = InferProps<typeof loader>;

/** Do not extend the in-memory publication cache through an additional edge/page cache. */
export const revalidate = 0;

export const loader = defineHandler(async (c) => {
  c.header("Cache-Control", "no-store");
  const view = await resolveArticleView(c.req.param("slug") ?? "", articleSources(c.env));

  // 存在しない作品には、作品用の 404 ページ（作品一覧と Home へ戻れる）を表示する。
  if (view.state === "no_work") {
    return c.notFound();
  }
  const work = { slug: view.project.slug, title: view.project.title };

  if (view.state === "ok") {
    return { state: "ok" as const, work, article: view.article };
  }

  // 本文を返さない状態は共有キャッシュに載せない。検索エンジンにも索引化させない
  c.header("X-Robots-Tag", "noindex");
  if (view.state === "unavailable") {
    c.status(503);
    c.header("Retry-After", "30");
    return { state: "unavailable" as const, work };
  }
  c.status(404);
  return { state: "missing" as const, work };
});

export const head = defineHead<Props>((_c, props) => {
  if (props.state !== "ok") {
    const title = `${props.work.title}の記事 | ${site.name}`;
    return { title, meta: [{ name: "robots", content: "noindex" }] };
  }
  const title = `${props.article.title} | ${site.name}`;
  const description = `${props.work.title}の制作記事です。`;
  return {
    title,
    meta: [
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      // 記事には作品の OGP 画像を使う
      ...ogImageMeta(
        `/hobby/${props.work.slug}`,
        `「${props.work.title}」と${site.name}のエンブレム`,
      ),
    ],
  };
});
