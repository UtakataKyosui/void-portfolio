// 趣味の開発の作品を D1 の works テーブルから読む。公開ページからは読み取りだけを行う。
// 行の値が Project の形に合わないときは、その作品だけを除いてログに残す（1 件の誤りでページ全体を止めない）。
import { projectCategories } from "@/content/portfolio";
import type { Project } from "@/content/portfolio";
import type { DashboardDb } from "./dashboard/store";

/** Home に載せる代表作の上限 */
export const featuredLimit = 3;

type Row = {
  slug: string;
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
