import type {
  YearAchievement,
  YearChecklistItem,
  YearPlan,
  YearRecord,
} from "@/content/year-records";
import { Temporal } from "@/lib/time";
import { record } from "./shared";

export const yearLimits = {
  items: 50,
  checklistItems: 20,
  title: 120,
  description: 1000,
  summary: 4000,
  short: 80,
  href: 500,
} as const;
export type AnnualEntry = {
  draft: YearRecord;
  published: boolean;
  hasChanges: boolean;
  revision: number;
};
export type AnnualResult = { entries: Array<AnnualEntry> };

export function validYear(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1000 && value <= 9999;
}

export function emptyYear(year: number): YearRecord {
  return { year, theme: "", introduction: "", summary: "", plans: [], achievements: [] };
}

function safeLink(value: string) {
  // Local paths must stay on the portfolio origin; external links must be HTTPS.
  if (/^\/(?!\/)[^\\\s]*$/.test(value)) {
    return true;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validDate(value: string, year: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  try {
    return Temporal.PlainDate.from(value).year === year;
  } catch {
    return false;
  }
}

type Validation = { ok: true; draft: YearRecord } | { ok: false; problem: string };

/** 下書きは未入力を許可し、公開時には必須欄・日付・リンクを検証する。 */
export function validateYear(value: unknown, publish: boolean): Validation {
  const input = record(value);
  const year = input?.year;
  if (!validYear(year)) {
    return { ok: false, problem: "年は4桁の数字で指定してください。" };
  }
  function string(value: unknown, max: number, required = true): string | null {
    if (typeof value !== "string" || value.length > max || (publish && required && !value.trim())) {
      return null;
    }
    return value;
  }
  const theme = string(input?.theme, yearLimits.title);
  const introduction = string(input?.introduction, yearLimits.description);
  const summary = string(input?.summary, yearLimits.summary, false);
  if (theme === null || introduction === null || summary === null) {
    return { ok: false, problem: "テーマ・紹介文・まとめの入力を確認してください。" };
  }
  if (
    !Array.isArray(input?.plans) ||
    !Array.isArray(input?.achievements) ||
    input.plans.length > yearLimits.items ||
    input.achievements.length > yearLimits.items
  ) {
    return { ok: false, problem: "計画と活動記録はそれぞれ50件までです。" };
  }
  const plans: Array<YearPlan> = [];
  for (const value of input.plans) {
    const item = record(value);
    const period = string(item?.period, yearLimits.short);
    const title = string(item?.title, yearLimits.title);
    const description = string(item?.description, yearLimits.description);
    const href = string(item?.href ?? "", yearLimits.href, false);
    if (
      period === null ||
      title === null ||
      description === null ||
      href === null ||
      (publish && href && !safeLink(href))
    ) {
      return { ok: false, problem: `計画 ${plans.length + 1} の入力・リンクを確認してください。` };
    }
    const plan: YearPlan = { period, title, description };
    if (href) {
      plan.href = href;
    }
    if (item?.checklist !== undefined) {
      if (!Array.isArray(item.checklist) || item.checklist.length > yearLimits.checklistItems) {
        return { ok: false, problem: `目標 ${plans.length + 1} のチェック項目は20件までです。` };
      }
      const checklist: Array<YearChecklistItem> = [];
      for (const value of item.checklist) {
        const task = record(value);
        const title = string(task?.title, yearLimits.title);
        if (title === null || typeof task?.completed !== "boolean") {
          return {
            ok: false,
            problem: `目標 ${plans.length + 1} のチェック項目 ${checklist.length + 1} を確認してください。`,
          };
        }
        checklist.push({ title, completed: task.completed });
      }
      // Preserve legacy records without this field, and remove unrecognized fields.
      plan.checklist = checklist;
    }
    plans.push(plan);
  }
  const achievements: Array<YearAchievement> = [];
  for (const value of input.achievements) {
    const item = record(value);
    const link = record(item?.link);
    const date = string(item?.date, 10);
    const category = string(item?.category, yearLimits.short);
    const title = string(item?.title, yearLimits.title);
    const description = string(item?.description, yearLimits.description);
    const label = string(link?.label, yearLimits.short);
    const href = string(link?.href, yearLimits.href);
    if (
      date === null ||
      category === null ||
      title === null ||
      description === null ||
      label === null ||
      href === null ||
      (publish && (!validDate(date, year) || !safeLink(href)))
    ) {
      return {
        ok: false,
        problem: `活動記録 ${achievements.length + 1} の入力・日付・リンクを確認してください。`,
      };
    }
    achievements.push({ date, category, title, description, link: { label, href } });
  }
  if (
    publish &&
    (new Set(plans.map(({ title }) => title)).size !== plans.length ||
      new Set(achievements.map(({ title }) => title)).size !== achievements.length)
  ) {
    return { ok: false, problem: "同じ種類の記録内でタイトルを重複させないでください。" };
  }
  const draft = { year, theme, introduction, summary, plans, achievements };
  if (new TextEncoder().encode(JSON.stringify(draft)).length > 60 * 1024) {
    return { ok: false, problem: "原稿のサイズが大きすぎます。" };
  }
  return { ok: true, draft };
}
