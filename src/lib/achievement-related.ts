// 実績に関連する記事用データベースの項目を解決する。
// 表示できるのは、公開された記事ページだけ。作品に紐づいていれば、記事ページへのリンクを付ける。
// Notion と D1 への依存は引数で受け取り、ページの loader から切り離して検証できるようにする。
import type { Achievement, AchievementSource, RelatedItem } from "./notion";

export type RelatedSources = {
  /** 公開された記事ページのタイトル。表示できなければ null */
  title: (pageId: string) => Promise<string | null>;
  /** 記事ページを表示できる作品の slug。紐づけがなければ null */
  slugFor: (pageId: string) => Promise<string | null>;
};

const compact = (id: string) => id.replaceAll("-", "").toLowerCase();

/** 紐づけを読めないときも実績は表示し、リンクだけを外す */
async function safely<T>(task: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await task();
  } catch {
    return fallback;
  }
}

export async function withRelated(
  sources: ReadonlyArray<AchievementSource>,
  related: RelatedSources,
): Promise<Array<Achievement>> {
  // 同じページが複数の実績から参照されても、問い合わせは 1 回にする
  const lookups = new Map<string, Promise<RelatedItem | null>>();
  const lookup = (pageId: string) => {
    const key = compact(pageId);
    let item = lookups.get(key);
    if (!item) {
      item = (async () => {
        const title = await safely(() => related.title(pageId), null);
        if (!title) {
          return null;
        }
        const slug = await safely(() => related.slugFor(pageId), null);
        return { title, href: slug ? `/hobby/${encodeURIComponent(slug)}/article` : "" };
      })();
      lookups.set(key, item);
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
