// ダッシュボードの「作品の編集」。D1 の works を一覧・追加・修正・削除する API の処理。
import { utilsTools } from "@/content/utils-tools";
import type { ArticleLinkStore } from "../article-links";
import { clearArticleCache } from "../notion-article";
import type { WorkStore } from "../works";
import { DashboardError } from "./github";
import type { JsonRecord } from "./shared";
import { validateWorkDraft } from "./work-draft";
import type { WorksResult } from "./work-draft";

const toolSlugs = utilsTools.map((tool) => tool.slug);

export async function worksOverview(works: WorkStore): Promise<WorksResult> {
  return {
    works: await works.entries(),
    tools: utilsTools.map(({ slug, title }) => ({ slug, title })),
  };
}

/**
 * 作品を保存する。mode が create なら追加（同じ slug があれば 409）、
 * update なら既存の作品を書き換える（slug は変えられない。なければ 404）。
 */
export async function saveWork(input: JsonRecord, works: WorkStore) {
  if (input.mode !== "create" && input.mode !== "update") {
    throw new DashboardError("work_input", 400);
  }
  const result = validateWorkDraft(input.work, toolSlugs);
  if (!result.ok) {
    throw new DashboardError(`work_input_${result.field}`, 400);
  }
  const { draft } = result;
  const exists = await works.exists(draft.slug);
  if (input.mode === "create" && exists) {
    throw new DashboardError("work_exists", 409);
  }
  if (input.mode === "update" && !exists) {
    throw new DashboardError("work_missing", 404);
  }
  if (
    draft.featuredOrder !== null &&
    (await works.featuredHolder(draft.featuredOrder, draft.slug))
  ) {
    throw new DashboardError("work_featured_taken", 409);
  }
  try {
    await (input.mode === "create" ? works.create(draft) : works.update(draft));
  } catch (error) {
    throw uniqueConflict(error) ?? error;
  }
  return { ok: true, work: draft };
}

/**
 * 上の確認と保存のあいだに別の保存が入ると、D1 の一意制約で保存が失敗する。
 * その場合も、確認で見つけたときと同じエラーにする。ほかの失敗は null
 */
export function uniqueConflict(error: unknown): DashboardError | null {
  const message = error instanceof Error ? error.message : "";
  if (!message.includes("UNIQUE constraint failed")) {
    return null;
  }
  if (message.includes("works.featured_order")) {
    return new DashboardError("work_featured_taken", 409);
  }
  if (message.includes("works.slug")) {
    return new DashboardError("work_exists", 409);
  }
  return null;
}

/** 作品を削除する。記事の紐づけも一緒に外す。なくても成功とする */
export async function deleteWork(input: JsonRecord, works: WorkStore, links: ArticleLinkStore) {
  if (typeof input.slug !== "string" || input.slug.length > 100) {
    throw new DashboardError("work_input", 400);
  }
  const previous = await links.get(input.slug);
  await works.remove(input.slug);
  await links.remove(input.slug);
  if (previous) {
    clearArticleCache(previous.pageId);
  }
  return { ok: true, slug: input.slug };
}
