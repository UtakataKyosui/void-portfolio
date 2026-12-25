import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WorkStore } from "../works";
import { DashboardError } from "./github";
import type { DashboardDb } from "./store";
import { saveWork, uniqueConflict } from "./works";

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

const migrationDir = new URL("../../../db/migrations/", import.meta.url);
const migrations = readdirSync(migrationDir)
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => readFileSync(new URL(name, migrationDir), "utf8"));

/** 確認のあとに別の保存が入った状態を作る。事前の確認は常に「空いている」と答える */
class RacingStore extends WorkStore {
  override exists() {
    return Promise.resolve(false);
  }
  override featuredHolder() {
    return Promise.resolve(null);
  }
}

const draft = {
  slug: "new-work",
  title: "新しい作品",
  category: "tool",
  description: "説明",
  role: "担当",
  startedOn: "2026-12-25",
  tags: [],
  href: "https://example.com",
  tool: null,
  caseStudy: null,
  featuredOrder: null,
};

let sqlite: DatabaseSync;
let store: RacingStore;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const migration of migrations) {
    sqlite.exec(migration);
  }
  store = new RacingStore(sqliteDb(sqlite));
});
afterEach(() => sqlite.close());

async function codeOf(promise: Promise<unknown>) {
  try {
    await promise;
    return "ok";
  } catch (error) {
    return error instanceof DashboardError ? `${error.status} ${error.code}` : "other";
  }
}

describe("saveWork の一意制約", () => {
  it("代表作の順が確認のあとで取られたら work_featured_taken", async () => {
    expect(
      await codeOf(saveWork({ mode: "create", work: { ...draft, featuredOrder: 1 } }, store)),
    ).toBe("409 work_featured_taken");
  });

  it("同じ slug が確認のあとで作られたら work_exists", async () => {
    expect(
      await codeOf(saveWork({ mode: "create", work: { ...draft, slug: "gearmesh" } }, store)),
    ).toBe("409 work_exists");
  });

  it("ぶつからなければ保存する", async () => {
    expect(await codeOf(saveWork({ mode: "create", work: draft }, store))).toBe("ok");
  });
});

describe("uniqueConflict", () => {
  it("D1 のエラーの書き方でも見分ける", () => {
    const d1 = new Error(
      "D1_ERROR: UNIQUE constraint failed: works.featured_order: SQLITE_CONSTRAINT",
    );
    expect(uniqueConflict(d1)?.code).toBe("work_featured_taken");
  });

  it("ほかのエラーは null", () => {
    expect(uniqueConflict(new Error("D1_ERROR: network"))).toBeNull();
    expect(uniqueConflict(new Error("UNIQUE constraint failed: article_links.slug"))).toBeNull();
    expect(uniqueConflict("boom")).toBeNull();
  });
});
