// POST /api/contact — お問い合わせフォームの送信先。
// 入力を検証し、CONTACT_WEBHOOK_URL（Discord / Slack などの Incoming Webhook）へ転送する。
import { defineHandler } from "void";
import { env } from "void/env";

import { buildWebhookPayload, parseContactInput, validateContact } from "@/lib/contact";

// 上限いっぱいの入力でも収まり、極端に大きな本文は読まずに断る大きさ
const MAX_BODY_BYTES = 32 * 1024;
const WEBHOOK_TIMEOUT_MS = 10_000;

export const POST = defineHandler(async (c) => {
  const length = Number(c.req.header("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return c.json({ error: "too_large" }, 413);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "invalid_json" }, 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return c.json({ error: "invalid_json" }, 400);
  }
  const input = parseContactInput(body);

  // スパム対策の隠し項目に入力があれば、ボットとみなし、送ったことにして捨てる
  if (input.website !== "") {
    return { ok: true };
  }

  const result = validateContact(input);
  if (!result.ok) {
    return c.json({ error: "validation", errors: result.errors }, 400);
  }

  const webhookUrl = env.CONTACT_WEBHOOK_URL;
  if (!webhookUrl) {
    // 設定漏れに気づけるよう、Worker のログに残す
    // oxlint-disable-next-line no-console
    console.error("[contact] CONTACT_WEBHOOK_URL が設定されていないため送信できません");
    return c.json({ error: "not_configured" }, 503);
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(buildWebhookPayload(result.value)),
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    if (!response.ok) {
      // oxlint-disable-next-line no-console
      console.error(`[contact] Webhook が ${response.status} を返しました`);
      return c.json({ error: "delivery_failed" }, 502);
    }
  } catch (error) {
    // oxlint-disable-next-line no-console
    console.error("[contact] Webhook に接続できませんでした", error);
    return c.json({ error: "delivery_failed" }, 502);
  }

  return { ok: true };
});
