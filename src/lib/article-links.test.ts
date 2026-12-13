import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ArticleLinkStore } from "./article-links";
import type { DashboardDb } from "./dashboard/store";

function sqliteDb(sqlite: DatabaseSync): DashboardDb {
  return {
    prepare: (sql) => ({
      bind: (...values) => ({
        // D1 の型付きの結果に合わせ、同じ SQLite のクエリとスキーマで確認する。
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        first: <T>() => Promise.resolve((sqlite.prepare(sql).get(...values) ?? null) as T | null),
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        all: <T>() => Promise.resolve({ results: sqlite.prepare(sql).all(...values) as Array<T> }),
        run: () => {
          sqlite.prepare(sql).run(...values);
          return Promise.resolve({ success: true });
        },
      }),
    }),
  };
}

const migrationDir = new URL("../../db/migrations/", import.meta.url);
const migrations = readdirSync(migrationDir)
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => readFileSync(new URL(name, migrationDir), "utf8"));

const pageA = "0123456789abcdef0123456789abcdef";
const pageB = "fedcba9876543210fedcba9876543210";

let sqlite: DatabaseSync;
let store: ArticleLinkStore;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const migration of migrations) {
    sqlite.exec(migration);
  }
  store = new ArticleLinkStore(sqliteDb(sqlite));
});
afterEach(() => sqlite.close());

describe("ArticleLinkStore", () => {
  it("紐づけがなければ null と空の一覧を返す", async () => {
    expect(await store.get("utakata-ui")).toBeNull();
    expect(await store.all()).toEqual([]);
  });

  it("保存した紐づけを取得できる", async () => {
    await store.set("utakata-ui", pageA, 1000);
    expect(await store.get("utakata-ui")).toEqual({
      slug: "utakata-ui",
      pageId: pageA,
      updatedAt: 1000,
    });
  });

  it("同じ slug を保存すると置き換え、同じ内容の再保存も成功する", async () => {
    await store.set("utakata-ui", pageA, 1000);
    await store.set("utakata-ui", pageA, 1000);
    await store.set("utakata-ui", pageB, 2000);
    expect(await store.all()).toEqual([{ slug: "utakata-ui", pageId: pageB, updatedAt: 2000 }]);
  });

  it("解除すると取得できなくなり、未設定の解除も成功する", async () => {
    await store.set("utakata-ui", pageA, 1000);
    await store.set("other", pageB, 1000);
    await store.remove("utakata-ui");
    await store.remove("utakata-ui");
    expect(await store.get("utakata-ui")).toBeNull();
    expect((await store.all()).map((link) => link.slug)).toEqual(["other"]);
  });
});
