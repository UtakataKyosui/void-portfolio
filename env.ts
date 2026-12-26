import { defineEnv, string } from "void/env";

export default defineEnv({
  // 実績の取得元になる Notion インテグレーションのトークンと、実績データベースの ID。
  // どちらかが未設定のときは実績欄を表示しない。
  NOTION_TOKEN: string().optional(),
  NOTION_ACHIEVEMENTS_DATABASE_ID: string().optional(),
  // 作品ごとの記事ページの取得元になる Notion インテグレーションのトークンと、記事データベースの ID。
  // 実績用の NOTION_TOKEN とは別で、どちらかが未設定のときは記事を表示しない。
  NOTION_API_TOKEN: string().optional(),
  NOTION_DATABASE_ID: string().optional(),
  CALENDAR_ID: string().optional(),
  CALENDAR_SERVICE_ACCOUNT_EMAIL: string().optional(),
  CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY: string().optional(),
  DASHBOARD_ORIGIN: string().optional(),
  DASHBOARD_OWNER_ID: string().optional(),
  DASHBOARD_GITHUB_CLIENT_ID: string().optional(),
  DASHBOARD_GITHUB_CLIENT_SECRET: string().optional(),
});
