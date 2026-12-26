import type { Milestone, Direction } from "@/lib/calendar-milestone";
import type { YearRecord } from "@/content/year-records";
import { record } from "@/lib/dashboard/shared";
import type { Action, Message } from "@/lib/dashboard/shared";
import { workFieldLabels } from "@/lib/dashboard/work-draft";
import type { WorkDraft, WorkField } from "@/lib/dashboard/work-draft";

const messages = new Map(
  Object.entries({
    unauthenticated: "セッションが切れました。このページを再読み込みしてログインし直してください。",
    csrf: "リクエストを確認できませんでした。ページを再読み込みしてください。",
    not_configured: "ダッシュボードの設定が必要です。",
    dashboard_unavailable: "ダッシュボードに接続できませんでした。時間をおいて再試行してください。",
    rate_limited: "操作の上限に達しました。1分ほど待ってから再試行してください。",
    too_large: "送信できるサイズを超えています。入力を短くしてください。",
    chat_input: "相談内容と検索語の長さを確認し、検索語の送信を承認してください。",
    search_limited: "GitHub 検索の上限に達しました。時間をおいて再試行してください。",
    search_unavailable: "GitHub 検索に接続できなかったか、検索結果が不完全でした。再試行できます。",
    search_timeout: "GitHub 検索がタイムアウトしました。再試行できます。",
    invalid_search: "GitHub が検索語を受け付けませんでした。内容を確認して再試行してください。",
    model_config: "Workers AI の設定が必要です。",
    model_format: "相談の回答を読み取れませんでした。再試行できます。",
    model_timeout: "相談の回答がタイムアウトしました。再試行できます。",
    model_limited: "Workers AI の利用上限に達しました。時間をおいて再試行してください。",
    model_unavailable:
      "Workers AI から回答を取得できませんでした。時間をおいて再試行してください。",
    action_input: "操作の入力内容を確認してください。",
    issue_destination: "本人所有のリポジトリを確認できませんでした。作成先を確認してください。",
    fork_source: "その Fork 元を公開リポジトリとして確認できませんでした。",
    github_actor: "GitHub で本人を確認できませんでした。再ログインしてください。",
    github_permissions: "GitHub に再ログインして repo 権限を許可してください。",
    github_unavailable: "GitHub に接続できませんでした。時間をおいて再試行してください。",
    approval_required: "送信内容を確認し、操作を承認してください。",
    review_invalid:
      "確認の期限が切れたか、内容が変更されたか、すでに使用されています。履歴を確認し、必要なら確認画面からやり直してください。",
    review_conflict:
      "承認が使用済みか、同じ操作が処理中か、直近で完了しています。履歴を確認してください。",
    run_missing: "操作履歴が見つかりませんでした。",
    reconcile_wait: "操作開始から5分以上経過し、結果不明になった操作を照合できます。",
    write_unconfirmed:
      "書き込みの成否を確認できません。再実行する前に GitHub と操作履歴を照合してください。",
    notion_not_configured: "Notion の設定が未完了です。",
    article_input: "作品とページの指定を確認してください。",
    article_not_found:
      "そのページが見つかりません。削除されたか、共有が外れている可能性があります。",
    article_not_in_database: "そのページは記事用のデータベースに属していません。",
    article_unavailable: "Notion に接続できませんでした。時間をおいて再試行してください。",
    network_timeout: "通信がタイムアウトしました。時間をおいて再試行してください。",
    calendar_input: "予定のタイトル・開始・終了を確認してください。",
    calendar_conflict: "予定に別の変更が入りました。差分を確認し直してください。",
    calendar_not_configured: "Googleカレンダーの接続設定が必要です。",
    calendar_unavailable:
      "Googleカレンダーに接続できません。共有設定を確認し、時間をおいて再試行してください。",
    calendar_too_many: "専用カレンダーの予定が多すぎます。同期対象を整理してください。",
    year_input: "年次記録の入力内容を確認してください。",
    year_conflict: "別の画面で更新されています。原稿を控えてから一覧を読み直してください。",
    work_input: "作品の指定を確認してください。",
    work_exists: "同じ slug の作品がすでにあります。別の slug にしてください。",
    work_missing: "その作品は見つかりませんでした。一覧を再読み込みしてください。",
    work_featured_taken:
      "その代表作の順は、ほかの作品が使っています。先にその作品の順を外してください。",
  }),
);

const isWorkField = (value: string): value is WorkField => Object.hasOwn(workFieldLabels, value);

function messageFor(code: string) {
  const field = code.startsWith("work_input_") ? code.slice("work_input_".length) : "";
  if (isWorkField(field)) {
    return `「${workFieldLabels[field]}」を確認してください。`;
  }
  return messages.get(code) ?? "通信に失敗しました。内容を確認して再試行してください。";
}

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(messageFor(code));
  }
}

type DashboardInput = Partial<{
  message: string;
  query: string;
  approved: boolean;
  history: Array<Message>;
  id: string | null;
  action: Action | "draft" | "publish" | "remove" | "unpublish";
  milestone: Milestone;
  direction: Direction;
  googleId: string;
  etag: string | null;
  confirmedAbsent: boolean;
  slug: string;
  pageId: string;
  mode: "create" | "update" | "draft" | "publish" | "unpublish";
  work: WorkDraft;
  year: number;
  revision: number | null;
  draft: YearRecord;
}>;

export async function post<T>(csrf: string, route: string, value: DashboardInput): Promise<T> {
  try {
    const response = await fetch(`/api/dashboard/${route}`, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      headers: { "content-type": "application/json", "x-dashboard-csrf": csrf },
      body: JSON.stringify(value),
      signal: AbortSignal.timeout(40_000),
    });
    const data = await response.json();
    const error = record(data)?.error;
    if (!response.ok) {
      throw new ApiError(typeof error === "string" ? error : "network");
    }
    // This same-origin API returns the dashboard response contract for the selected route.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new ApiError("network_timeout");
    }
    throw new ApiError("network");
  }
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "ダッシュボードに接続できませんでした。";
}

export const panel = "min-w-0 rounded-2xl border border-border bg-abyss/90 p-4 sm:p-6";
export const field =
  "min-h-11 w-full rounded-md border border-muted-foreground/45 bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const linkStyle =
  "break-words text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
