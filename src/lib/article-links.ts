// 作品の slug と、記事に使う Notion ページ ID の紐づけを D1 に保存する。
// ページ ID は normalizePageId で正規化したものを渡す。公開ページからは読み取りだけを行う。
import type { DashboardDb } from "./dashboard/store";

export type ArticleLink = { slug: string; pageId: string; updatedAt: number };

type Row = { slug: string; page_id: string; updated_at: number };

const toLink = (row: Row): ArticleLink => ({
  slug: row.slug,
  pageId: row.page_id,
  updatedAt: row.updated_at,
});

export class ArticleLinkStore {
  constructor(private db: DashboardDb) {}

  async get(slug: string): Promise<ArticleLink | null> {
    const row = await this.db
      .prepare(`SELECT slug, page_id, updated_at FROM article_links WHERE slug = ?`)
      .bind(slug)
      .first<Row>();
    return row && toLink(row);
  }

  async all(): Promise<Array<ArticleLink>> {
    const { results } = await this.db
      .prepare(`SELECT slug, page_id, updated_at FROM article_links ORDER BY slug`)
      .bind()
      .all<Row>();
    return results.map(toLink);
  }

  /** 紐づけを保存する。同じ slug があれば置き換える */
  async set(slug: string, pageId: string, now: number) {
    await this.db
      .prepare(
        `INSERT INTO article_links (slug, page_id, updated_at) VALUES (?, ?, ?)
         ON CONFLICT (slug) DO UPDATE SET page_id = excluded.page_id, updated_at = excluded.updated_at`,
      )
      .bind(slug, pageId, now)
      .run();
  }

  /** 紐づけを解除する。なくても成功とする */
  async remove(slug: string) {
    await this.db.prepare(`DELETE FROM article_links WHERE slug = ?`).bind(slug).run();
  }
}
