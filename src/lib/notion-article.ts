// Notion の記事ページを、/hobby/{slug}/article に表示する形へ変換して取得する。
// 記事に使えるのは、NOTION_DATABASE_ID のデータベースに属し、「公開」チェックボックスが
// 入っているページだけ。保存時と、表示用に取得し直すたびに確認する。
// 外へ返す Article には、本文のブロックとタイトル・最終更新日だけを含める。
// トークン、ページの URL、他のプロパティ、作成者などは含めない。

export type Span = {
  text: string;
  /** http(s) の URL。Notion 内へのリンクと、それ以外のスキームは文字だけにする */
  href?: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
};

export type ListItem = { text: Array<Span>; children: Array<ArticleBlock> };

export type ArticleBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: Array<Span> }
  | { type: "paragraph"; text: Array<Span> }
  | { type: "list"; ordered: boolean; items: Array<ListItem> }
  | { type: "todo"; checked: boolean; text: Array<Span>; children: Array<ArticleBlock> }
  | { type: "quote"; text: Array<Span>; children: Array<ArticleBlock> }
  | { type: "callout"; icon: string; text: Array<Span>; children: Array<ArticleBlock> }
  | { type: "toggle"; text: Array<Span>; children: Array<ArticleBlock> }
  | { type: "divider" }
  | { type: "code"; language: string; text: string }
  | { type: "image"; src: string; caption: string }
  | { type: "bookmark"; href: string; caption: string };

export type Article = {
  title: string;
  /** YYYY-MM-DD */
  updatedAt: string;
  blocks: Array<ArticleBlock>;
};

export type ArticleConfig = { token?: string; databaseId?: string };

/**
 * not_found は、ページがない・公開対象でない・設定がない、のいずれも区別せず表す。
 * unavailable は、取得に失敗して表示できる内容もない状態。
 */
export type ArticleOutcome =
  | { status: "ok"; article: Article }
  | { status: "not_found" }
  | { status: "unavailable" };

/** 保存前の確認結果。理由を区別して返す */
export type PageCheck =
  | { status: "ok"; title: string }
  | {
      status:
        | "not_configured"
        | "invalid_id"
        | "not_found"
        | "not_in_database"
        | "not_published"
        | "unavailable";
    };

type RichText = {
  type?: string;
  plain_text?: string;
  text?: { link?: { url?: string } | null };
  annotations?: { bold?: boolean; italic?: boolean; strikethrough?: boolean; code?: boolean };
};
type BlockData = {
  rich_text?: Array<RichText>;
  caption?: Array<RichText>;
  checked?: boolean;
  language?: string;
  url?: string;
  type?: string;
  icon?: { type?: string; emoji?: string } | null;
  file?: { url?: string };
  external?: { url?: string };
};
type NotionBlock = {
  id: string;
  type: string;
  has_children?: boolean;
  [key: string]: BlockData | string | boolean | undefined;
};
type BlockList = {
  results?: Array<NotionBlock>;
  has_more?: boolean;
  next_cursor?: string | null;
};
type NotionPage = {
  archived?: boolean;
  in_trash?: boolean;
  last_edited_time?: string;
  parent?: { type?: string; database_id?: string };
  properties?: Record<
    string,
    { type?: string; title?: Array<RichText>; checkbox?: boolean } | undefined
  >;
};

const NOTION_VERSION = "2022-06-28";
const REQUEST_TIMEOUT_MS = 8000;
const PAGE_SIZE = 100;
/** Notion の変更を反映するまでの目安。画像 URL の失効（約 1 時間）より十分短くする */
export const ARTICLE_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const MAX_DEPTH = 3;
const MAX_BLOCKS = 500;
const MAX_REQUESTS = 30;

const PAGE_ID = /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const NOTION_HOST = /(?:^|\.)notion\.(?:so|site|com)$/;

