import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { env } from "void/env";

import { site } from "@/content/portfolio";
import { isRelatedPage } from "@/lib/achievement-related";
import { getArticle, normalizePageId } from "@/lib/notion-article";
import { getAchievements } from "@/lib/notion";

export type Props = InferProps<typeof loader>;

/** Notion の変更を反映するまでの目安（秒）。非公開に戻したときの消えるまでの上限でもある */
const CACHE_SECONDS = 300;

// 公開中の実績に関連づけたページだけを、本文ごとサイト内に表示する。
// 未設定・未公開・関連なし・存在しないページは理由を区別せず 404、取得失敗は 503。
export const loader = defineHandler(async (c) => {
  const pageId = normalizePageId(c.req.param("id") ?? "");
  const sources = await getAchievements({
    token: env.NOTION_TOKEN,
    databaseId: env.NOTION_ACHIEVEMENTS_DATABASE_ID,
  });
  const outcome =
    pageId && isRelatedPage(sources, pageId)
      ? await getArticle({ token: env.NOTION_API_TOKEN, databaseId: env.NOTION_DATABASE_ID }, pageId)
      : ({ status: "not_found" } as const);

  if (outcome.status === "ok") {
    c.header("Cache-Control", `public, s-maxage=${CACHE_SECONDS}`);
    return { state: "ok" as const, article: outcome.article };
  }

  c.header("Cache-Control", "no-store");
  c.header("X-Robots-Tag", "noindex");
  if (outcome.status === "unavailable") {
    c.status(503);
    c.header("Retry-After", "60");
    return { state: "unavailable" as const };
  }
  c.status(404);
  return { state: "missing" as const };
});

export const head = defineHead<Props>((_c, props) => {
  if (props.state !== "ok") {
    return { title: `記事 | ${site.name}`, meta: [{ name: "robots", content: "noindex" }] };
  }
  const title = `${props.article.title} | ${site.name}`;
  return {
    title,
    meta: [
      { name: "description", content: `${props.article.title}の記事です。` },
      { property: "og:title", content: title },
    ],
  };
});
