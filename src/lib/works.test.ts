import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { filterProjectsByCategory, groupProjectsByCategory } from "@/content/portfolio";
import type { DashboardDb } from "./dashboard/store";
import { WorkStore, featuredOrEmpty, toProject } from "./works";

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

// 移行前に src/content/portfolio.ts へ直書きしていた並び（作成日の新しい順）
const allSlugs = [
  "gh-sync-issues",
  "vercel-container-rust-backend-server",
  "utakata-my-gas-ts",
  "entities-models",
  "zenn-book-studio",
  "my-money-check-app",
  "gh-pj-synker",
  "utakata-ui",
  "utakata-cc-mod",
  "gearmesh",
];

let sqlite: DatabaseSync;
let store: WorkStore;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const migration of migrations) {
    sqlite.exec(migration);
  }
  store = new WorkStore(sqliteDb(sqlite));
});
afterEach(() => {
  sqlite.close();
  vi.restoreAllMocks();
});

describe("移行した作品", () => {
  it("10件すべてを作成日の新しい順に読める", async () => {
    expect((await store.all()).map((project) => project.slug)).toEqual(allSlugs);
  });

  it("Home の代表作は移行前と同じ順で3件", async () => {
    expect((await store.featured()).map((project) => project.slug)).toEqual([
      "zenn-book-studio",
      "utakata-ui",
      "gearmesh",
    ]);
  });

  it("詳細ページの欄・試せる道具・タグを元の形に戻す", async () => {
    const gearmesh = await store.find("gearmesh");
    expect(gearmesh?.tags).toEqual(["Rust", "TypeScript", "proc-macro", "Zod"]);
    expect(gearmesh?.caseStudy?.visual).toBe("gearmesh");
    expect(gearmesh?.caseStudy?.resource).toEqual({
      label: "crates.ioで見る",
      href: "https://crates.io/crates/gear-mesh",
    });
    expect(gearmesh?.tool).toBeUndefined();

    const money = await store.find("my-money-check-app");
    expect(money?.tool).toEqual({ slug: "money-check", label: "ブラウザーで試す（Money Check）" });
    expect(money?.caseStudy).toBeUndefined();
  });

  it("存在しない slug は null", async () => {
    expect(await store.find("missing")).toBeNull();
  });
});

describe("区分での絞り込みとまとめ", () => {
  it.each([
    ["app", ["vercel-container-rust-backend-server", "zenn-book-studio", "my-money-check-app"]],
    ["library", ["entities-models", "utakata-ui"]],
    ["tool", ["gh-sync-issues", "utakata-my-gas-ts", "gh-pj-synker", "utakata-cc-mod", "gearmesh"]],
  ])("%s の作品だけを作成日の新しい順に返す", async (category, slugs) => {
    const works = await store.all();
    expect(filterProjectsByCategory(works, category).map((project) => project.slug)).toEqual(slugs);
  });

  it("all ならすべて返す", async () => {
    const works = await store.all();
    expect(filterProjectsByCategory(works).map((project) => project.slug)).toEqual(allSlugs);
    expect(filterProjectsByCategory(works, "all")).toHaveLength(10);
  });

  it("区分を決まった順でまとめ、区分内は新しい順を保つ。空の区分は出さない", async () => {
    const works = await store.all();
    expect(
      groupProjectsByCategory(works).map((group) => [
        group.key,
        group.projects.map((project) => project.slug),
      ]),
    ).toEqual([
      ["app", ["vercel-container-rust-backend-server", "zenn-book-studio", "my-money-check-app"]],
      ["library", ["entities-models", "utakata-ui"]],
      [
        "tool",
        ["gh-sync-issues", "utakata-my-gas-ts", "gh-pj-synker", "utakata-cc-mod", "gearmesh"],
      ],
    ]);
    expect(
      groupProjectsByCategory(filterProjectsByCategory(works, "library")).map((group) => group.key),
    ).toEqual(["library"]);
  });
});

