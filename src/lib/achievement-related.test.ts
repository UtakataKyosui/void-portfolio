import { describe, expect, it, vi } from "vitest";
import { isRelatedPage, withRelated } from "./achievement-related";
import type { AchievementSource } from "./notion";

const A = "0123456789abcdef0123456789abcdef";
const B = "fedcba9876543210fedcba9876543210";
const HIDDEN = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

const source = (id: string, relatedIds: Array<string>): AchievementSource => ({
  id,
  title: id,
  date: "",
  summary: "",
  href: "",
  relatedIds,
});

describe("withRelated", () => {
  it("公開された記事だけを、サイト内の本文ページへのリンクとして載せる", async () => {
    const title = vi.fn(async (id: string) => (id === HIDDEN ? null : `記事 ${id.slice(0, 2)}`));
    const [result] = await withRelated([source("x", [A, HIDDEN, B])], { title });
    expect(result?.related).toEqual([
      { title: "記事 01", href: `/achievements/${A}` },
      { title: "記事 fe", href: `/achievements/${B}` },
    ]);
    expect(result).not.toHaveProperty("relatedIds");
  });

  it("ハイフン付き・大文字の ID も正規化し、同じページへの問い合わせは 1 回", async () => {
    const title = vi.fn(async () => "共通");
    const dashed = "01234567-89AB-cdef-0123-456789abcdef";
    await withRelated([source("x", [A]), source("y", [dashed])], { title });
    expect(title).toHaveBeenCalledTimes(1);
  });

  it("不正な ID と取得失敗は、実績を残して関連項目だけ外す", async () => {
    const title = vi.fn(async () => {
      throw new Error("down");
    });
    const [result] = await withRelated([source("x", [A, "../users"])], { title });
    expect(result?.related).toEqual([]);
  });
});

describe("isRelatedPage", () => {
  it("公開中の実績から関連づけられたページだけ true", () => {
    const sources = [source("x", ["01234567-89ab-cdef-0123-456789abcdef"])];
    expect(isRelatedPage(sources, A.toUpperCase())).toBe(true);
    expect(isRelatedPage(sources, B)).toBe(false);
    expect(isRelatedPage(sources, "../users")).toBe(false);
  });
});
