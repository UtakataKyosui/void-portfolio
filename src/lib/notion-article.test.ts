// oxlint-disable no-console
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOTION_FAILURE_RETRY_MS } from "./notion-cache-scope";
import {
  ARTICLE_REFRESH_INTERVAL_MS,
  checkArticlePage,
  clearArticleCache,
  getArticle,
  normalizePageId,
} from "./notion-article";

type Json = string | number | boolean | null | undefined | Array<Json> | { [key: string]: Json };

const token = "secret-token";
const databaseId = "11111111-2222-3333-4444-555555555555";
const config = { token, databaseId };
const pageId = "0123456789abcdef0123456789abcdef";

const rt = (plain_text: string, extra: Record<string, Json> = {}) => ({
  type: "text",
  plain_text,
  annotations: {},
  text: { link: null },
  ...extra,
});
const block = (type: string, data: Record<string, Json>, extra: Record<string, Json> = {}) => ({
  id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  type,
  has_children: false,
  [type]: data,
  ...extra,
});

type PageOptions = { parent?: string; archived?: boolean; title?: string };
const page = ({
  parent = databaseId,
  archived = false,
  title = "記事",
}: PageOptions = {}) => ({
  archived,
  last_edited_time: "2026-12-01T10:20:30.000Z",
  parent: { type: "database_id", database_id: parent },
  properties: {
    タイトル: { type: "title", title: [rt(title)] },
  },
});

type Mock = { page?: Json; pageStatus?: number; blocks?: Record<string, Array<Json>> };
let state: Mock;
let requests: Array<{ path: string; headers: Headers }>;

