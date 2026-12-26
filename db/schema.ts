import { sql } from "void/db";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";

export const dashboardOauth = sqliteTable("dashboard_oauth", {
  stateHash: text("state_hash").primaryKey(),
  verifier: text("verifier").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const dashboardSessions = sqliteTable("dashboard_sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id").notNull(),
  login: text("login").notNull(),
  csrf: text("csrf").notNull(),
  encryptedToken: text("encrypted_token"),
  expiresAt: integer("expires_at").notNull(),
});

export const dashboardRate = sqliteTable("dashboard_rate", {
  key: text("key").primaryKey(),
  window: integer("window").notNull(),
  count: integer("count").notNull(),
});

export const dashboardActions = sqliteTable(
  "dashboard_actions",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    userId: integer("user_id").notNull(),
    payloadHash: text("payload_hash").notNull(),
    operationKey: text("operation_key").notNull(),
    kind: text("kind").notNull(),
    target: text("target").notNull(),
    title: text("title"),
    sourceId: integer("source_id"),
    status: text("status").notNull(),
    expiresAt: integer("expires_at").notNull(),
    startedAt: integer("started_at"),
    updatedAt: integer("updated_at").notNull(),
    url: text("url"),
    error: text("error"),
  },
  (table) => [
    uniqueIndex("dashboard_one_unresolved_action")
      .on(table.userId, table.operationKey)
      .where(sql`status IN ('processing', 'pending', 'unknown')`),
    index("dashboard_action_history").on(table.userId, table.updatedAt),
  ],
);

export const articleLinks = sqliteTable("article_links", {
  slug: text("slug").primaryKey(),
  pageId: text("page_id").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// 趣味の開発の作品。Home の代表作、/hobby の一覧、/hobby/{slug} の詳細はこの表から作る。
// 値の意味は src/content/portfolio.ts の Project 型に合わせる。
export const works = sqliteTable(
  "works",
  {
    /** 詳細ページの URL と View Transition の名前に使う。公開後は変えない */
    slug: text("slug").primaryKey(),
    title: text("title").notNull(),
    /** app / library / tool（src/content/portfolio.ts の projectCategories） */
    category: text("category").notNull(),
    description: text("description").notNull(),
    role: text("role").notNull(),
    /** 公開リポジトリの作成日（YYYY-MM-DD）。一覧の並び順に使う */
    startedOn: text("started_on").notNull(),
    /** タグの JSON 配列（例: ["React","TypeScript"]） */
    tags: text("tags").notNull(),
    href: text("href").notNull(),
    /** このサイトで試せる道具（/utils-tools/<slug>）。ないときは両方 NULL */
    toolSlug: text("tool_slug"),
    toolLabel: text("tool_label"),
    /** 詳細ページの「完成したもの・課題・実装・結果」。ないときはすべて NULL */
    caseVisual: text("case_visual"),
    caseCompleted: text("case_completed"),
    caseChallenge: text("case_challenge"),
    caseImplementation: text("case_implementation"),
    caseOutcome: text("case_outcome"),
    caseResourceLabel: text("case_resource_label"),
    caseResourceHref: text("case_resource_href"),
    /** Home の代表作に載せる順（1 から）。載せない作品は NULL */
    featuredOrder: integer("featured_order"),
  },
  (table) => [
    check("works_category", sql`${table.category} IN ('app', 'library', 'tool')`),
    check("works_tags", sql`json_valid(${table.tags}) AND json_type(${table.tags}) = 'array'`),
    check("works_tool", sql`(${table.toolSlug} IS NULL) = (${table.toolLabel} IS NULL)`),
    check(
      "works_case_visual",
      sql`${table.caseVisual} IS NULL OR ${table.caseVisual} IN ('studio', 'dialog', 'gearmesh', 'plan')`,
    ),
    uniqueIndex("works_featured_order").on(table.featuredOrder),
    index("works_started_on").on(table.startedOn),
  ],
);

// 年次記録の編集用原稿と公開済みスナップショットを分離する。
export const annualRecords = sqliteTable(
  "annual_records",
  {
    year: integer("year").primaryKey(),
    draft: text("draft").notNull(),
    published: text("published"),
    revision: integer("revision").notNull(),
  },
  (table) => [
    check("annual_year", sql`${table.year} BETWEEN 1000 AND 9999`),
    check("annual_draft", sql`json_valid(${table.draft})`),
    check("annual_published", sql`${table.published} IS NULL OR json_valid(${table.published})`),
  ],
);

// 日付のある計画。Google同期情報と公開スナップショットを分離する。
export const calendarMilestones = sqliteTable(
  "calendar_milestones",
  {
    id: text("id").primaryKey(),
    draft: text("draft"),
    published: text("published"),
    calendarKey: text("calendar_key"),
    googleId: text("google_id"),
    baseline: text("baseline"),
    revision: integer("revision").notNull(),
  },
  (table) => [
    check("calendar_draft", sql`${table.draft} IS NULL OR json_valid(${table.draft})`),
    check("calendar_published", sql`${table.published} IS NULL OR json_valid(${table.published})`),
    check("calendar_baseline", sql`${table.baseline} IS NULL OR json_valid(${table.baseline})`),
    uniqueIndex("calendar_google_event").on(table.calendarKey, table.googleId),
  ],
);
