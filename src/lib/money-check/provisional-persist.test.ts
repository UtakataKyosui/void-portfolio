import { describe, expect, it } from "vitest";

import { loadProvisional, PROVISIONAL_STORAGE_KEY } from "./provisional";
import { saveProvisionalIfLoaded } from "./provisional-persist";
import type { ProvisionalPayment } from "./types";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) {data.set(PROVISIONAL_STORAGE_KEY, initial);}
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const item: ProvisionalPayment = {
  id: "p1",
  month: "2026-11",
  label: "楽天カード 11月分",
  amount: 48_500,
  kind: "card",
  confirmed: true,
};

describe("saveProvisionalIfLoaded", () => {
  it("読み込み前は空配列でも既存データを上書きしない", () => {
    const storage = memoryStorage(JSON.stringify([item]));
    expect(saveProvisionalIfLoaded(false, [], storage)).toBe(false);
    expect(loadProvisional(storage)).toEqual([item]);
  });

  it("読み込み後は変更を保存し、空にした状態も保存する", () => {
    const storage = memoryStorage();
    expect(saveProvisionalIfLoaded(true, [item], storage)).toBe(true);
    expect(loadProvisional(storage)).toEqual([item]);
    expect(saveProvisionalIfLoaded(true, [], storage)).toBe(true);
    expect(loadProvisional(storage)).toEqual([]);
  });
});
