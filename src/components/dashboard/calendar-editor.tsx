import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Temporal, JAPAN_TIME_ZONE } from "@/lib/time";
import {
  eventLabel,
  formDate,
  formMilestone,
  milestoneLimits,
  sameMilestone,
} from "@/lib/calendar-milestone";
import type {
  CalendarOverview,
  Milestone,
  MilestoneEntry,
  SyncPreview,
  SyncChange,
  Direction,
} from "@/lib/calendar-milestone";
import { errorMessage, field, linkStyle, panel, post } from "./client";

type Form = {
  id: string | null;
  revision: number | null;
  title: string;
  description: string;
  allDay: boolean;
  start: string;
  end: string;
};
function newForm(): Form {
  const today = Temporal.Now.plainDateISO(JAPAN_TIME_ZONE).toString();
  return {
    id: null,
    revision: null,
    title: "",
    description: "",
    allDay: true,
    start: today,
    end: today,
  };
}
function fromEntry(entry: MilestoneEntry): Form {
  if (!entry.draft) {
    return { ...newForm(), id: entry.id, revision: entry.revision };
  }
  const { allDay, start, end, title, description } = entry.draft;
  return {
    id: entry.id,
    revision: entry.revision,
    title,
    description,
    allDay,
    start: formDate(start, allDay),
    end: allDay
      ? Temporal.PlainDate.from(end).subtract({ days: 1 }).toString()
      : formDate(end, false),
  };
}
function EventSummary({ event }: { event: Milestone | null }) {
  return event ? (
    <div className="grid min-w-0 gap-1">
      <p className="break-words font-semibold">{event.title}</p>
      <p className="text-sm text-primary">{eventLabel(event)}</p>
      {event.description && (
        <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
          {event.description}
        </p>
      )}
    </div>
  ) : (
    <p className="text-sm text-muted-foreground">予定なし（削除を含む）</p>
  );
}

