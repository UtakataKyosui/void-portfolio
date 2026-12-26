// 趣味の開発の作品を D1 の works テーブルから読み書きする。
// 公開ページからは読み取りだけを行い、書き込みはダッシュボードの「作品の編集」からだけ行う。
// 行の値が Project の形に合わないときは、その作品だけを除いてログに残す（1 件の誤りでページ全体を止めない）。
import { projectCategories } from "@/content/portfolio";
import type { Project } from "@/content/portfolio";
import type { WorkDraft, WorkEntry } from "./dashboard/work-draft";
import type { DashboardDb } from "./dashboard/store";

/** Home に載せる代表作の上限 */
export const featuredLimit = 3;

type Row = {
  slug: string;
  featured_order?: number | null;
  title: string;
  category: string;
  description: string;
  role: string;
  started_on: string;
  tags: string;
  href: string;
  tool_slug: string | null;
  tool_label: string | null;
  case_visual: string | null;
  case_completed: string | null;
  case_challenge: string | null;
  case_implementation: string | null;
  case_outcome: string | null;
  case_resource_label: string | null;
  case_resource_href: string | null;
};

type CaseStudy = NonNullable<Project["caseStudy"]>;
const visuals: ReadonlySet<string> = new Set(["studio", "dialog", "gearmesh", "plan"]);

const columns = `slug, title, category, description, role, started_on, tags, href, tool_slug, tool_label,
  case_visual, case_completed, case_challenge, case_implementation, case_outcome,
  case_resource_label, case_resource_href`;

const isCategory = (value: string): value is Project["category"] =>
  Object.hasOwn(projectCategories, value);

const isVisual = (value: string): value is CaseStudy["visual"] => visuals.has(value);

function parseTags(value: string): Array<string> | null {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((tag) => typeof tag === "string") ? parsed : null;
  } catch {
    return null;
  }
}

function toCaseStudy(row: Row): CaseStudy | undefined | null {
  const values = [
    row.case_visual,
    row.case_completed,
    row.case_challenge,
    row.case_implementation,
    row.case_outcome,
    row.case_resource_label,
    row.case_resource_href,
  ];
  if (values.every((value) => value === null)) {
    return undefined;
  }
  const [visual, completed, challenge, implementation, outcome, label, href] = values;
  // 詳細ページの各欄は揃っているときだけ表示する。一部だけ埋まった行は誤りとして扱う
  if (
    visual === null ||
    !isVisual(visual) ||
    completed === null ||
    challenge === null ||
    implementation === null ||
    outcome === null ||
    label === null ||
    href === null
  ) {
    return null;
  }
  return { visual, completed, challenge, implementation, outcome, resource: { label, href } };
}

/** D1 の行を Project にする。形が合わなければ null */
export function toProject(row: Row): Project | null {
  const tags = parseTags(row.tags);
  const caseStudy = toCaseStudy(row);
  if (!isCategory(row.category) || !tags || caseStudy === null) {
    return null;
  }
  if ((row.tool_slug === null) !== (row.tool_label === null)) {
    return null;
  }
  return {
    slug: row.slug,
    title: row.title,
    category: row.category,
    description: row.description,
    role: row.role,
    startedOn: row.started_on,
    tags,
    href: row.href,
    ...(row.tool_slug !== null &&
      row.tool_label !== null && { tool: { slug: row.tool_slug, label: row.tool_label } }),
    ...(caseStudy && { caseStudy }),
  };
}

function toProjects(rows: Array<Row>): Array<Project> {
  return rows.flatMap((row) => {
    const project = toProject(row);
    if (!project) {
      // oxlint-disable-next-line no-console
      console.error("[works] 形の合わない作品を除きました", row.slug);
      return [];
    }
    return [project];
  });
}

function lenientTags(value: string): Array<string> {
  return parseTags(value) ?? [];
}

/** 編集画面向け。公開ページで表示できない行も、直せるように欄を埋めて返す */
function toEntry(row: Row): WorkEntry {
  const project = toProject(row);
  const caseStudy =
    row.case_visual === null &&
    row.case_completed === null &&
    row.case_challenge === null &&
    row.case_implementation === null &&
    row.case_outcome === null &&
    row.case_resource_label === null &&
    row.case_resource_href === null
      ? null
      : {
          visual: row.case_visual !== null && isVisual(row.case_visual) ? row.case_visual : "plan",
          completed: row.case_completed ?? "",
          challenge: row.case_challenge ?? "",
          implementation: row.case_implementation ?? "",
          outcome: row.case_outcome ?? "",
          resource: { label: row.case_resource_label ?? "", href: row.case_resource_href ?? "" },
        };
  return {
    slug: row.slug,
    title: row.title,
    category: isCategory(row.category) ? row.category : "app",
    description: row.description,
    role: row.role,
    startedOn: row.started_on,
    tags: lenientTags(row.tags),
    href: row.href,
    tool:
      row.tool_slug !== null && row.tool_label !== null
        ? { slug: row.tool_slug, label: row.tool_label }
        : null,
    caseStudy,
    featuredOrder: row.featured_order ?? null,
    problem: project === null,
  };
}

