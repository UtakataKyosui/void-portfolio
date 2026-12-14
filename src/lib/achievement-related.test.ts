import { describe, expect, it, vi } from "vitest";
import { withRelated } from "./achievement-related";
import type { AchievementSource } from "./notion";

const source = (id: string, relatedIds: Array<string>): AchievementSource => ({
  id,
  title: id,
  date: "",
  summary: "",
  href: "",
  relatedIds,
});

describe("withRelated", () => {
  it("公開された記事だけを載せ、作品に紐づくものにはリンクを付ける", async () => {
    const title = vi.fn(async (id: string) => (id === "hidden" ? null : `記事 ${id}`));
    const slugFor = vi.fn(async (id: string) => (id === "a" ? "utakata-ui" : null));
    const [result] = await withRelated([source("x", ["a", "b", "hidden"])], { title, slugFor });
    expect(result?.related).toEqual([
      { title: "記事 a", href: "/hobby/utakata-ui/article" },
      { title: "記事 b", href: "" },
    ]);
    expect(result).not.toHaveProperty("relatedIds");
  });

  it("同じページを複数の実績が参照しても問い合わせは 1 回", async () => {
    const title = vi.fn(async () => "共通");
    const slugFor = vi.fn(async () => null);
    await withRelated([source("x", ["a"]), source("y", ["A"])], { title, slugFor });
    expect(title).toHaveBeenCalledTimes(1);
  });

  it("取得に失敗しても実績は残し、関連項目だけを外す", async () => {
    const title = vi.fn(async () => {
      throw new Error("down");
    });
    const [result] = await withRelated([source("x", ["a"])], {
      title,
      slugFor: async () => null,
    });
    expect(result?.related).toEqual([]);
  });

  it("紐づけを読めないときはタイトルだけ表示する", async () => {
    const [result] = await withRelated([source("x", ["a"])], {
      title: async () => "記事",
      slugFor: async () => {
        throw new Error("d1");
      },
    });
    expect(result?.related).toEqual([{ title: "記事", href: "" }]);
  });
});
