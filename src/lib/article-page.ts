// 作品の記事ページ（/hobby/{slug}/article）と、作品詳細の「記事を読む」導線の判定をまとめる。
// D1 と Notion への依存は引数で受け取り、ページの loader から切り離して検証できるようにする。
import type { Project } from "@/content/portfolio";
import type { Article, ArticleOutcome } from "./notion-article";

export type ArticleSources = {
  /** slug に対応する作品（D1 の works）。なければ null */
  work: (slug: string) => Promise<Project | null>;
  /** 作品 slug に紐づく Notion ページ ID。紐づけがなければ null */
  linkedPageId: (slug: string) => Promise<string | null>;
  article: (pageId: string) => Promise<ArticleOutcome>;
};

/**
 * 記事ページの状態。
 * no_work: 作品が存在しない。 no_article: 紐づけ・設定のいずれかが満たされない。
 * unavailable: 取得に失敗し、表示できる内容もない。
 */
export type ArticleView =
  | { state: "ok"; project: Project; article: Article }
  | { state: "no_work" }
  | { state: "no_article"; project: Project }
  | { state: "unavailable"; project: Project };

export async function resolveArticleView(
  slug: string,
  sources: ArticleSources,
): Promise<ArticleView> {
  const project = await sources.work(slug);
  if (!project) {
    return { state: "no_work" };
  }
  let pageId: string | null;
  try {
    pageId = await sources.linkedPageId(slug);
  } catch {
    // 紐づけを読めないときは、記事を出せないので再試行を案内する
    return { state: "unavailable", project };
  }
  if (!pageId) {
    return { state: "no_article", project };
  }
  const outcome = await sources.article(pageId);
  if (outcome.status === "ok") {
    // A Notion fetch can take time; the link may have been revoked while it was running.
    try {
      if ((await sources.linkedPageId(slug)) !== pageId) {
        return { state: "no_article", project };
      }
    } catch {
      return { state: "unavailable", project };
    }
    return { state: "ok", project, article: outcome.article };
  }
  return outcome.status === "not_found"
    ? { state: "no_article", project }
    : { state: "unavailable", project };
}

/** 作品詳細に「記事を読む」を出すか。どんな失敗でも false にして、詳細ページは表示し続ける */
export async function hasReadableArticle(slug: string, sources: ArticleSources): Promise<boolean> {
  try {
    const view = await resolveArticleView(slug, sources);
    return view.state === "ok";
  } catch {
    return false;
  }
}
