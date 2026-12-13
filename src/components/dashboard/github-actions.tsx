import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { limits } from "@/lib/dashboard/shared";
import type { Action, Review, Run } from "@/lib/dashboard/shared";
import { ApiError, errorMessage, field, linkStyle, panel, post } from "./client";

const labels = { repo: "リポジトリ作成", issue: "Issue 作成", fork: "Fork" };
const statuses: Record<Run["status"], string> = {
  processing: "書き込み処理中",
  pending: "GitHub で Fork を作成中",
  succeeded: "完了",
  failed: "失敗",
  unknown: "成否不明",
  closed: "未作成を照合済み",
};

function emptyAction(kind: string): Action {
  if (kind === "issue") {
    return { kind, repository: "", title: "", body: "" };
  }
  if (kind === "fork") {
    return { kind, source: "" };
  }
  return { kind: "repo", name: "", description: "", private: true };
}

function EditAction({
  action,
  onChange,
  login,
  busy,
}: {
  action: Action;
  onChange: (action: Action) => void;
  login: string;
  busy: boolean;
}) {
  return (
    <fieldset className="grid gap-4" disabled={busy}>
      <label className="grid gap-2">
        操作
        <select
          id="github-action-kind"
          className={field}
          value={action.kind}
          onChange={(event) => onChange(emptyAction(event.target.value))}
        >
          {Object.entries(labels).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {action.kind === "repo" && (
        <>
          <p className="text-sm text-muted-foreground">作成先は @{login} の個人アカウントです。</p>
          <label className="grid gap-2">
            リポジトリ名
            <input
              className={field}
              value={action.name}
              required
              maxLength={limits.repoName}
              pattern="[A-Za-z0-9_.\\-]+"
              onChange={(event) => onChange({ ...action, name: event.target.value })}
            />
          </label>
          <label className="grid gap-2">
            説明（任意）
            <textarea
              className={`${field} resize-y`}
              value={action.description}
              maxLength={limits.description}
              onChange={(event) => onChange({ ...action, description: event.target.value })}
            />
          </label>
          <label className="grid gap-2">
            公開設定
            <select
              className={field}
              value={action.private ? "private" : "public"}
              onChange={(event) =>
                onChange({ ...action, private: event.target.value === "private" })
              }
            >
              <option value="private">非公開</option>
              <option value="public">公開</option>
            </select>
          </label>
        </>
      )}
      {action.kind === "issue" && (
        <>
          <label className="grid gap-2">
            Issue の作成先
            <span className="flex items-center gap-1">
              <span className="text-muted-foreground">{login}/</span>
              <input
                className={field}
                required
                placeholder="リポジトリ名"
                maxLength={100}
                value={
                  action.repository.toLowerCase().startsWith(login.toLowerCase() + "/")
                    ? action.repository.slice(login.length + 1)
                    : ""
                }
                onChange={(event) =>
                  onChange({ ...action, repository: login + "/" + event.target.value })
                }
              />
            </span>
          </label>
          {action.repository &&
            !action.repository.toLowerCase().startsWith(login.toLowerCase() + "/") && (
              <p className="text-sm text-destructive">本人所有のリポジトリ名を入力してください。</p>
            )}
          <label className="grid gap-2">
            タイトル
            <input
              className={field}
              required
              value={action.title}
              maxLength={limits.title}
              onChange={(event) => onChange({ ...action, title: event.target.value })}
            />
          </label>
          <label className="grid gap-2">
            本文（任意、Markdown）
            <textarea
              className={`${field} min-h-32 resize-y`}
              value={action.body}
              maxLength={limits.issueBody}
              onChange={(event) => onChange({ ...action, body: event.target.value })}
            />
          </label>
        </>
      )}
      {action.kind === "fork" && (
        <>
          <p className="text-sm text-muted-foreground">
            公開 Fork の作成先は @{login} の個人アカウントです。
          </p>
          <label className="grid gap-2">
            公開リポジトリ（owner/repo）
            <input
              className={field}
              value={action.source}
              required
              maxLength={140}
              onChange={(event) => onChange({ ...action, source: event.target.value })}
            />
          </label>
        </>
      )}
    </fieldset>
  );
}

function Summary({ review }: { review: Review }) {
  const { action } = review;
  return (
    <dl className="grid gap-3 text-sm leading-relaxed">
      <div>
        <dt>操作</dt>
        <dd className="font-medium">{labels[action.kind]}</dd>
      </div>
      <div>
        <dt>作成先</dt>
        <dd className="wrap-anywhere font-medium">{review.target}</dd>
      </div>
      {action.kind === "repo" && (
        <>
          <div>
            <dt>公開設定</dt>
            <dd>{action.private ? "非公開" : "公開"}</dd>
          </div>
          <div>
            <dt>説明</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{action.description || "空欄"}</dd>
          </div>
        </>
      )}
      {action.kind === "issue" && (
        <>
          <div>
            <dt>タイトル</dt>
            <dd className="wrap-anywhere">{action.title}</dd>
          </div>
          <div>
            <dt>本文</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{action.body || "空欄"}</dd>
          </div>
        </>
      )}
      {action.kind === "fork" && (
        <>
          <div>
            <dt>Fork 元</dt>
            <dd className="wrap-anywhere">{action.source}</dd>
          </div>
          <div>
            <dt>公開設定</dt>
            <dd>公開</dd>
          </div>
        </>
      )}
    </dl>
  );
}

export function GithubActions({
  account,
  initialRuns,
  draft,
  onDraft,
  locked,
  onLocked,
}: {
  account: { login: string; csrf: string };
  initialRuns: Array<Run>;
  draft: Action;
  onDraft: (action: Action) => void;
  locked: boolean;
  onLocked: (value: boolean) => void;
}) {
  const [runs, setRuns] = useState(initialRuns);
  const [review, setReview] = useState<Review | null>(null);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [confirmed, setConfirmed] = useState("");
  const reviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    reviewHeading.current?.focus();
  }, [review]);

  async function perform(task: () => Promise<void>) {
    if (busy) {
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      await task();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await perform(async () => {
      onLocked(true);
      try {
        setReview(await post<Review>(account.csrf, "review", { action: draft }));
        setApproved(false);
      } catch (error) {
        onLocked(false);
        throw error;
      }
    });
  }

  function clearReview() {
    setReview(null);
    setApproved(false);
    onLocked(false);
  }

  async function edit() {
    if (!review) {
      return;
    }
    await perform(async () => {
      try {
        await post(account.csrf, "cancel", { id: review.id });
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== "review_invalid") {
          throw error;
        }
      }
      onDraft(review.action);
      clearReview();
    });
  }

  function upsert(run: Run) {
    setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)].slice(0, 20));
  }

  async function refresh() {
    const result = await post<{ runs: Array<Run> }>(account.csrf, "history", {});
    setRuns(result.runs);
  }

  async function execute() {
    if (!review || !approved) {
      return;
    }
    await perform(async () => {
      try {
        upsert(
          await post<Run>(account.csrf, "execute", {
            id: review.id,
            action: review.action,
            approved: true,
          }),
        );
        clearReview();
      } catch (error) {
        setApproved(false);
        if (
          error instanceof ApiError &&
          ["network", "network_timeout", "dashboard_unavailable", "write_unconfirmed"].includes(
            error.code,
          )
        ) {
          clearReview();
          await refresh().catch(() => {});
          throw new ApiError("write_unconfirmed");
        }
        throw error;
      }
    });
  }

  async function update(id: string, confirmedAbsent: boolean) {
    await perform(async () => {
      upsert(await post<Run>(account.csrf, "run", { id, confirmedAbsent }));
      setConfirmed("");
    });
  }

  return (
    <section className={`${panel} grid gap-5`} aria-labelledby="github-actions-heading">
      <h2 id="github-actions-heading" tabIndex={-1} className="text-2xl font-semibold">
        GitHub 操作
      </h2>
      {review ? (
        <div className="grid gap-4 rounded-xl border border-primary/50 bg-card p-4">
          <h3 ref={reviewHeading} tabIndex={-1} className="text-lg font-semibold">
            送信内容を確認
          </h3>
          <Summary review={review} />
          <p className="text-sm text-muted-foreground">
            この確認は5分間有効です。編集すると再確認が必要です。
          </p>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-primary"
              checked={approved}
              disabled={busy}
              onChange={(event) => setApproved(event.target.checked)}
            />
            作成先と送信内容を確認しました
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="min-h-11"
              disabled={busy || !approved}
              onClick={() => {
                void execute();
              }}
            >
              承認して実行
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                void edit();
              }}
            >
              編集に戻る
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            void prepare(event);
          }}
        >
          <EditAction
            action={draft}
            onChange={onDraft}
            login={account.login}
            busy={busy || locked}
          />
          <Button type="submit" className="min-h-11 justify-self-start" disabled={busy || locked}>
            送信内容を確認する
          </Button>
        </form>
      )}
      {busy && (
        <p role="status" className="text-sm text-muted-foreground">
          処理中…
        </p>
      )}
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}

      <div className="grid gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">操作履歴</h3>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={() => {
              void perform(refresh);
            }}
          >
            履歴を更新
          </Button>
        </div>
        {!runs.length && (
          <p className="text-sm text-muted-foreground">実行した操作はまだありません。</p>
        )}
        <ul className="grid gap-3" aria-live="polite">
          {runs.map((run) => (
            <li
              key={run.id}
              className="grid gap-2 rounded-xl border border-border bg-card p-4 text-sm"
            >
              <p className="font-medium">
                {labels[run.kind]} · {statuses[run.status]}
              </p>
              <p className="wrap-anywhere text-muted-foreground">
                {run.target}
                {run.title && ` · ${run.title}`}
              </p>
              <time
                className="text-muted-foreground"
                dateTime={new Date(run.startedAt).toISOString()}
              >
                {new Date(run.startedAt).toISOString().slice(0, 16).replace("T", " ")} UTC
              </time>
              {run.url && (
                <a href={run.url} target="_blank" rel="noreferrer" className={linkStyle}>
                  GitHub で結果を開く
                </a>
              )}
              {run.status === "failed" && (
                <p className="text-destructive">
                  GitHub が操作を受け付けませんでした（HTTP {run.error?.replace("github_", "")}）。
                </p>
              )}
              {(run.status === "processing" ||
                run.status === "pending" ||
                run.status === "unknown") && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 justify-self-start"
                  disabled={busy}
                  onClick={() => {
                    void update(run.id, false);
                  }}
                >
                  状態を確認
                </Button>
              )}
              {run.status === "unknown" && (
                <>
                  <a
                    href={`https://github.com/${run.target}${run.kind === "issue" ? "/issues?q=is%3Aissue" : ""}`}
                    target="_blank"
                    rel="noreferrer"
                    className={linkStyle}
                  >
                    GitHub で作成先を照合する
                  </a>
                  <p className="leading-relaxed text-muted-foreground">
                    同じ操作をやり直す前に、名前・タイトル・実行時刻で結果を確認してください。未作成の記録は開始5分後から登録できます。
                  </p>
                  <label className="flex min-h-11 items-center gap-3">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-primary"
                      checked={confirmed === run.id}
                      disabled={busy}
                      onChange={(event) => setConfirmed(event.target.checked ? run.id : "")}
                    />
                    GitHub で作成されていないことを確認しました
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 justify-self-start"
                    disabled={busy || confirmed !== run.id}
                    onClick={() => {
                      void update(run.id, true);
                    }}
                  >
                    未作成として記録
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
