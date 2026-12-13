import { defineEnv, string } from "void/env";

export default defineEnv({
  // 実績の取得元になる Notion インテグレーションのトークンと、実績データベースの ID。
  // どちらかが未設定のときは実績欄を表示しない。
  NOTION_TOKEN: string().optional(),
  NOTION_ACHIEVEMENTS_DATABASE_ID: string().optional(),
  DASHBOARD_ORIGIN: string().optional(),
  DASHBOARD_OWNER_ID: string().optional(),
  DASHBOARD_GITHUB_CLIENT_ID: string().optional(),
  DASHBOARD_GITHUB_CLIENT_SECRET: string().optional(),
});
