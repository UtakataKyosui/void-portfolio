import { describe, expect, it } from "vitest";
import { toAchievement } from "./notion";

const page = (relation: Array<{ id?: string }>) => ({
  id: "page",
  properties: {
    タイトル: { title: [{ plain_text: "実績" }] },
    関連記事: { relation },
  },
});

describe("toAchievement の関連記事", () => {
  it("relation のページ ID を取り出し、上限を超える分は捨てる", () => {
    const ids = Array.from({ length: 8 }, (_, i) => `id-${i}`);
    expect(toAchievement(page(ids.map((id) => ({ id }))))?.relatedIds).toEqual(ids.slice(0, 5));
  });

  it("プロパティがない・空のときは空配列", () => {
    expect(toAchievement(page([{}]))?.relatedIds).toEqual([]);
    expect(
      toAchievement({ id: "p", properties: { タイトル: { title: [{ plain_text: "x" }] } } })
        ?.relatedIds,
    ).toEqual([]);
  });
});
