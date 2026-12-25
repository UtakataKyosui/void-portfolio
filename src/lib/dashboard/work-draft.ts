// ダッシュボードの「作品の編集」で扱う作品の形と、その検証。画面と API の両方で同じ関数を使う。
import { projectCategories } from "@/content/portfolio";
import type { Project } from "@/content/portfolio";
import { record } from "./shared";

type CaseStudy = NonNullable<Project["caseStudy"]>;

/** 編集画面と API がやり取りする作品。D1 の works の1行に対応する */
export type WorkDraft = {
  slug: string;
  title: string;
  category: Project["category"];
  description: string;
  role: string;
  startedOn: string;
  tags: Array<string>;
  href: string;
  tool: { slug: string; label: string } | null;
  caseStudy: CaseStudy | null;
  /** Home の代表作に載せる順（1〜3）。載せないときは null */
  featuredOrder: number | null;
};

/** 一覧で返す作品。problem は、D1 の値が公開ページで表示できない形のとき true */
export type WorkEntry = WorkDraft & { problem: boolean };

export type WorksResult = {
  works: Array<WorkEntry>;
  /** 「試せる道具」に選べる、公開済みの道具 */
  tools: Array<{ slug: string; title: string }>;
};

export const workLimits = {
  slug: 100,
  title: 100,
  description: 400,
  role: 200,
  tags: 12,
  tag: 40,
  href: 500,
  toolLabel: 60,
  caseText: 2000,
  resourceLabel: 60,
  featured: 3,
} as const;

export const caseVisuals = {
  studio: "原稿と紙面（Zenn Book Studio）",
  dialog: "ダイアログ（Utakata-UI）",
  gearmesh: "型の生成（GearMesh）",
  plan: "Issue の計画（gh-sync-issues）",
} as const satisfies Record<CaseStudy["visual"], string>;

/** 検証で誤りがあった欄。画面で該当の欄を示すのに使う */
export const workFieldLabels = {
  slug: "slug（英小文字・数字・ハイフン）",
  title: "作品名",
  category: "区分",
  description: "紹介文",
  role: "担当",
  startedOn: "作成日（YYYY-MM-DD）",
  tags: "タグ",
  href: "リンク（https）",
  tool: "試せる道具",
  caseStudy: "詳細ページの欄",
  featuredOrder: "代表作の順",
} as const;

export type WorkField = keyof typeof workFieldLabels;
export type WorkValidation = { ok: true; draft: WorkDraft } | { ok: false; field: WorkField };

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function httpsUrl(value: unknown): string | null {
  const href = text(value, workLimits.href);
  if (!href) {
    return null;
  }
  try {
    return new URL(href).protocol === "https:" ? href : null;
  } catch {
    return null;
  }
}

function date(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  // 2026-02-30 のような存在しない日付は Date が繰り上げるので、往復して一致するかで確かめる
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : null;
}

function tags(value: unknown): Array<string> | null {
  if (!Array.isArray(value) || value.length > workLimits.tags) {
    return null;
  }
  const list = value.map((tag) => text(tag, workLimits.tag));
  const valid = list.filter((tag): tag is string => tag !== null);
  if (valid.length !== list.length) {
    return null;
  }
  // 同じタグを重ねて書いたときは誤りにする
  return new Set(valid).size === valid.length ? valid : null;
}

const isVisual = (value: string): value is CaseStudy["visual"] => Object.hasOwn(caseVisuals, value);

const isCategory = (value: string): value is Project["category"] =>
  Object.hasOwn(projectCategories, value);

function caseStudy(value: unknown): CaseStudy | null | undefined {
  if (value === null || value === undefined) {
    return null;
  }
  const input = record(value);
  const resource = record(input?.resource);
  const visual = input?.visual;
  const completed = text(input?.completed, workLimits.caseText);
  const challenge = text(input?.challenge, workLimits.caseText);
  const implementation = text(input?.implementation, workLimits.caseText);
  const outcome = text(input?.outcome, workLimits.caseText);
  const label = text(resource?.label, workLimits.resourceLabel);
  const href = httpsUrl(resource?.href);
  if (
    typeof visual !== "string" ||
    !isVisual(visual) ||
    !completed ||
    !challenge ||
    !implementation ||
    !outcome ||
    !label ||
    !href
  ) {
    return undefined;
  }
  return { visual, completed, challenge, implementation, outcome, resource: { label, href } };
}

/**
 * 入力を検証して WorkDraft にする。前後の空白は取り除く。
 * toolSlugs には「試せる道具」に選べる slug を渡す。
 */
export function validateWorkDraft(
  value: unknown,
  toolSlugs: ReadonlyArray<string>,
): WorkValidation {
  const input = record(value);
  const slug = typeof input?.slug === "string" ? input.slug.trim() : "";
  if (!slugPattern.test(slug) || slug.length > workLimits.slug) {
    return { ok: false, field: "slug" };
  }
  const title = text(input?.title, workLimits.title);
  if (!title) {
    return { ok: false, field: "title" };
  }
  const category = input?.category;
  if (typeof category !== "string" || !isCategory(category)) {
    return { ok: false, field: "category" };
  }
  const description = text(input?.description, workLimits.description);
  if (!description) {
    return { ok: false, field: "description" };
  }
  const role = text(input?.role, workLimits.role);
  if (!role) {
    return { ok: false, field: "role" };
  }
  const startedOn = date(input?.startedOn);
  if (!startedOn) {
    return { ok: false, field: "startedOn" };
  }
  const tagList = tags(input?.tags);
  if (!tagList) {
    return { ok: false, field: "tags" };
  }
  const href = httpsUrl(input?.href);
  if (!href) {
    return { ok: false, field: "href" };
  }
  let tool: WorkDraft["tool"] = null;
  if (input?.tool !== null && input?.tool !== undefined) {
    const toolInput = record(input.tool);
    const toolSlug = toolInput?.slug;
    const label = text(toolInput?.label, workLimits.toolLabel);
    if (typeof toolSlug !== "string" || !toolSlugs.includes(toolSlug) || !label) {
      return { ok: false, field: "tool" };
    }
    tool = { slug: toolSlug, label };
  }
  const study = caseStudy(input?.caseStudy);
  if (study === undefined) {
    return { ok: false, field: "caseStudy" };
  }
  const featured = input?.featuredOrder ?? null;
  if (
    featured !== null &&
    (typeof featured !== "number" ||
      !Number.isInteger(featured) ||
      featured < 1 ||
      featured > workLimits.featured)
  ) {
    return { ok: false, field: "featuredOrder" };
  }
  return {
    ok: true,
    draft: {
      slug,
      title,
      category,
      description,
      role,
      startedOn,
      tags: tagList,
      href,
      tool,
      caseStudy: study,
      featuredOrder: featured,
    },
  };
}