/** ページ ID を、ハイフンなしの小文字 32 桁にそろえる。形式が違えば null */
export function normalizePageId(value: string): string | null {
  const id = value.trim();
  return PAGE_ID.test(id) ? id.replaceAll("-", "").toLowerCase() : null;
}

const compactId = (value: string) => value.replaceAll("-", "").toLowerCase();

const parseUrl = (value: string | null | undefined) => {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
};

/** 外部のリンクとして出してよい URL だけを返す。Notion 内のページへのリンクは除く */
const linkHref = (value: string | null | undefined) => {
  const url = parseUrl(value);
  const web = url?.protocol === "https:" || url?.protocol === "http:";
  return url && web && !NOTION_HOST.test(url.hostname) ? url.href : undefined;
};

const plain = (items: Array<RichText> | undefined) =>
  (items ?? []).map((item) => item.plain_text ?? "").join("");

function spans(items: Array<RichText> | undefined): Array<Span> {
  return (items ?? []).flatMap((item) => {
    const text = item.plain_text ?? "";
    if (!text) {
      return [];
    }
    const { bold, italic, strikethrough, code } = item.annotations ?? {};
    const href = item.type === "text" ? linkHref(item.text?.link?.url) : undefined;
    return [
      {
        text,
        ...(href && { href }),
        ...(bold && { bold }),
        ...(italic && { italic }),
        ...(strikethrough && { strike: true }),
        ...(code && { code }),
      },
    ];
  });
}

type Budget = { requests: number; blocks: number };

class NotionStatusError extends Error {
  constructor(readonly status: number) {
    super(`Notion API が ${status} を返しました`);
  }
}

