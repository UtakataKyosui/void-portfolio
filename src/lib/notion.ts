// Notion の実績データベースから、公開する実績を取得する。
// 1ページを1件の実績として扱い、次のプロパティを読む。
//   タイトル（title） / 実績日（date） / 概要（rich_text） / 関連リンク（url） / 公開（checkbox）
// ブラウザへ返すのは Achievement の項目だけで、トークンや下書きの内容は含めない。

import { notionCacheScope, NOTION_FAILURE_RETRY_MS } from "./notion-cache-scope";

export type Achievement = {
  id: string;
  title: string;
  /** YYYY-MM-DD。未入力なら空文字 */
  date: string;
  summary: string;
  /** http(s) の URL。未入力なら空文字 */
  href: string;
};

type NotionRichText = { plain_text?: string };
type NotionProperty = {
  title?: Array<NotionRichText>;
  rich_text?: Array<NotionRichText>;
  date?: { start?: string } | null;
  url?: string | null;
  checkbox?: boolean;
};
type NotionPage = {
  id: string;
  archived?: boolean;
  in_trash?: boolean;
  properties?: Record<string, NotionProperty>;
};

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

export function toAchievement(page: NotionPage): Achievement | null {
  const properties = page.properties ?? {};
  const title = text(properties["タイトル"]?.title);
  if (!title || page.archived || page.in_trash || properties["公開"]?.checkbox !== true) {
    return null;
  }
  return {
    id: page.id,
    title,
    date: (properties["実績日"]?.date?.start ?? "").slice(0, 10),
    summary: text(properties["概要"]?.rich_text),
    href: safeHref(properties["関連リンク"]?.url),
  };
}

async function fetchAchievements(token: string, databaseId: string): Promise<Array<Achievement>> {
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
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    throw new Error(`Notion API が ${response.status} を返しました`);
  }
  const body: { results?: Array<NotionPage> } = await response.json();
  return (body.results ?? []).flatMap((page) => toAchievement(page) ?? []);
}

type Entry = {
  scope: string;
  expiresAt: number;
  items: Array<Achievement>;
  pending: Promise<Array<Achievement>> | undefined;
};
let cache: Entry | undefined;

/** Retain only a currently authorized publication; on refresh failure the public list is empty. */
export async function getAchievements(config: {
  token?: string;
  databaseId?: string;
}): Promise<Array<Achievement>> {
  const { token, databaseId } = config;
  if (!token || !databaseId) {
    cache = undefined;
    return [];
  }

  const scope = await notionCacheScope(token, databaseId);
  const now = Date.now();
  if (cache?.scope === scope) {
    if (cache.pending) {
      return cache.pending;
    }
    if (now < cache.expiresAt) {
      return cache.items;
    }
  }

  const entry: Entry = { scope, expiresAt: 0, items: [], pending: undefined };
  cache = entry;
  entry.pending = (async () => {
    try {
      entry.items = await fetchAchievements(token, databaseId);
      entry.expiresAt = now + REFRESH_INTERVAL_MS;
    } catch {
      // No response body, exception, or credentials in logs.
      // oxlint-disable-next-line no-console
      console.error("[notion] 実績を取得できませんでした");
      entry.items = [];
      entry.expiresAt = now + NOTION_FAILURE_RETRY_MS;
    } finally {
      entry.pending = undefined;
    }
    return cache === entry ? entry.items : [];
  })();
  return entry.pending;
}
