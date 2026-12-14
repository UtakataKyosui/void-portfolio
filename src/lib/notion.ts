// Notion の実績データベースから、公開する実績を取得する。
// 1ページを1件の実績として扱い、次のプロパティを読む。
//   タイトル（title） / 実績日（date） / 概要（rich_text） / 関連リンク（url） / 公開（checkbox）
//   関連記事（relation。任意）: 記事用データベースのページ。表示できるものだけを related に載せる
// ブラウザへ返すのは Achievement の項目だけで、トークンや下書きの内容は含めない。

/** 実績に関連する、記事用データベースの項目 */
export type RelatedItem = {
  title: string;
  /** サイト内で本文を表示するページのパス（/achievements/{id}） */
  href: string;
};

export type AchievementBase = {
  id: string;
  title: string;
  /** YYYY-MM-DD。未入力なら空文字 */
  date: string;
  summary: string;
  /** http(s) の URL。未入力なら空文字 */
  href: string;
};

export type Achievement = AchievementBase & { related: Array<RelatedItem> };

/** 取得直後の実績。関連ページの ID は、サーバー側で解決するまでブラウザへ渡さない */
export type AchievementSource = AchievementBase & { relatedIds: Array<string> };

/** 1 件の実績から辿る関連ページの上限 */
export const MAX_RELATED_PER_ACHIEVEMENT = 5;

type NotionRichText = { plain_text?: string };
type NotionProperty = {
  title?: Array<NotionRichText>;
  rich_text?: Array<NotionRichText>;
  date?: { start?: string } | null;
  url?: string | null;
  relation?: Array<{ id?: string }>;
};
type NotionPage = { id: string; properties?: Record<string, NotionProperty> };

const NOTION_VERSION = "2022-06-28";
const REQUEST_TIMEOUT_MS = 8000;
/** 取得できる最大件数。Notion の 1 回のレスポンス上限に合わせる */
const PAGE_SIZE = 100;
/** Notion の変更をサイトへ反映するまでの目安 */
export const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const text = (items: Array<NotionRichText> | undefined) =>
  (items ?? [])
    .map((item) => item.plain_text ?? "")
    .join("")
    .trim();

const safeHref = (value: string | null | undefined) => {
  if (!value) {
    return "";
  }
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:" ? value : "";
  } catch {
    return "";
  }
};

export function toAchievement(page: NotionPage): AchievementSource | null {
  const properties = page.properties ?? {};
  const title = text(properties["タイトル"]?.title);
  if (!title) {
    return null;
  }
  return {
    id: page.id,
    title,
    date: (properties["実績日"]?.date?.start ?? "").slice(0, 10),
    summary: text(properties["概要"]?.rich_text),
    href: safeHref(properties["関連リンク"]?.url),
    relatedIds: (properties["関連記事"]?.relation ?? [])
      .flatMap((item) => (item.id ? [item.id] : []))
      .slice(0, MAX_RELATED_PER_ACHIEVEMENT),
  };
}

async function fetchAchievements(token: string, databaseId: string): Promise<Array<AchievementSource>> {
  const response = await fetch(
    `https://api.notion.com/v1/databases/${encodeURIComponent(databaseId)}/query`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "notion-version": NOTION_VERSION,
      },
      // 公開にチェックが入ったページだけを、実績日の新しい順に取得する
      body: JSON.stringify({
        page_size: PAGE_SIZE,
        filter: { property: "公開", checkbox: { equals: true } },
        sorts: [{ property: "実績日", direction: "descending" }],
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    throw new Error(`Notion API が ${response.status} を返しました`);
  }
  const body: { results?: Array<NotionPage> } = await response.json();
  return (body.results ?? []).flatMap((page) => toAchievement(page) ?? []);
}

let cache: { at: number; items: Array<AchievementSource> } | undefined;

/**
 * 公開する実績を返す。設定がない、または取得に失敗したときは、
 * 直前に取得できた内容（なければ空配列）を返し、ページの表示を妨げない。
 */
export async function getAchievements(config: {
  token?: string;
  databaseId?: string;
}): Promise<Array<AchievementSource>> {
  const { token, databaseId } = config;
  if (!token || !databaseId) {
    return [];
  }

  const now = Date.now();
  if (cache && now - cache.at < REFRESH_INTERVAL_MS) {
    return cache.items;
  }

  try {
    const items = await fetchAchievements(token, databaseId);
    cache = { at: now, items };
    return items;
  } catch (error) {
    // oxlint-disable-next-line no-console
    console.error("[notion] 実績を取得できませんでした", error);
    // 失敗が続いても Notion へ連打しないよう、取得時刻を更新して間隔を空ける
    cache = { at: now, items: cache?.items ?? [] };
    return cache.items;
  }
}
