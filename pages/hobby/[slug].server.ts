import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { hasReadableArticle } from "@/lib/article-page";
import { articleSources } from "@/lib/article-sources";
import { ogImageMeta } from "@/lib/og-meta";
import { workStore } from "@/lib/works";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const project = await workStore(c.env).find(c.req.param("slug") ?? "");
  // 存在しない作品には作品一覧へ戻れる 404 ページを表示する。
  if (!project) {
    return c.notFound();
  }
  // 記事を表示できる作品だけ「記事を読む」を出す。取得に失敗しても詳細は表示する
  const hasArticle = await hasReadableArticle(project.slug, articleSources(c.env));
  return { project, hasArticle };
});

export const head = defineHead<Props>((_c, { project }) => {
  const title = `${project.title} | ${site.name}`;
  return {
    title,
    meta: [
      { name: "description", content: project.description },
      { property: "og:title", content: title },
      { property: "og:description", content: project.description },
      ...ogImageMeta(`/hobby/${project.slug}`, `「${project.title}」と${site.name}のエンブレム`),
    ],
  };
});
