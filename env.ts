import { defineEnv, url } from "void/env";

export default defineEnv({
  // お問い合わせフォームの送信先。Discord / Slack の Incoming Webhook の URL を想定する。
  // 未設定でもデプロイできるよう任意にし、未設定のときは API が 503 を返す。
  CONTACT_WEBHOOK_URL: url().optional(),
});