export function CalendarEditor({ csrf }: { csrf: string }) {
  const [overview, setOverview] = useState<CalendarOverview | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [preview, setPreview] = useState<SyncPreview | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let active = true;
    post<CalendarOverview>(csrf, "calendar-entries", {})
      .then((result) => {
        if (active) {
          setOverview(result);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setProblem(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setBusy(false);
        }
      });
    return () => {
      active = false;
    };
  }, [csrf]);

  function edit(next: Form | null) {
    if (form && !window.confirm("入力中の内容を破棄しますか？")) {
      return;
    }
    setForm(next);
    setProblem("");
    setMessage("");
  }
  function update(value: Partial<Form>) {
    setForm((previous) => (previous ? { ...previous, ...value } : null));
  }

  async function refresh() {
    setOverview(await post<CalendarOverview>(csrf, "calendar-entries", {}));
  }
  async function run(action: () => Promise<void>) {
    if (busy) {
      return;
    }
    setBusy(true);
    setProblem("");
    setMessage("");
    try {
      await action();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft() {
    if (!form) {
      return;
    }
    let end = form.end;
    if (form.allDay) {
      try {
        end = Temporal.PlainDate.from(end).add({ days: 1 }).toString();
      } catch {
        setProblem("終了日を確認してください。");
        return;
      }
    }
    const event = formMilestone(form.title, form.description, form.allDay, form.start, end);
    if (!event) {
      setProblem("タイトル・開始・終了の入力を確認してください。");
      return;
    }
    await run(async () => {
      await post<MilestoneEntry>(csrf, "calendar-save", {
        action: "draft",
        id: form.id,
        revision: form.revision,
        milestone: event,
      });
      setForm(null);
      setPreview(null);
      await refresh();
      setMessage(
        "下書きを保存しました。公開ページとGoogleカレンダーへの反映は個別に確認できます。",
      );
    });
  }

  async function localAction(entry: MilestoneEntry, action: "publish" | "remove" | "unpublish") {
    const confirmation =
      action === "publish"
        ? "この予定を年次ページに公開しますか？"
        : action === "remove"
          ? "この予定の下書きを削除しますか？ 公開版とGoogle側はまだ変更されません。"
          : "この予定の公開を取り消しますか？";
    if (!window.confirm(confirmation)) {
      return;
    }
    await run(async () => {
      await post<MilestoneEntry>(csrf, "calendar-save", {
        action,
        id: entry.id,
        revision: entry.revision,
      });
      setPreview(null);
      await refresh();
      setMessage(
        action === "publish"
          ? "公開しました。"
          : action === "remove"
            ? "下書きを削除しました。"
            : "公開を取り消しました。",
      );
    });
  }

  async function inspect() {
    await run(async () => {
      setPreview(await post<SyncPreview>(csrf, "calendar-preview", {}));
    });
  }
  async function sync(change: SyncChange, direction: Direction) {
    const target = direction === "pull" ? change.remote : change.local;
    if (
      !window.confirm(
        `${direction === "pull" ? "Portfolioの下書き" : "Googleカレンダー"}に「${target?.title ?? "予定の削除"}」を反映しますか？ 公開版は変わりません。`,
      )
    ) {
      return;
    }
    await run(async () => {
      const { id, revision, googleId, etag } = change;
      await post<MilestoneEntry>(csrf, "calendar-sync", {
        id,
        revision,
        googleId,
        etag,
        direction,
      });
      setPreview(null);
      await refresh();
      setMessage("同期しました。次の差分を確認できます。");
    });
  }

  const entries = [...(overview?.entries ?? [])].sort((a, b) =>
    (a.draft?.start ?? a.published?.start ?? "").localeCompare(
      b.draft?.start ?? b.published?.start ?? "",
    ),
  );
  return (
    <section
      id="calendar-editor"
      aria-labelledby="calendar-heading"
      className={`${panel} grid scroll-mt-24 gap-5`}
    >
      <header className="grid gap-2">
        <p className="text-xs font-medium tracking-widest text-primary">
          ANNUAL OBSERVATION / SCHEDULE
        </p>
        <h2 id="calendar-heading" className="text-xl font-semibold">
          日付付き計画・Googleカレンダー
        </h2>
        <p className="text-sm text-muted-foreground">
          日付が決まった計画を管理します。日付未定の抱負は上の年次記録で編集してください。同期するのは専用カレンダーと下書きだけです。公開は別途行います（対象の年次記録も公開されている必要があります）。
        </p>
        <p className="text-sm text-muted-foreground">
          {overview?.configured
            ? "Googleカレンダー接続設定あり"
            : overview
              ? "Googleカレンダー未接続。接続設定前も予定を作成できます。"
              : "予定を読み込み中…"}
        </p>
      </header>
      {overview && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => edit(newForm())} disabled={busy}>
            予定を追加
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void inspect()}
            disabled={busy || !overview.configured || form !== null}
          >
            同期の差分を確認
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => void run(refresh)}
            disabled={busy || form !== null}
          >
            一覧を読み直す
          </Button>
        </div>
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
      {message && (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      )}
      {form && (
        <fieldset
          disabled={busy}
          className="grid min-w-0 gap-4 rounded-xl border border-primary/40 p-4"
        >
          <legend className="px-2 font-medium text-primary">
            {form.id ? "予定を編集" : "新しい予定"}
          </legend>
          <label className="grid gap-1 text-sm">
            タイトル
            <input
              className={field}
              maxLength={milestoneLimits.title}
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <label className="grid gap-1 text-sm">
            説明
            <textarea
              className={field}
              rows={3}
              maxLength={milestoneLimits.description}
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={(e) => {
                const allDay = e.target.checked;
                update({
                  allDay,
                  start: allDay ? form.start.slice(0, 10) : form.start.slice(0, 10) + "T09:00",
                  end: allDay ? form.end.slice(0, 10) : form.end.slice(0, 10) + "T10:00",
                });
              }}
            />{" "}
            終日予定
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1 text-sm">
              {form.allDay ? "開始日" : "開始（JST）"}
              <input
                className={field}
                type={form.allDay ? "date" : "datetime-local"}
                step={form.allDay ? undefined : 1}
                value={form.start}
                onChange={(e) => update({ start: e.target.value })}
              />
            </label>
            <label className="grid min-w-0 gap-1 text-sm">
              {form.allDay ? "最終日（この日を含む）" : "終了（JST）"}
              <input
                className={field}
                type={form.allDay ? "date" : "datetime-local"}
                step={form.allDay ? undefined : 1}
                value={form.end}
                onChange={(e) => update({ end: e.target.value })}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void saveDraft()}>
              下書き保存
            </Button>
            <Button type="button" variant="outline" onClick={() => edit(null)}>
              キャンセル
            </Button>
          </div>
        </fieldset>
      )}
      {preview && (
        <section
          aria-label="同期の差分"
          className="grid gap-3 rounded-xl border border-primary/40 bg-card p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">同期差分 / {preview.changes.length}件</h3>
            <Button type="button" variant="ghost" onClick={() => setPreview(null)}>
              閉じる
            </Button>
          </div>
          {preview.skipped > 0 && (
            <p className="text-sm text-muted-foreground">
              対応対象外・別カレンダーの予定 {preview.skipped}件は変更していません。
            </p>
          )}
          {!preview.changes.length && (
            <p className="text-sm text-muted-foreground">同期する変更はありません。</p>
          )}
          {preview.changes.map((change) => (
            <article
              key={change.id ?? change.googleId}
              className="grid gap-3 rounded-lg border border-border p-3"
            >
              <p className="text-sm font-medium text-primary">
                {change.direction === "conflict"
                  ? "競合：両方に変更があります"
                  : change.direction === "pull"
                    ? "Google → Portfolio"
                    : "Portfolio → Google"}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-2">
                  <h4 className="text-xs text-muted-foreground">Portfolioの下書き</h4>
                  <EventSummary event={change.local} />
                </div>
                <div className="grid gap-2">
                  <h4 className="text-xs text-muted-foreground">Googleカレンダー</h4>
                  <EventSummary event={change.remote} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {change.direction !== "push" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || form !== null}
                    onClick={() => void sync(change, "pull")}
                  >
                    Google側を反映
                  </Button>
                )}
                {change.direction !== "pull" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || form !== null}
                    onClick={() => void sync(change, "push")}
                  >
                    Portfolio側を反映
                  </Button>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
      <div className="grid gap-3">
        {!entries.length && overview && (
          <p className="text-sm text-muted-foreground">日付付き計画はまだありません。</p>
        )}
        {entries.map((entry) => (
          <article
            key={entry.id}
            className="grid min-w-0 gap-3 rounded-xl border border-border p-4"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border border-border px-2 py-1">
                {entry.published ? "公開中" : "非公開"}
              </span>
              <span>
                {sameMilestone(entry.draft, entry.published) ? "公開版と一致" : "未公開の変更あり"}
              </span>
              {entry.connected && <span>Google紐づけ済み</span>}
            </div>
            <EventSummary event={entry.draft} />
            {!sameMilestone(entry.draft, entry.published) && entry.published && (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground">
                  現在の公開内容を確認
                </summary>
                <EventSummary event={entry.published} />
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy || form !== null}
                onClick={() => edit(fromEntry(entry))}
              >
                {entry.draft ? "編集" : "下書きを再作成"}
              </Button>
              {entry.draft && (
                <Button
                  type="button"
                  disabled={busy || form !== null || sameMilestone(entry.draft, entry.published)}
                  onClick={() => void localAction(entry, "publish")}
                >
                  公開
                </Button>
              )}
              {entry.published && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy || form !== null}
                  onClick={() => void localAction(entry, "unpublish")}
                >
                  公開を取り消す
                </Button>
              )}
              {entry.draft && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy || form !== null}
                  onClick={() => void localAction(entry, "remove")}
                >
                  下書きを削除
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
      <a href="/year" className={linkStyle}>
        公開年次記録を見る
      </a>
    </section>
  );
}
