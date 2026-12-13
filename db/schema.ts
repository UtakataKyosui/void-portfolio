import { sql } from "void/db";
import { index, integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";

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
