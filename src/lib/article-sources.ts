// 記事ページと作品詳細が使う、D1（紐づけ）と Notion（本文）の取得元を組み立てる。
import { env } from "void/env";
import { ArticleLinkStore } from "./article-links";
import type { ArticleSources } from "./article-page";
import type { DashboardDb } from "./dashboard/store";
import type { RelatedSources } from "./achievement-related";
import { getArticle, getArticleTitle, normalizePageId } from "./notion-article";

export function articleSources(bindings: { DB?: DashboardDb }): ArticleSources {
  return {
    linkedPageId: async (slug) => {
      if (!bindings.DB) {
        return null;
      }
      return (await new ArticleLinkStore(bindings.DB).get(slug))?.pageId ?? null;
    },
    article: (pageId) =>
      getArticle({ token: env.NOTION_API_TOKEN, databaseId: env.NOTION_DATABASE_ID }, pageId),
  };
}

/** 実績の関連項目を解決する取得元。紐づけは 1 回だけ読み、記事ページごとに引き直さない */
export function relatedSources(bindings: { DB?: DashboardDb }): RelatedSources {
  let links: Promise<Map<string, string>> | undefined;
  const slugsByPage = () => {
    links ??= (async () => {
      if (!bindings.DB) {
        return new Map<string, string>();
      }
      const all = await new ArticleLinkStore(bindings.DB).all();
      return new Map(all.map((link) => [link.pageId, link.slug]));
    })();
    return links;
  };
  return {
    title: (pageId) =>
      getArticleTitle({ token: env.NOTION_API_TOKEN, databaseId: env.NOTION_DATABASE_ID }, pageId),
    slugFor: async (pageId) => {
      const normalized = normalizePageId(pageId);
      return (normalized && (await slugsByPage()).get(normalized)) || null;
    },
  };
}
