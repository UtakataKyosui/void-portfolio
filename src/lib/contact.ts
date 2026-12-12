// お問い合わせフォームの入力検証と、Webhook に送る本文の組み立て。
// 検証はサーバー（routes/api/contact.ts）で行い、文字数の上限はフォームの maxLength にも使う。

export const CONTACT_LIMITS = {
  name: 100,
  // RFC 5321 のメールアドレスの上限
  email: 254,
  message: 5000,
} as const;

export type ContactField = "name" | "email" | "message";

export type ContactMessage = Record<ContactField, string>;

export type ContactValidationResult =
  | { ok: true; value: ContactMessage }
  | { ok: false; errors: Partial<Record<ContactField, string>> };

// 厳密な RFC 準拠ではなく、空白を含まず「@」と「.」を含む形だけを確かめる
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 隠し項目 website はスパム対策用。人には見えないため、入力があればボットとみなす
export type ContactInput = ContactMessage & { website: string };

function toText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

// 受け取った JSON から文字列の項目だけを取り出す。文字列以外は未入力として扱う
export function parseContactInput(input: unknown): ContactInput {
  if (typeof input !== "object" || input === null) {
    return { name: "", email: "", message: "", website: "" };
  }
  return {
    name: "name" in input ? toText(input.name) : "",
    email: "email" in input ? toText(input.email) : "",
    message: "message" in input ? toText(input.message) : "",
    website: "website" in input ? toText(input.website) : "",
  };
}

export function validateContact(input: ContactInput): ContactValidationResult {
  const value: ContactMessage = { name: input.name, email: input.email, message: input.message };
  const errors: Partial<Record<ContactField, string>> = {};

  if (!value.name) {
    errors.name = "お名前を入力してください。";
  } else if (value.name.length > CONTACT_LIMITS.name) {
    errors.name = `お名前は${CONTACT_LIMITS.name}文字以内で入力してください。`;
  }

  if (!value.email) {
    errors.email = "メールアドレスを入力してください。";
  } else if (value.email.length > CONTACT_LIMITS.email || !EMAIL_PATTERN.test(value.email)) {
    errors.email = "メールアドレスの形式を確認してください。";
  }

  if (!value.message) {
    errors.message = "メッセージを入力してください。";
  } else if (value.message.length > CONTACT_LIMITS.message) {
    errors.message = `メッセージは${CONTACT_LIMITS.message}文字以内で入力してください。`;
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value };
}

// Discord の content は2000文字まで。超える分は省略し、全文は message などの項目に残す
const DISCORD_CONTENT_LIMIT = 2000;

// Slack はメッセージ中の &, <, > を記法として解釈するため、そのまま表示されるように置き換える
function escapeForSlack(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// Discord（content）と Slack（text）の Incoming Webhook のどちらでも読める JSON を作る。
// 独自の受け口でも使えるよう、name / email / message も個別に入れる。
export function buildWebhookPayload(contact: ContactMessage) {
  const summary = `ポートフォリオからお問い合わせが届きました\nお名前: ${contact.name}\nメールアドレス: ${contact.email}\n\n${contact.message}`;
  const content =
    summary.length > DISCORD_CONTENT_LIMIT
      ? `${summary.slice(0, DISCORD_CONTENT_LIMIT - 1)}…`
      : summary;

  return {
    content,
    // 本文に @everyone などが含まれていても Discord で通知が飛ばないようにする
    allowed_mentions: { parse: [] },
    text: escapeForSlack(summary),
    name: contact.name,
    email: contact.email,
    message: contact.message,
  };
}
