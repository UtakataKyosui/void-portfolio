// ダッシュボードの「記事の紐づけ」。作品の slug と Notion ページを対応づける API の処理。
// Notion のトークンはここで使うだけで、レスポンスやログには含めない。
import { notionCacheScope } from "../notion-cache-scope";
import type { ArticleLinkStore } from "../article-links";
import { checkArticlePage, clearArticleCache, normalizePageId } from "../notion-article";
import type { ArticleConfig } from "../notion-article";
import type { WorkStore } from "../works";
import { DashboardError } from "./github";
import type { ArticleOption, ArticlesResult, JsonRecord } from "./shared";

const NOTION_VERSION = "2022-06-28";
const REQUEST_TIMEOUT_MS = 8000;
const PAGE_SIZE = 100;
/** Notion を呼ぶ操作（一覧の取得と保存）の、本人あたり 1 分の上限 */
export const notionRateLimit = 6;
export const articleListTtlMs = 60 * 1000;

type RichText = { plain_text?: string };
type ListedPage = {
  id?: string;
  archived?: boolean;
  in_trash?: boolean;
  properties?: Record<
    string,
    { type?: string; title?: Array<RichText>; checkbox?: boolean } | undefined
  >;
};
type PageList = { results?: Array<ListedPage>; has_more?: boolean };

let listCache: { key: string; at: number; pages: Array<ArticleOption>; truncated: boolean } | null =
  null;

export function clearArticleListCache() {
  listCache = null;
}

/** 設定が揃っていなければ not_configured を投げる。揃っていれば検証済みのデータベース ID を返す */
function requireConfig({ token, databaseId }: ArticleConfig) {
  const id = databaseId ? normalizePageId(databaseId) : null;
  if (!token || !id) {
    throw new DashboardError("notion_not_configured", 503);
  }
  return { token, databaseId: id };
}

function toOption(page: ListedPage): ArticleOption | null {
  const id = page.id ? normalizePageId(page.id) : null;
  if (!id || page.archived || page.in_trash) {
    return null;
  }
  const properties = page.properties ?? {};
  const titleProperty =
    properties["タイトル"]?.title !== undefined
      ? properties["タイトル"]
      : Object.values(properties).find((property) => property?.type === "title");
  const title = (titleProperty?.title ?? [])
    .map((item) => item.plain_text ?? "")
    .join("")
    .trim();
  return { id, title: title || "無題" };
}

async function queryPages(token: string, databaseId: string) {
  let list: PageList;
  try {
    const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "notion-version": NOTION_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        page_size: PAGE_SIZE,
        sorts: [{ timestamp: "last_edited_time", direction: "descending" }],
      }),
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      // トークンや応答本文を含めないよう、HTTP ステータスだけを記録する
      // oxlint-disable-next-line no-console
      console.error("[dashboard-articles] 一覧を取得できませんでした", response.status);
      throw new DashboardError("article_unavailable", 503);
    }
    list = await response.json();
  } catch (error) {
    if (error instanceof DashboardError) {
      throw error;
    }
    // oxlint-disable-next-line no-console
    console.error("[dashboard-articles] 一覧を取得できませんでした", "通信エラー");
    throw new DashboardError("article_unavailable", 503);
  }
  const pages = (list.results ?? []).flatMap((page) => toOption(page) ?? []);
  return { pages, truncated: list.has_more === true };
}

/** データベースのページ一覧（選択肢）と、作品ごとの現在の紐づけ */
export async function articleOverview(
  notion: ArticleConfig,
  works: WorkStore,
  links: ArticleLinkStore,
  now: number,
  allow: () => Promise<boolean>,
): Promise<ArticlesResult> {
  const { token, databaseId } = requireConfig(notion);
  const key = await notionCacheScope(token, databaseId);
  let listed = listCache;
  if (!listed || listed.key !== key || now - listed.at >= articleListTtlMs) {
    if (!(await allow())) {
      throw new DashboardError("rate_limited", 429);
    }
    listed = { key, at: now, ...(await queryPages(token, databaseId)) };
    listCache = listed;
  }
  const linked = new Map((await links.all()).map((link) => [link.slug, link.pageId]));
  return {
    pages: listed.pages,
    truncated: listed.truncated,
    works: (await works.all()).map(({ slug, title }) => ({
      slug,
      title,
      pageId: linked.get(slug) ?? null,
    })),
  };
}

const rejections = new Map<string, [code: string, status: number]>(
  Object.entries({
    not_configured: ["notion_not_configured", 503],
    invalid_id: ["article_input", 400],
    not_found: ["article_not_found", 422],
    not_in_database: ["article_not_in_database", 422],
    unavailable: ["article_unavailable", 503],
  }),
);

async function slugOf(input: JsonRecord, works: WorkStore) {
  if (typeof input.slug !== "string" || !(await works.find(input.slug))) {
    throw new DashboardError("article_input", 400);
  }
  return input.slug;
}

/** 作品とページを紐づける。データベースへの所属を、保存前に確認する */
export async function linkArticle(
  input: JsonRecord,
  notion: ArticleConfig,
  works: WorkStore,
  links: ArticleLinkStore,
  now: number,
  allow: () => Promise<boolean>,
) {
  const slug = await slugOf(input, works);
  const pageId =
    typeof input.pageId === "string" && input.pageId.length <= 64
      ? normalizePageId(input.pageId)
      : null;
  if (!pageId) {
    throw new DashboardError("article_input", 400);
  }
  requireConfig(notion);
  if (!(await allow())) {
    throw new DashboardError("rate_limited", 429);
  }
  const check = await checkArticlePage(notion, pageId);
  if (check.status !== "ok") {
    const [code, status] = rejections.get(check.status) ?? ["article_unavailable", 503];
    throw new DashboardError(code, status);
  }
  const previous = await links.get(slug);
  await links.set(slug, pageId, now);
  clearArticleCache(previous?.pageId);
  clearArticleCache(pageId);
  return { ok: true, slug, pageId, title: check.title };
}

/** 紐づけを解除する。未設定でも成功とする */
export async function unlinkArticle(
  input: JsonRecord,
  works: WorkStore,
  links: ArticleLinkStore,
) {
  const slug = await slugOf(input, works);
  const previous = await links.get(slug);
  await links.remove(slug);
  clearArticleCache(previous?.pageId);
  return { ok: true, slug };
}
