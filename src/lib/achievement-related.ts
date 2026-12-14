// 実績に関連する記事用データベースの項目を解決し、サイト内の本文ページ（/achievements/{id}）へつなぐ。
// 表示できるのは、公開された記事ページだけ。Notion と D1 への依存は引数で受け取り、検証しやすくする。
import { normalizePageId } from "./notion-article";
import type { Achievement, AchievementSource, RelatedItem } from "./notion";

export type RelatedSources = {
  /** 公開された記事ページのタイトル。表示できなければ null */
  title: (pageId: string) => Promise<string | null>;
};

export const relatedPath = (pageId: string) => `/achievements/${pageId}`;

export async function withRelated(
  sources: ReadonlyArray<AchievementSource>,
  related: RelatedSources,
): Promise<Array<Achievement>> {
  // 同じページが複数の実績から参照されても、問い合わせは 1 回にする
  const lookups = new Map<string, Promise<RelatedItem | null>>();
  const lookup = (rawId: string) => {
    const pageId = normalizePageId(rawId);
    if (!pageId) {
      return Promise.resolve(null);
    }
    let item = lookups.get(pageId);
    if (!item) {
      item = related
        .title(pageId)
        .then((title) => (title ? { title, href: relatedPath(pageId) } : null))
        .catch(() => null);
      lookups.set(pageId, item);
    }
    return item;
  };

  return Promise.all(
    sources.map(async ({ relatedIds, ...achievement }) => {
      const items = await Promise.all(relatedIds.map(lookup));
      return { ...achievement, related: items.flatMap((item) => item ?? []) };
    }),
  );
}

/** 公開中の実績から関連づけられているページか。ここに含まれるページだけを本文ページで表示する */
export function isRelatedPage(sources: ReadonlyArray<AchievementSource>, pageId: string): boolean {
  const id = normalizePageId(pageId);
  return (
    id !== null && sources.some((source) => source.relatedIds.some((r) => normalizePageId(r) === id))
  );
}