async function notionGet<T>(token: string, path: string): Promise<T> {
  const response = await fetch(`https://api.notion.com${path}`, {
    headers: { authorization: `Bearer ${token}`, "notion-version": NOTION_VERSION },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new NotionStatusError(response.status);
  }
  return response.json();
}

async function listChildren(
  token: string,
  parentId: string,
  budget: Budget,
): Promise<Array<NotionBlock>> {
  if (!PAGE_ID.test(parentId)) {
    return [];
  }
  const blocks: Array<NotionBlock> = [];
  let cursor: string | undefined;
  do {
    if (budget.requests >= MAX_REQUESTS || budget.blocks >= MAX_BLOCKS) {
      // oxlint-disable-next-line no-console
      console.warn("[notion-article] 上限に達したため、読み込みを打ち切りました");
      break;
    }
    budget.requests += 1;
    const query = `page_size=${PAGE_SIZE}${cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : ""}`;
    const body: BlockList = await notionGet(token, `/v1/blocks/${parentId}/children?${query}`);
    const results = body.results ?? [];
    budget.blocks += results.length;
    blocks.push(...results);
    cursor = body.has_more ? (body.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return blocks;
}

async function loadBlocks(
  token: string,
  parentId: string,
  depth: number,
  budget: Budget,
): Promise<Array<ArticleBlock>> {
  const result: Array<ArticleBlock> = [];
  for (const block of await listChildren(token, parentId, budget)) {
    const raw = block[block.type];
    const data: BlockData = typeof raw === "object" ? raw : {};
    const text = spans(data.rich_text);
    const children = () =>
      block.has_children && depth < MAX_DEPTH
        ? loadBlocks(token, block.id, depth + 1, budget)
        : Promise.resolve([]);

    switch (block.type) {
      case "heading_1":
      case "heading_2":
      case "heading_3": {
        const level = block.type === "heading_1" ? 1 : block.type === "heading_2" ? 2 : 3;
        result.push({ type: "heading", level, text });
        break;
      }
      case "paragraph":
        // 空行は読み飛ばす。入れ子の内容は同じ階層に続けて並べる
        if (text.length > 0) {
          result.push({ type: "paragraph", text });
        }
        result.push(...(await children()));
        break;
      case "bulleted_list_item":
      case "numbered_list_item": {
        const ordered = block.type === "numbered_list_item";
        const item = { text, children: await children() };
        const last = result.at(-1);
        if (last?.type === "list" && last.ordered === ordered) {
          last.items.push(item);
        } else {
          result.push({ type: "list", ordered, items: [item] });
        }
        break;
      }
      case "to_do":
        result.push({
          type: "todo",
          checked: data.checked === true,
          text,
          children: await children(),
        });
        break;
      case "quote":
        result.push({ type: "quote", text, children: await children() });
        break;
      case "callout":
        result.push({
          type: "callout",
          icon: data.icon?.type === "emoji" ? (data.icon.emoji ?? "") : "",
          text,
          children: await children(),
        });
        break;
      case "toggle":
        result.push({ type: "toggle", text, children: await children() });
        break;
      case "divider":
        result.push({ type: "divider" });
        break;
      case "code":
        result.push({
          type: "code",
          language: data.language && data.language !== "plain text" ? data.language : "",
          text: plain(data.rich_text),
        });
        break;
      case "image": {
        // 画像は https のものだけ許可し、Notion 保存の画像も URL を直接参照する
        const src = parseUrl(data.type === "external" ? data.external?.url : data.file?.url);
        if (src?.protocol === "https:") {
          result.push({ type: "image", src: src.href, caption: plain(data.caption).trim() });
        } else {
          skip(block.type);
        }
        break;
      }
      case "bookmark":
      case "link_preview": {
        const href = linkHref(data.url);
        if (href) {
          result.push({ type: "bookmark", href, caption: plain(data.caption).trim() });
        } else {
          skip(block.type);
        }
        break;
      }
      default:
        skip(block.type);
    }
  }
  return result;
}

/** 対象外のブロックは表示しない。ログには種別だけ残し、本文は記録しない */
function skip(type: string) {
  // oxlint-disable-next-line no-console
  console.warn("[notion-article] 対象外のブロックを読み飛ばしました", type);
}

type Inspection =
  | { status: "ok"; title: string; updatedAt: string }
  | { status: "not_found" | "not_in_database" | "not_published" };

/** ページが存在し、データベースに属し、公開されているかを確認する */
async function inspectPage(token: string, databaseId: string, pageId: string): Promise<Inspection> {
  let page: NotionPage;
  try {
    page = await notionGet(token, `/v1/pages/${pageId}`);
  } catch (error) {
    // 削除された、または共有が外れたページは、存在しないものとして扱う
    if (error instanceof NotionStatusError && (error.status === 404 || error.status === 403)) {
      return { status: "not_found" };
    }
    throw error;
  }
  if (page.archived || page.in_trash) {
    return { status: "not_found" };
  }
  const parentId = page.parent?.type === "database_id" ? page.parent.database_id : undefined;
  if (!parentId || compactId(parentId) !== compactId(databaseId)) {
    return { status: "not_in_database" };
  }
  const properties = page.properties ?? {};
  if (properties["公開"]?.checkbox !== true) {
    return { status: "not_published" };
  }
  const titleProperty =
    properties["タイトル"]?.title !== undefined
      ? properties["タイトル"]
      : Object.values(properties).find((property) => property?.type === "title");
  return {
    status: "ok",
    title: plain(titleProperty?.title).trim() || "無題",
    updatedAt: (page.last_edited_time ?? "").slice(0, 10),
  };
}

/** 保存前に、ページを記事として使えるかを確認する。結果をキャッシュしない */
export async function checkArticlePage(
  config: ArticleConfig,
  rawPageId: string,
): Promise<PageCheck> {
  const { token, databaseId } = config;
  if (!token || !databaseId) {
    return { status: "not_configured" };
  }
  const pageId = normalizePageId(rawPageId);
  if (!pageId) {
    return { status: "invalid_id" };
  }
  try {
    const inspection = await inspectPage(token, databaseId, pageId);
    return inspection.status === "ok"
      ? { status: "ok", title: inspection.title }
      : { status: inspection.status };
  } catch (error) {
    logFailure(error);
    return { status: "unavailable" };
  }
}

function logFailure(error: unknown) {
  // トークンや本文を含めないよう、HTTP ステータスだけを記録する
  const detail = error instanceof NotionStatusError ? error.status : "通信エラー";
  // oxlint-disable-next-line no-console
  console.error("[notion-article] 記事を取得できませんでした", detail);
}

type Settled = Exclude<ArticleOutcome, { status: "unavailable" }>;

async function fetchArticle(token: string, databaseId: string, pageId: string): Promise<Settled> {
  const inspection = await inspectPage(token, databaseId, pageId);
  if (inspection.status !== "ok") {
    return { status: "not_found" };
  }
  const blocks = await loadBlocks(token, pageId, 0, { requests: 0, blocks: 0 });
  return {
    status: "ok",
    article: { title: inspection.title, updatedAt: inspection.updatedAt, blocks },
  };
}

const cache = new Map<string, { at: number; outcome: Settled }>();

function remember(pageId: string, now: number, outcome: Settled) {
  cache.delete(pageId);
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next();
    if (!oldest.done) {
      cache.delete(oldest.value);
    }
  }
  cache.set(pageId, { at: now, outcome });
}

/** 紐づけを変えたときなどに、キャッシュを捨てる。引数なしなら全て */
export function clearArticleCache(pageId?: string) {
  if (pageId) {
    cache.delete(pageId);
    titleCache.delete(pageId);
  } else {
    cache.clear();
    titleCache.clear();
  }
}

/**
 * 表示用の記事を返す。Notion の変更は 5 分を目安に反映する。
 * 取得に失敗したときは直前の内容を使い、なければ unavailable を返す。
 */
export async function getArticle(
  config: ArticleConfig,
  rawPageId: string,
): Promise<ArticleOutcome> {
  const { token, databaseId } = config;
  const pageId = normalizePageId(rawPageId);
  if (!token || !databaseId || !pageId) {
    return { status: "not_found" };
  }

  const now = Date.now();
  const cached = cache.get(pageId);
  if (cached && now - cached.at < ARTICLE_REFRESH_INTERVAL_MS) {
    return cached.outcome;
  }

  try {
    const outcome = await fetchArticle(token, databaseId, pageId);
    remember(pageId, now, outcome);
    return outcome;
  } catch (error) {
    logFailure(error);
    if (cached?.outcome.status === "ok") {
      // 失敗が続いても Notion へ連打しないよう、取得時刻を更新して間隔を空ける
      remember(pageId, now, cached.outcome);
      return cached.outcome;
    }
    return { status: "unavailable" };
  }
}

const titleCache = new Map<string, { at: number; title: string | null }>();

/**
 * 実績に関連づける記事ページのタイトルを返す。公開されたページだけが対象で、
 * 見つからない・未公開・データベース外・取得失敗のときは null（理由は区別しない）。
 * 本文は読まないので、記事ページの表示とは別に軽く呼べる。
 */
export async function getArticleTitle(
  config: ArticleConfig,
  rawPageId: string,
): Promise<string | null> {
  const { token, databaseId } = config;
  const pageId = normalizePageId(rawPageId);
  if (!token || !databaseId || !pageId) {
    return null;
  }

  const now = Date.now();
  const cached = titleCache.get(pageId);
  if (cached && now - cached.at < ARTICLE_REFRESH_INTERVAL_MS) {
    return cached.title;
  }

  let title: string | null;
  try {
    const inspection = await inspectPage(token, databaseId, pageId);
    title = inspection.status === "ok" ? inspection.title : null;
  } catch (error) {
    logFailure(error);
    // 失敗が続いても Notion へ連打しないよう、直前の結果を使って間隔を空ける
    title = cached?.title ?? null;
  }
  if (titleCache.size >= MAX_CACHE_ENTRIES * 2) {
    titleCache.clear();
  }
  titleCache.set(pageId, { at: now, title });
  return title;
}
