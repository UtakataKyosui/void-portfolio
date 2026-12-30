import { describe, expect, it, vi } from "vitest";
import type { Project } from "@/content/portfolio";
import { hasReadableArticle, resolveArticleView } from "./article-page";
import type { ArticleSources } from "./article-page";
import type { ArticleOutcome } from "./notion-article";

const article = { title: "記事", updatedAt: "2026-12-01", blocks: [] };
const slug = "utakata-ui";
const project: Project = {
  slug,
  title: "Utakata-UI",
  category: "library",
  description: "説明",
  role: "担当",
  startedOn: "2026-10-31",
  tags: [],
  href: "https://example.com",
};
const work = async (requested: string) => (requested === slug ? project : null);

const sources = (
  linked: string | null | Error,
  outcome: ArticleOutcome = { status: "ok", article },
): ArticleSources => ({
  work,
  linkedPageId: vi.fn(async () => {
    if (linked instanceof Error) {
      throw linked;
    }
    return linked;
  }),
  article: vi.fn(async () => outcome),
});

describe("resolveArticleView", () => {
  it("存在しない作品は Notion を呼ばずに no_work を返す", async () => {
    const s = sources("page");
    expect(await resolveArticleView("missing", s)).toEqual({ state: "no_work" });
    expect(s.linkedPageId).not.toHaveBeenCalled();
    expect(s.article).not.toHaveBeenCalled();
  });

  it("紐づけがなければ Notion を呼ばずに no_article を返す", async () => {
    const s = sources(null);
    expect((await resolveArticleView(slug, s)).state).toBe("no_article");
    expect(s.article).not.toHaveBeenCalled();
  });

  it("記事を取得できれば ok で本文を返す", async () => {
    const view = await resolveArticleView(slug, sources("page"));
    expect(view.state).toBe("ok");
    expect(view.state === "ok" && view.article).toEqual(article);
  });

  it("取得中に紐づけが変更されたら本文を返さない", async () => {
    const s = sources("page");
    s.linkedPageId = vi.fn().mockResolvedValueOnce("page").mockResolvedValueOnce(null);
    expect((await resolveArticleView(slug, s)).state).toBe("no_article");
  });

  it("取得後の紐づけ再確認に失敗したら本文を返さない", async () => {
    const s = sources("page");
    s.linkedPageId = vi.fn().mockResolvedValueOnce("page").mockRejectedValueOnce(new Error("D1"));
    expect((await resolveArticleView(slug, s)).state).toBe("unavailable");
  });

  it("Notion 側で見つからない・公開でない場合は no_article にする", async () => {
    expect((await resolveArticleView(slug, sources("page", { status: "not_found" }))).state).toBe(
      "no_article",
    );
  });

  it("取得に失敗して表示できる内容がなければ unavailable にする", async () => {
    expect((await resolveArticleView(slug, sources("page", { status: "unavailable" }))).state).toBe(
      "unavailable",
    );
  });

  it("紐づけの読み取りに失敗したら unavailable にする", async () => {
    expect((await resolveArticleView(slug, sources(new Error("d1")))).state).toBe("unavailable");
  });
});

describe("hasReadableArticle", () => {
  it("記事を表示できるときだけ true", async () => {
    expect(await hasReadableArticle(slug, sources("page"))).toBe(true);
    expect(await hasReadableArticle(slug, sources(null))).toBe(false);
    expect(await hasReadableArticle(slug, sources("page", { status: "not_found" }))).toBe(false);
    expect(await hasReadableArticle(slug, sources("page", { status: "unavailable" }))).toBe(false);
  });

  it("例外が出ても false を返し、詳細ページを止めない", async () => {
    const s: ArticleSources = {
      work,
      linkedPageId: async () => "page",
      article: async () => {
        throw new Error("boom");
      },
    };
    expect(await hasReadableArticle(slug, s)).toBe(false);
  });
});