function insert(values: Record<string, string | number | null>) {
  const keys = Object.keys(values);
  sqlite
    .prepare(`INSERT INTO works (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`)
    .run(...Object.values(values));
}

describe("D1 での直接の編集", () => {
  const base = {
    slug: "new-work",
    title: "新しい作品",
    category: "app",
    description: "説明",
    role: "担当",
    started_on: "2026-12-24",
    tags: '["TypeScript"]',
    href: "https://example.com",
  };

  it("追加した作品は一覧の先頭に出る", async () => {
    insert(base);
    expect((await store.all())[0]?.slug).toBe("new-work");
  });

  it("区分・タグ・道具の組み合わせが誤った行は保存できない", () => {
    expect(() => insert({ ...base, category: "game" })).toThrow(/works_category/);
    expect(() => insert({ ...base, tags: "TypeScript" })).toThrow(/works_tags/);
    expect(() => insert({ ...base, tags: '{"a":1}' })).toThrow(/works_tags/);
    expect(() => insert({ ...base, tool_slug: "x" })).toThrow(/works_tool/);
    expect(() => insert({ ...base, case_visual: "other" })).toThrow(/works_case_visual/);
  });

  it("代表作の順は重複できない", () => {
    expect(() => insert({ ...base, featured_order: 1 })).toThrow(/UNIQUE/);
  });

  it("詳細ページの欄が一部だけ埋まった行は、その作品だけ除いてログに残す", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    insert({ ...base, case_visual: "plan", case_completed: "途中まで" });
    const slugs = (await store.all()).map((project) => project.slug);
    expect(slugs).not.toContain("new-work");
    expect(slugs).toHaveLength(10);
    expect(await store.find("new-work")).toBeNull();
    expect(error).toHaveBeenCalledWith(expect.stringContaining("[works]"), "new-work");
    // 編集画面には出し、直せるようにする
    const entry = (await store.entries()).find((work) => work.slug === "new-work");
    expect(entry?.problem).toBe(true);
    expect(entry?.caseStudy?.completed).toBe("途中まで");
  });
});

describe("toProject", () => {
  const row = {
    slug: "a",
    title: "A",
    category: "tool",
    description: "d",
    role: "r",
    started_on: "2026-01-01",
    tags: "[]",
    href: "https://example.com",
    tool_slug: null,
    tool_label: null,
    case_visual: null,
    case_completed: null,
    case_challenge: null,
    case_implementation: null,
    case_outcome: null,
    case_resource_label: null,
    case_resource_href: null,
  };

  it("任意の欄がなければ tool と caseStudy を持たない", () => {
    expect(toProject(row)).toEqual({
      slug: "a",
      title: "A",
      category: "tool",
      description: "d",
      role: "r",
      startedOn: "2026-01-01",
      tags: [],
      href: "https://example.com",
    });
  });

  it("文字列以外を含むタグや未知の区分は null", () => {
    expect(toProject({ ...row, tags: "[1]" })).toBeNull();
    expect(toProject({ ...row, tags: "not json" })).toBeNull();
    expect(toProject({ ...row, category: "game" })).toBeNull();
  });
});

describe("featuredOrEmpty", () => {
  it("読めれば代表作を返す", async () => {
    expect(
      (await featuredOrEmpty({ DB: sqliteDb(sqlite) })).map((project) => project.slug),
    ).toEqual(["zenn-book-studio", "utakata-ui", "gearmesh"]);
  });

  it("D1 がない・読めないときは空の一覧を返してログに残す", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken: DashboardDb = {
      prepare: () => ({
        bind: () => ({
          first: () => Promise.reject(new Error("d1 down")),
          all: () => Promise.reject(new Error("d1 down")),
          run: () => Promise.reject(new Error("d1 down")),
        }),
      }),
    };
    expect(await featuredOrEmpty({ DB: broken })).toEqual([]);
    expect(await featuredOrEmpty({})).toEqual([]);
    expect(error).toHaveBeenCalledTimes(2);
  });
});
