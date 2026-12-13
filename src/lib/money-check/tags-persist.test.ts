import { describe, expect, it } from "vitest";

import { addTag, emptyTagStore, loadTagStore, TAGS_STORAGE_KEY } from "./tags";
import { saveTagStoreIfLoaded } from "./tags-persist";
import type { TagStore } from "./types";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) {data.set(TAGS_STORAGE_KEY, initial);}
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

function storeWithTag(): TagStore {
  const result = addTag(emptyTagStore(), "家賃", "blue");
  if (!result.ok) {throw new Error("タグを作れませんでした");}
  return result.store;
}

describe("saveTagStoreIfLoaded", () => {
  it("読み込み前は空ストアでも既存データを上書きしない", () => {
    const saved = storeWithTag();
    const storage = memoryStorage(JSON.stringify(saved));
    expect(saveTagStoreIfLoaded(false, emptyTagStore(), storage)).toBe(false);
    expect(loadTagStore(storage)).toEqual(saved);
  });

  it("読み込み後は変更を保存し、空にした状態も保存する", () => {
    const storage = memoryStorage();
    const saved = storeWithTag();
    expect(saveTagStoreIfLoaded(true, saved, storage)).toBe(true);
    expect(loadTagStore(storage)).toEqual(saved);
    expect(saveTagStoreIfLoaded(true, emptyTagStore(), storage)).toBe(true);
    expect(loadTagStore(storage)).toEqual(emptyTagStore());
  });
});