function install() {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string, init?: RequestInit) => {
      const url = new URL(input);
      requests.push({ path: url.pathname + url.search, headers: new Headers(init?.headers) });
      if (url.pathname === `/v1/pages/${pageId}`) {
        return Promise.resolve(
          state.pageStatus
            ? new Response("{}", { status: state.pageStatus })
            : Response.json(state.page ?? page()),
        );
      }
      const match = /^\/v1\/blocks\/([^/]+)\/children$/.exec(url.pathname);
      const id = match?.[1] ?? "";
      const all = state.blocks?.[id] ?? [];
      const start = Number(url.searchParams.get("start_cursor") ?? 0);
      const results = all.slice(start, start + 2);
      const more = start + 2 < all.length;
      return Promise.resolve(
        Response.json({ results, has_more: more, next_cursor: more ? String(start + 2) : null }),
      );
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T00:00:00Z"));
  clearArticleCache();
  state = {};
  requests = [];
  install();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function blocksOf(blocks: Array<Json>) {
  state.blocks = { ...state.blocks, [pageId]: blocks };
  const outcome = await getArticle(config, pageId);
  if (outcome.status !== "ok") {
    throw new Error(`記事を取得できません: ${outcome.status}`);
  }
  return outcome.article.blocks;
}

describe("normalizePageId", () => {
  it("ハイフンの有無にかかわらず、ハイフンなしの小文字にそろえる", () => {
    expect(normalizePageId("01234567-89AB-cdef-0123-456789abcdef")).toBe(pageId);
    expect(normalizePageId(` ${pageId.toUpperCase()} `)).toBe(pageId);
  });

  it("32 桁の 16 進数でなければ null を返す", () => {
    for (const value of [
      "",
      "abc",
      `${pageId}0`,
      "../users",
      `${pageId.slice(1)}z`,
      "0123-4567-89abcdef0123456789abcdef",
    ]) {
      expect(normalizePageId(value)).toBeNull();
    }
  });
});

describe("ブロックの変換", () => {
  it("見出し・段落・コード・引用・区切り線を変換し、空の段落は読み飛ばす", async () => {
    const blocks = await blocksOf([
      block("heading_2", { rich_text: [rt("経緯")] }),
      block("paragraph", {
        rich_text: [
          rt("本文"),
          rt("太字", {
            annotations: { bold: true, italic: true, strikethrough: true, code: true },
          }),
        ],
      }),
      block("paragraph", { rich_text: [] }),
      block("code", { language: "typescript", rich_text: [rt("const a = 1;\n")] }),
      block("code", { language: "plain text", rich_text: [rt("log")] }),
      block("quote", { rich_text: [rt("引用")] }),
      block("divider", {}),
    ]);
    expect(blocks).toEqual([
      { type: "heading", level: 2, text: [{ text: "経緯" }] },
      {
        type: "paragraph",
        text: [
          { text: "本文" },
          { text: "太字", bold: true, italic: true, strike: true, code: true },
        ],
      },
      { type: "code", language: "typescript", text: "const a = 1;\n" },
      { type: "code", language: "", text: "log" },
      { type: "quote", text: [{ text: "引用" }], children: [] },
      { type: "divider" },
    ]);
  });

  it("連続するリストをまとめ、入れ子の子ブロックを取得する", async () => {
    const parent = block(
      "bulleted_list_item",
      { rich_text: [rt("親")] },
      { id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", has_children: true },
    );
    state.blocks = {
      "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb": [
        block("bulleted_list_item", { rich_text: [rt("子")] }),
      ],
    };
    const blocks = await blocksOf([
      parent,
      block("bulleted_list_item", { rich_text: [rt("次")] }),
      block("numbered_list_item", { rich_text: [rt("一")] }),
      block("to_do", { rich_text: [rt("確認")], checked: true }),
    ]);
    expect(blocks).toEqual([
      {
        type: "list",
        ordered: false,
        items: [
          {
            text: [{ text: "親" }],
            children: [
              { type: "list", ordered: false, items: [{ text: [{ text: "子" }], children: [] }] },
            ],
          },
          { text: [{ text: "次" }], children: [] },
        ],
      },
      { type: "list", ordered: true, items: [{ text: [{ text: "一" }], children: [] }] },
      { type: "todo", checked: true, text: [{ text: "確認" }], children: [] },
    ]);
  });

  it("1 ページに収まらないブロックを、続きまで全て取得する", async () => {
    const blocks = await blocksOf(
      ["1", "2", "3", "4", "5"].map((text) => block("paragraph", { rich_text: [rt(text)] })),
    );
    expect(blocks).toHaveLength(5);
    expect(requests.filter((request) => request.path.includes("/children"))).toHaveLength(3);
  });

  it("画像は https のものだけ残し、キャプションを付ける", async () => {
    const blocks = await blocksOf([
      block("image", {
        type: "file",
        file: { url: "https://files.example/a.png" },
        caption: [rt("図1")],
      }),
      block("image", {
        type: "external",
        external: { url: "https://img.example/b.png" },
        caption: [],
      }),
      block("image", {
        type: "external",
        external: { url: "http://img.example/c.png" },
        caption: [],
      }),
      block("image", { type: "external", external: { url: "javascript:alert(1)" }, caption: [] }),
    ]);
    expect(blocks).toEqual([
      { type: "image", src: "https://files.example/a.png", caption: "図1" },
      { type: "image", src: "https://img.example/b.png", caption: "" },
    ]);
  });

  it("リンクは http(s) の外部 URL だけ残し、危険なスキームと Notion 内のページは文字だけにする", async () => {
    const link = (url: string) => rt("リンク", { text: { link: { url } } });
    const blocks = await blocksOf([
      block("paragraph", {
        rich_text: [
          link("https://example.com/a"),
          link("javascript:alert(1)"),
          link("/0123456789abcdef0123456789abcdef"),
          link("https://www.notion.so/page-0123456789abcdef0123456789abcdef"),
          rt("メンション", { type: "mention", text: undefined }),
        ],
      }),
      block("bookmark", { url: "https://example.com/b", caption: [rt("参考")] }),
      block("bookmark", { url: "javascript:alert(1)", caption: [] }),
    ]);
    expect(blocks).toEqual([
      {
        type: "paragraph",
        text: [
          { text: "リンク", href: "https://example.com/a" },
          { text: "リンク" },
          { text: "リンク" },
          { text: "リンク" },
          { text: "メンション" },
        ],
      },
      { type: "bookmark", href: "https://example.com/b", caption: "参考" },
    ]);
  });

  it("対象外のブロックは子ブロックごと読み飛ばし、ログには種別だけ残す", async () => {
    const table = block(
      "table",
      { rich_text: [rt("機密の本文")] },
      { id: "cccccccc-cccc-cccc-cccc-cccccccccccc", has_children: true },
    );
    const blocks = await blocksOf([table, block("paragraph", { rich_text: [rt("残る")] })]);
    expect(blocks).toEqual([{ type: "paragraph", text: [{ text: "残る" }] }]);
    expect(requests.some((request) => request.path.includes("cccccccc"))).toBe(false);
    expect(console.warn).toHaveBeenCalledWith(expect.any(String), "table");
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain("機密の本文");
  });

  it("再帰の深さとリクエスト数に上限を設ける", async () => {
    const nested = (id: string) =>
      block("toggle", { rich_text: [rt("開く")] }, { id, has_children: true });
    state.blocks = {
      [pageId]: [nested("00000000-0000-0000-0000-000000000001")],
      "00000000-0000-0000-0000-000000000001": [nested("00000000-0000-0000-0000-000000000002")],
      "00000000-0000-0000-0000-000000000002": [nested("00000000-0000-0000-0000-000000000003")],
      "00000000-0000-0000-0000-000000000003": [nested("00000000-0000-0000-0000-000000000004")],
      "00000000-0000-0000-0000-000000000004": [block("paragraph", { rich_text: [rt("深すぎる")] })],
    };
    const outcome = await getArticle(config, pageId);
    expect(JSON.stringify(outcome)).not.toContain("深すぎる");
    expect(requests.some((request) => request.path.includes("000000000004"))).toBe(false);
  });
});

describe("記事の取得", () => {
  it("タイトルと最終更新日を返し、トークンは Notion へのヘッダーだけに使う", async () => {
    const outcome = await getArticle(config, pageId);
    expect(outcome).toEqual({
      status: "ok",
      article: { title: "記事", updatedAt: "2026-12-01", blocks: [] },
    });
    expect(JSON.stringify(outcome)).not.toContain(token);
    expect(requests[0]?.headers.get("authorization")).toBe(`Bearer ${token}`);
    expect(requests[0]?.headers.get("notion-version")).toBe("2022-06-28");
  });

  it("「タイトル」がなければ title 型のプロパティを使う", async () => {
    state.page = {
      ...page(),
      properties: {
        Name: { type: "title", title: [rt("別名")] },
      },
    };
    const outcome = await getArticle(config, pageId);
    expect(outcome.status === "ok" && outcome.article.title).toBe("別名");
  });

  it("設定が足りない、またはページ ID が不正なときは Notion を呼ばずに not_found を返す", async () => {
    expect(await getArticle({ databaseId }, pageId)).toEqual({ status: "not_found" });
    expect(await getArticle({ token }, pageId)).toEqual({ status: "not_found" });
    expect(await getArticle(config, "../x")).toEqual({ status: "not_found" });
    expect(requests).toHaveLength(0);
  });

  it("データベース外・アーカイブ済みのページは not_found にして、本文を取得しない", async () => {
    for (const candidate of [
      page({ parent: "99999999-9999-9999-9999-999999999999" }),
      page({ archived: true }),
    ]) {
      clearArticleCache();
      state.page = candidate;
      expect(await getArticle(config, pageId)).toEqual({ status: "not_found" });
    }
    expect(requests.some((request) => request.path.includes("/children"))).toBe(false);
  });

  it("Notion が 401 / 403 / 404 を返すページは not_found にする", async () => {
    for (const status of [401, 403, 404]) {
      clearArticleCache();
      state.pageStatus = status;
      expect(await getArticle(config, pageId)).toEqual({ status: "not_found" });
    }
  });
});

describe("キャッシュ", () => {
  it("5 分以内は Notion を呼ばず、過ぎたら取り直す", async () => {
    await getArticle(config, pageId);
    const count = requests.length;
    await getArticle(config, pageId);
    expect(requests).toHaveLength(count);
    vi.advanceTimersByTime(ARTICLE_REFRESH_INTERVAL_MS);
    await getArticle(config, pageId);
    expect(requests.length).toBeGreaterThan(count);
  });

  it("ページをアーカイブすると、次の取得で not_found になる", async () => {
    expect((await getArticle(config, pageId)).status).toBe("ok");
    state.page = page({ archived: true });
    vi.advanceTimersByTime(ARTICLE_REFRESH_INTERVAL_MS);
    expect(await getArticle(config, pageId)).toEqual({ status: "not_found" });
  });

  it("更新後に取得できない場合は古い本文を配信せず、短時間だけ再試行を抑える", async () => {
    expect((await getArticle(config, pageId)).status).toBe("ok");
    state.pageStatus = 503;
    vi.advanceTimersByTime(ARTICLE_REFRESH_INTERVAL_MS);
    expect(await getArticle(config, pageId)).toEqual({ status: "unavailable" });
    const count = requests.length;
    expect(await getArticle(config, pageId)).toEqual({ status: "unavailable" });
    expect(requests).toHaveLength(count);
    vi.advanceTimersByTime(NOTION_FAILURE_RETRY_MS);
    expect(await getArticle(config, pageId)).toEqual({ status: "unavailable" });
    expect(requests.length).toBeGreaterThan(count);
    state.pageStatus = undefined;
    vi.advanceTimersByTime(NOTION_FAILURE_RETRY_MS);
    expect((await getArticle(config, pageId)).status).toBe("ok");
  });

  it("初回取得に失敗しても unavailable だけを短時間保持し、その後に再取得する", async () => {
    state.pageStatus = 429;
    expect(await getArticle(config, pageId)).toEqual({ status: "unavailable" });
    state.pageStatus = undefined;
    expect(await getArticle(config, pageId)).toEqual({ status: "unavailable" });
    vi.advanceTimersByTime(NOTION_FAILURE_RETRY_MS);
    expect((await getArticle(config, pageId)).status).toBe("ok");
  });

  it("異なる認証情報・データベースのキャッシュを流用しない", async () => {
    expect((await getArticle(config, pageId)).status).toBe("ok");
    state.pageStatus = 403;
    expect(await getArticle({ ...config, token: "other-test-token" }, pageId)).toEqual({ status: "not_found" });
    state.pageStatus = undefined;
    expect(await getArticle({ ...config, databaseId: "99999999-9999-9999-9999-999999999999" }, pageId)).toEqual({ status: "not_found" });
  });

  it("期限内の並行取得を共有する", async () => {
    const outcomes = await Promise.all([getArticle(config, pageId), getArticle(config, pageId)]);
    expect(outcomes.every(({ status }) => status === "ok")).toBe(true);
    expect(requests).toHaveLength(2);
  });

  it("読み込み中に解除された本文でキャッシュを再作成しない", async () => {
    let began: (() => void) | undefined;
    const started = new Promise<void>((resolve) => { began = resolve; });
    let finish: ((value: Response) => void) | undefined;
    const first = new Promise<Response>((resolve) => { finish = resolve; });
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      if (url.includes("/v1/pages/")) {
        began?.();
        return first;
      }
      return Promise.resolve(Response.json({ results: [] }));
    }));
    const reading = getArticle(config, pageId);
    await started;
    clearArticleCache(pageId);
    finish?.(Response.json(page()));
    expect(await reading).toEqual({ status: "unavailable" });
  });

  it("失敗のログにトークンを含めない", async () => {
    state.pageStatus = 500;
    await getArticle(config, pageId);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(token);
  });

  it("clearArticleCache で、そのページだけ取り直す", async () => {
    await getArticle(config, pageId);
    const count = requests.length;
    clearArticleCache(pageId);
    await getArticle(config, pageId);
    expect(requests.length).toBeGreaterThan(count);
  });

  it("保持件数に上限を設け、古いものから捨てる", async () => {
    const ids = Array.from({ length: 51 }, (_, index) => index.toString(16).padStart(32, "0"));
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(page()))),
    );
    for (const id of ids) {
      await getArticle(config, id);
    }
    const fetchMock = vi.mocked(fetch);
    const count = fetchMock.mock.calls.length;
    await getArticle(config, ids[0] ?? "");
    expect(fetchMock.mock.calls.length).toBeGreaterThan(count);
    const afterOldest = fetchMock.mock.calls.length;
    await getArticle(config, ids[50] ?? "");
    expect(fetchMock.mock.calls.length).toBe(afterOldest);
  });
});

describe("checkArticlePage", () => {
  it("同じデータベースのページなら、「公開」の有無にかかわらずタイトルを返す", async () => {
    expect(await checkArticlePage(config, pageId.toUpperCase())).toEqual({
      status: "ok",
      title: "記事",
    });
  });

  it("理由を区別して返す", async () => {
    expect(await checkArticlePage({ token }, pageId)).toEqual({ status: "not_configured" });
    expect(await checkArticlePage(config, "xyz")).toEqual({ status: "invalid_id" });
    state.page = page({ parent: "99999999-9999-9999-9999-999999999999" });
    expect(await checkArticlePage(config, pageId)).toEqual({ status: "not_in_database" });
    state.page = undefined;
    state.pageStatus = 404;
    expect(await checkArticlePage(config, pageId)).toEqual({ status: "not_found" });
    state.pageStatus = 500;
    expect(await checkArticlePage(config, pageId)).toEqual({ status: "unavailable" });
  });

  it("キャッシュを使わず、毎回 Notion に確認する", async () => {
    await checkArticlePage(config, pageId);
    await checkArticlePage(config, pageId);
    expect(requests).toHaveLength(2);
  });
});
