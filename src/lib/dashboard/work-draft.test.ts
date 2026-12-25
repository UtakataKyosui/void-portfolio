import { describe, expect, it } from "vitest";
import { validateWorkDraft } from "./work-draft";

const base = {
  slug: "new-work",
  title: " 新しい作品 ",
  category: "app",
  description: "説明",
  role: "担当",
  startedOn: "2026-12-25",
  tags: [" React ", "TypeScript"],
  href: "https://example.com/repo",
  tool: null,
  caseStudy: null,
  featuredOrder: null,
};
const caseStudy = {
  visual: "plan",
  completed: "完成",
  challenge: "課題",
  implementation: "実装",
  outcome: "結果",
  resource: { label: "読む", href: "https://example.com/doc" },
};

describe("validateWorkDraft", () => {
  it("前後の空白を取り除いて受け付ける", () => {
    const result = validateWorkDraft(base, []);
    expect(result.ok && result.draft.title).toBe("新しい作品");
    expect(result.ok && result.draft.tags).toEqual(["React", "TypeScript"]);
  });

  it("試せる道具は選べる slug のときだけ受け付ける", () => {
    const tool = { slug: "money-check", label: "試す" };
    expect(validateWorkDraft({ ...base, tool }, ["money-check"]).ok).toBe(true);
    expect(validateWorkDraft({ ...base, tool }, [])).toEqual({ ok: false, field: "tool" });
    expect(validateWorkDraft({ ...base, tool: { ...tool, label: " " } }, ["money-check"])).toEqual({
      ok: false,
      field: "tool",
    });
  });

  it("詳細ページの欄はすべて揃っているときだけ受け付ける", () => {
    expect(validateWorkDraft({ ...base, caseStudy }, []).ok).toBe(true);
    for (const broken of [
      { ...caseStudy, visual: "other" },
      { ...caseStudy, outcome: "" },
      { ...caseStudy, resource: { label: "読む", href: "javascript:alert(1)" } },
    ]) {
      expect(validateWorkDraft({ ...base, caseStudy: broken }, [])).toEqual({
        ok: false,
        field: "caseStudy",
      });
    }
  });

  it.each([
    ["slug", { slug: "-start" }],
    ["slug", { slug: "a".repeat(101) }],
    ["title", { title: "" }],
    ["category", { category: "game" }],
    ["description", { description: "あ".repeat(401) }],
    ["startedOn", { startedOn: "2026/12/25" }],
    ["tags", { tags: Array.from({ length: 13 }, (_, i) => `t${i}`) }],
    ["tags", { tags: "React" }],
    ["href", { href: "not a url" }],
    ["featuredOrder", { featuredOrder: 1.5 }],
  ])("%s が誤っていれば、その欄を返す", (field, patch) => {
    expect(validateWorkDraft({ ...base, ...patch }, [])).toEqual({ ok: false, field });
  });
});
