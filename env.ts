import { defineEnv, string, url } from "void/env";

export default defineEnv({
  // お問い合わせフォームの送信先。Discord / Slack の Incoming Webhook の URL を想定する。
  // 未設定でもデプロイできるよう任意にし、未設定のときは API が 503 を返す。
  CONTACT_WEBHOOK_URL: url().optional(),
  // 実績の取得元になる Notion インテグレーションのトークンと、実績データベースの ID。
  // どちらかが未設定のときは実績欄を表示しない。
  NOTION_TOKEN: string().optional(),
  NOTION_ACHIEVEMENTS_DATABASE_ID: string().optional(),
  DASHBOARD_ORIGIN: string().optional(),
  DASHBOARD_OWNER_ID: string().optional(),
  DASHBOARD_GITHUB_CLIENT_ID: string().optional(),
  DASHBOARD_GITHUB_CLIENT_SECRET: string().optional(),
});