function draftValues(draft: WorkDraft) {
  const study = draft.caseStudy;
  return [
    draft.title,
    draft.category,
    draft.description,
    draft.role,
    draft.startedOn,
    JSON.stringify(draft.tags),
    draft.href,
    draft.tool?.slug ?? null,
    draft.tool?.label ?? null,
    study?.visual ?? null,
    study?.completed ?? null,
    study?.challenge ?? null,
    study?.implementation ?? null,
    study?.outcome ?? null,
    study?.resource.label ?? null,
    study?.resource.href ?? null,
    draft.featuredOrder,
  ];
}

export class WorkStore {
  constructor(private db: DashboardDb) {}

  /** すべての作品。公開リポジトリの作成日が新しい順（同じ日は slug 順） */
  async all(): Promise<Array<Project>> {
    const { results } = await this.db
      .prepare(`SELECT ${columns} FROM works ORDER BY started_on DESC, slug`)
      .bind()
      .all<Row>();
    return toProjects(results);
  }

  /** Home の代表作。featured_order の順に最大3件 */
  async featured(): Promise<Array<Project>> {
    const { results } = await this.db
      .prepare(
        `SELECT ${columns} FROM works WHERE featured_order IS NOT NULL
         ORDER BY featured_order LIMIT ?`,
      )
      .bind(featuredLimit)
      .all<Row>();
    return toProjects(results);
  }

  /** 編集画面の一覧。作成日の新しい順で、表示できない行も含める */
  async entries(): Promise<Array<WorkEntry>> {
    const { results } = await this.db
      .prepare(`SELECT ${columns}, featured_order FROM works ORDER BY started_on DESC, slug`)
      .bind()
      .all<Row>();
    return results.map(toEntry);
  }

  async exists(slug: string): Promise<boolean> {
    const row = await this.db.prepare(`SELECT slug FROM works WHERE slug = ?`).bind(slug).first();
    return row !== null;
  }

  /** その代表作の順を使っている、ほかの作品の作品名。なければ null */
  async featuredHolder(order: number, exceptSlug: string): Promise<string | null> {
    const row = await this.db
      .prepare(`SELECT title FROM works WHERE featured_order = ? AND slug != ?`)
      .bind(order, exceptSlug)
      .first<{ title: string }>();
    return row?.title ?? null;
  }

  async create(draft: WorkDraft) {
    await this.db
      .prepare(
        `INSERT INTO works (slug, title, category, description, role, started_on, tags, href,
           tool_slug, tool_label, case_visual, case_completed, case_challenge, case_implementation,
           case_outcome, case_resource_label, case_resource_href, featured_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(draft.slug, ...draftValues(draft))
      .run();
  }

  /** slug は変えない。公開後の URL を保つため */
  async update(draft: WorkDraft) {
    await this.db
      .prepare(
        `UPDATE works SET title = ?, category = ?, description = ?, role = ?, started_on = ?,
           tags = ?, href = ?, tool_slug = ?, tool_label = ?, case_visual = ?, case_completed = ?,
           case_challenge = ?, case_implementation = ?, case_outcome = ?, case_resource_label = ?,
           case_resource_href = ?, featured_order = ?
         WHERE slug = ?`,
      )
      .bind(...draftValues(draft), draft.slug)
      .run();
  }

  /** 作品を削除する。なくても成功とする */
  async remove(slug: string) {
    await this.db.prepare(`DELETE FROM works WHERE slug = ?`).bind(slug).run();
  }

  /** slug に対応する作品。見つからない・形が合わなければ null */
  async find(slug: string): Promise<Project | null> {
    const row = await this.db
      .prepare(`SELECT ${columns} FROM works WHERE slug = ?`)
      .bind(slug)
      .first<Row>();
    return row ? (toProjects([row])[0] ?? null) : null;
  }
}

/** ページの loader から使う。D1 のバインディングがなければ作品を出せないので例外にする */
export function workStore(bindings: { DB?: DashboardDb }): WorkStore {
  if (!bindings.DB) {
    throw new Error("D1 のバインディング（DB）がないため、作品を読めません");
  }
  return new WorkStore(bindings.DB);
}

/**
 * Home の代表作。D1 を読めないときは空の一覧を返してログに残す。
 * Home の Hero・Profile・Contact は作品がなくても表示できるので、D1 の障害で Home 全体を止めない
 */
export async function featuredOrEmpty(bindings: { DB?: DashboardDb }): Promise<Array<Project>> {
  try {
    return await workStore(bindings).featured();
  } catch (error) {
    // oxlint-disable-next-line no-console
    console.error("[works] 代表作を読めませんでした", error);
    return [];
  }
}
