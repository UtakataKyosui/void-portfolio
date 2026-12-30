import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  YearAchievement,
  YearChecklistItem,
  YearPlan,
  YearRecord,
} from "@/content/year-records";
import { emptyYear, validYear, validateYear, yearLimits } from "@/lib/dashboard/year-draft";
import type { AnnualEntry, AnnualResult } from "@/lib/dashboard/year-draft";
import { checklistProgress, yearHeading, yearStatus } from "@/lib/year-record";
import { errorMessage, field, linkStyle, panel, post } from "./client";

type Editing = {
  draft: YearRecord;
  revision: number | null;
  published: boolean;
  hasChanges: boolean;
};
type Mode = "draft" | "publish" | "unpublish";

function TextField({
  label,
  value,
  onChange,
  max,
  multiline = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  multiline?: boolean;
  type?: string;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-medium">
      {label}
      {multiline ? (
        <textarea
          className={`${field} resize-y`}
          rows={4}
          maxLength={max}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className={field}
          type={type}
          maxLength={max}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </label>
  );
}

function ChecklistEditor({
  items,
  onChange,
}: {
  items: ReadonlyArray<YearChecklistItem>;
  onChange: (items: ReadonlyArray<YearChecklistItem>) => void;
}) {
  const { completed, total } = checklistProgress(items);
  function updateItem(index: number, patch: Partial<YearChecklistItem>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  return (
    <fieldset className="grid min-w-0 gap-3 rounded-lg border border-border p-3 sm:p-4">
      <legend className="px-2 text-sm font-medium">達成チェックリスト</legend>
      <p className="text-sm text-muted-foreground">
        {completed} / {total} 件完了。チェック状態も下書き保存・公開の対象になります。
      </p>
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          目標を達成するための具体的な項目を追加してください。
        </p>
      )}
      {items.map((item, index) => (
        <div
          key={index}
          className="grid min-w-0 gap-2 rounded-lg bg-secondary/30 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        >
          <TextField
            label={`チェック項目 ${index + 1}`}
            value={item.title}
            max={yearLimits.title}
            onChange={(title) => updateItem(index, { title })}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={item.completed}
                onChange={(event) => updateItem(index, { completed: event.target.checked })}
                aria-label={`チェック項目 ${index + 1} を完了にする`}
                className="size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              完了
            </label>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              aria-label={`チェック項目 ${index + 1} を削除`}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              削除
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="min-h-11 justify-self-start"
        disabled={total >= yearLimits.checklistItems}
        onClick={() => onChange([...items, { title: "", completed: false }])}
      >
        チェック項目を追加
      </Button>
    </fieldset>
  );
}

export function YearEditor({ csrf }: { csrf: string }) {
  const [entries, setEntries] = useState<Array<AnnualEntry>>([]);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saved, setSaved] = useState("");
  const [newYear, setNewYear] = useState("");
  const [busy, setBusy] = useState(true);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<Mode | null>(null);
  const [loaded, setLoaded] = useState(false);
  const dirty = editing !== null && JSON.stringify(editing.draft) !== saved;

  useEffect(() => {
    let active = true;
    post<AnnualResult>(csrf, "years", {})
      .then((result) => {
        if (active) {
          setEntries(result.entries);
          setLoaded(true);
          const first = result.entries[0];
          if (first) {
            setEditing(first);
            setSaved(JSON.stringify(first.draft));
          }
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

  useEffect(() => {
    if (!dirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function choose(next: Editing) {
    if (dirty && !window.confirm("保存していない変更を破棄しますか？")) {
      return;
    }
    setEditing(next);
    setSaved(JSON.stringify(next.draft));
    setConfirm(null);
    setProblem("");
    setNotice("");
  }

  function createYear() {
    const year = Number(newYear);
    if (
      !/^\d{4}$/.test(newYear) ||
      !validYear(year) ||
      entries.some((entry) => entry.draft.year === year)
    ) {
      setProblem("未登録の年を4桁で入力してください。");
      return;
    }
    choose({ draft: emptyYear(year), revision: null, published: false, hasChanges: true });
  }

  function update(value: Partial<YearRecord>) {
    setEditing((previous) =>
      previous ? { ...previous, draft: { ...previous.draft, ...value } } : null,
    );
    setConfirm(null);
    setNotice("");
  }

  async function refresh() {
    if (dirty && !window.confirm("保存していない変更を破棄して読み直しますか？")) {
      return;
    }
    setBusy(true);
    setProblem("");
    setNotice("");
    setConfirm(null);
    try {
      const result = await post<AnnualResult>(csrf, "years", {});
      setEntries(result.entries);
      setLoaded(true);
      setEditing(null);
      setSaved("");
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function save(mode: Mode) {
    if (!editing || busy) {
      return;
    }
    if (mode !== "unpublish") {
      const validation = validateYear(editing.draft, mode === "publish");
      if (!validation.ok) {
        setProblem(validation.problem);
        setConfirm(null);
        return;
      }
    }
    setBusy(true);
    setProblem("");
    setNotice("");
    setConfirm(null);
    try {
      const result = await post<AnnualEntry>(csrf, "year-save", {
        mode,
        revision: editing.revision,
        year: editing.draft.year,
        draft: editing.draft,
      });
      setEntries((previous) =>
        [...previous.filter((entry) => entry.draft.year !== result.draft.year), result].sort(
          (a, b) => b.draft.year - a.draft.year,
        ),
      );
      // 非公開への切り替えは編集中の未保存原稿を消さない。
      setEditing(mode === "unpublish" ? { ...result, draft: editing.draft } : result);
      setSaved(JSON.stringify(result.draft));
      setNotice(
        mode === "draft"
          ? "下書きを保存しました。公開内容は変わりません。"
          : mode === "publish"
            ? "公開しました。"
            : "非公開にしました。保存済みの下書きは残っています。",
      );
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const draft = editing?.draft;
  function planAt(index: number, value: Partial<YearPlan>) {
    if (draft) {
      update({ plans: draft.plans.map((plan, i) => (i === index ? { ...plan, ...value } : plan)) });
    }
  }
  function activityAt(index: number, value: Partial<YearAchievement>) {
    if (draft) {
      update({
        achievements: draft.achievements.map((activity, i) =>
          i === index ? { ...activity, ...value } : activity,
        ),
      });
    }
  }
  return (
    <section
      aria-labelledby="year-editor-heading"
      className={`${panel} grid scroll-mt-24 gap-5`}
      id="annual-editor"
    >
      <header className="grid gap-2">
        <p className="text-xs font-medium tracking-widest text-primary">
          ANNUAL OBSERVATION / CONTROL
        </p>
        <h2 id="year-editor-heading" className="text-xl font-semibold">
          年次観測記録の編集
        </h2>
        <p className="text-sm text-muted-foreground">
          年ごとの抱負、目標と達成チェックリスト、活動記録を編集します。下書きは本人だけが閲覧でき、公開するとサイトに反映されます。
        </p>
      </header>
      <div className="flex flex-wrap items-end gap-3">
        {entries.map((entry) => (
          <Button
            key={entry.draft.year}
            type="button"
            variant={draft?.year === entry.draft.year ? "default" : "outline"}
            className="min-h-11"
            disabled={busy}
            onClick={() => choose(entry)}
          >
            {entry.draft.year} /{" "}
            {entry.published ? (entry.hasChanges ? "公開・下書きあり" : "公開中") : "下書き"}
          </Button>
        ))}
        <Button type="button" variant="ghost" disabled={busy} onClick={() => void refresh()}>
          一覧を読み直す
        </Button>
      </div>
      {loaded && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">
            追加する年
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="2028"
              value={newYear}
              onChange={(event) => setNewYear(event.target.value)}
              className={`${field} max-w-32`}
              disabled={busy}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={createYear}
          >
            新しい年を作成
          </Button>
        </div>
      )}
      {busy && (
        <p role="status" className="text-sm text-muted-foreground">
          処理中…
        </p>
      )}
      {draft && editing && (
        <fieldset disabled={busy} className="grid min-w-0 gap-6 border-t border-border pt-5">
          <legend className="text-lg font-semibold">
            {yearHeading(draft.year, yearStatus(draft.year))}
          </legend>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full border border-primary/40 px-3 py-1 text-primary">
              {editing.published ? "公開中" : "非公開"}
            </span>
            <span className="text-muted-foreground">
              {dirty
                ? "未保存の変更あり"
                : editing.hasChanges
                  ? "公開されていない原稿"
                  : "公開済み原稿と一致"}
            </span>
            {editing.published && (
              <a
                className={linkStyle}
                href={`/year/${draft.year}`}
                target="_blank"
                rel="noreferrer"
              >
                公開ページを見る
              </a>
            )}
          </div>
          <div className="sticky top-16 z-20 grid gap-3 rounded-xl border border-border bg-abyss p-3 sm:top-20">
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => void save("draft")}
              >
                下書き保存
              </Button>
              <Button type="button" className="min-h-11" onClick={() => setConfirm("publish")}>
                公開する
              </Button>
              {editing.published && (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11"
                  onClick={() => setConfirm("unpublish")}
                >
                  非公開にする
                </Button>
              )}
            </div>
            {confirm && (
              <div className="grid gap-3 rounded-xl border border-primary/40 bg-card p-4">
                <p>
                  {confirm === "publish"
                    ? `${draft.year}年の現在の入力内容を公開します。サイト訪問者が閲覧できるようになります。`
                    : `${draft.year}年の公開ページを非公開にします。下書きは残ります。`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => void save(confirm)}>
                    {confirm === "publish" ? "確認して公開" : "確認して非公開"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setConfirm(null)}>
                    キャンセル
                  </Button>
                </div>
              </div>
            )}
            {problem && (
              <p role="alert" className="text-sm text-destructive">
                {problem}
              </p>
            )}
            {notice && (
              <p role="status" className="text-sm text-primary">
                {notice}
              </p>
            )}
          </div>
          <div className="grid gap-4">
            <TextField
              label="年間テーマ"
              value={draft.theme}
              max={yearLimits.title}
              onChange={(theme) => update({ theme })}
            />
            <TextField
              label="紹介文・抱負"
              value={draft.introduction}
              max={yearLimits.description}
              multiline
              onChange={(introduction) => update({ introduction })}
            />
            <TextField
              label="一年の振り返り（過去年に表示）"
              value={draft.summary}
              max={yearLimits.summary}
              multiline
              onChange={(summary) => update({ summary })}
            />
          </div>
          <section aria-label="目標" className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">目標 / {draft.plans.length}件</h3>
              <Button
                type="button"
                variant="outline"
                disabled={draft.plans.length >= yearLimits.items}
                onClick={() =>
                  update({ plans: [...draft.plans, { period: "", title: "", description: "" }] })
                }
              >
                目標を追加
              </Button>
            </div>
            {draft.plans.map((plan, index) => (
              <fieldset
                key={index}
                className="grid min-w-0 gap-3 rounded-xl border border-border p-4"
              >
                <legend className="px-2 text-sm font-medium text-primary">目標 {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                  <TextField
                    label="時期の目安"
                    value={plan.period}
                    max={yearLimits.short}
                    onChange={(period) => planAt(index, { period })}
                  />
                  <TextField
                    label="タイトル"
                    value={plan.title}
                    max={yearLimits.title}
                    onChange={(title) => planAt(index, { title })}
                  />
                </div>
                <TextField
                  label="内容"
                  value={plan.description}
                  max={yearLimits.description}
                  multiline
                  onChange={(description) => planAt(index, { description })}
                />
                <TextField
                  label="関連リンク（任意）"
                  value={plan.href ?? ""}
                  max={yearLimits.href}
                  onChange={(href) => planAt(index, { href })}
                />
                <ChecklistEditor
                  items={plan.checklist ?? []}
                  onChange={(checklist) => planAt(index, { checklist })}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={index === 0}
                    onClick={() => {
                      const plans = [...draft.plans];
                      plans.splice(index - 1, 2, plan, plans[index - 1]);
                      update({ plans });
                    }}
                  >
                    上へ移動
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => update({ plans: draft.plans.filter((_, i) => i !== index) })}
                  >
                    この目標を削除
                  </Button>
                </div>
              </fieldset>
            ))}
          </section>
          <section aria-label="活動記録" className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">活動記録 / {draft.achievements.length}件</h3>
              <Button
                type="button"
                variant="outline"
                disabled={draft.achievements.length >= yearLimits.items}
                onClick={() =>
                  update({
                    achievements: [
                      ...draft.achievements,
                      {
                        date: `${draft.year}-01-01`,
                        category: "",
                        title: "",
                        description: "",
                        link: { label: "", href: "" },
                      },
                    ],
                  })
                }
              >
                活動を追加
              </Button>
            </div>
            {draft.achievements.map((activity, index) => (
              <fieldset
                key={index}
                className="grid min-w-0 gap-3 rounded-xl border border-border p-4"
              >
                <legend className="px-2 text-sm font-medium text-primary">活動 {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    label="記録日"
                    type="date"
                    value={activity.date}
                    max={10}
                    onChange={(date) => activityAt(index, { date })}
                  />
                  <TextField
                    label="分類"
                    value={activity.category}
                    max={yearLimits.short}
                    onChange={(category) => activityAt(index, { category })}
                  />
                </div>
                <TextField
                  label="タイトル"
                  value={activity.title}
                  max={yearLimits.title}
                  onChange={(title) => activityAt(index, { title })}
                />
                <TextField
                  label="活動内容"
                  value={activity.description}
                  max={yearLimits.description}
                  multiline
                  onChange={(description) => activityAt(index, { description })}
                />
                <TextField
                  label="公開資料のリンク文言"
                  value={activity.link.label}
                  max={yearLimits.short}
                  onChange={(label) => activityAt(index, { link: { ...activity.link, label } })}
                />
                <TextField
                  label="公開資料のURL"
                  value={activity.link.href}
                  max={yearLimits.href}
                  onChange={(href) => activityAt(index, { link: { ...activity.link, href } })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="justify-self-start"
                  onClick={() =>
                    update({ achievements: draft.achievements.filter((_, i) => i !== index) })
                  }
                >
                  この活動を削除
                </Button>
              </fieldset>
            ))}
          </section>
        </fieldset>
      )}
      {!draft && problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      {!draft && notice && (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      )}
    </section>
  );
}
