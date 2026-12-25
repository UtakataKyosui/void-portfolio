import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { projectCategories } from "@/content/portfolio";
import {
  caseVisuals,
  validateWorkDraft,
  workFieldLabels,
  workLimits,
} from "@/lib/dashboard/work-draft";
import type { WorkDraft, WorkEntry, WorkField, WorksResult } from "@/lib/dashboard/work-draft";
import { errorMessage, field, linkStyle, panel, post } from "./client";

/** 入力欄の値。送る前に WorkDraft へ組み立てて検証する */
type Form = {
  slug: string;
  title: string;
  category: string;
  description: string;
  role: string;
  startedOn: string;
  tags: string;
  href: string;
  featured: string;
  toolSlug: string;
  toolLabel: string;
  hasCase: boolean;
  visual: string;
  completed: string;
  challenge: string;
  implementation: string;
  outcome: string;
  resourceLabel: string;
  resourceHref: string;
};

type Editing = { mode: "create" | "update"; form: Form };

export const emptyForm: Form = {
  slug: "",
  title: "",
  category: "app",
  description: "",
  role: "",
  startedOn: "",
  tags: "",
  href: "",
  featured: "",
  toolSlug: "",
  toolLabel: "",
  hasCase: false,
  visual: "plan",
  completed: "",
  challenge: "",
  implementation: "",
  outcome: "",
  resourceLabel: "",
  resourceHref: "",
};

function formOf(work: WorkEntry): Form {
  return {
    slug: work.slug,
    title: work.title,
    category: work.category,
    description: work.description,
    role: work.role,
    startedOn: work.startedOn,
    tags: work.tags.join(", "),
    href: work.href,
    featured: work.featuredOrder === null ? "" : String(work.featuredOrder),
    toolSlug: work.tool?.slug ?? "",
    toolLabel: work.tool?.label ?? "",
    hasCase: work.caseStudy !== null,
    visual: work.caseStudy?.visual ?? "plan",
    completed: work.caseStudy?.completed ?? "",
    challenge: work.caseStudy?.challenge ?? "",
    implementation: work.caseStudy?.implementation ?? "",
    outcome: work.caseStudy?.outcome ?? "",
    resourceLabel: work.caseStudy?.resource.label ?? "",
    resourceHref: work.caseStudy?.resource.href ?? "",
  };
}

/** 入力欄の値を API に送る形にする。値の検証は validateWorkDraft に任せる */
function draftOf(form: Form) {
  return {
    slug: form.slug,
    title: form.title,
    category: form.category,
    description: form.description,
    role: form.role,
    startedOn: form.startedOn,
    tags: form.tags
      .split(/[,、]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    href: form.href,
    featuredOrder: form.featured === "" ? null : Number(form.featured),
    tool: form.toolSlug === "" ? null : { slug: form.toolSlug, label: form.toolLabel },
    caseStudy: form.hasCase
      ? {
          visual: form.visual,
          completed: form.completed,
          challenge: form.challenge,
          implementation: form.implementation,
          outcome: form.outcome,
          resource: { label: form.resourceLabel, href: form.resourceHref },
        }
      : null,
  };
}

/** 補足説明を持つ欄。説明は aria-describedby で入力欄に結びつけ、読み上げられるようにする */
const hinted: ReadonlySet<keyof Form> = new Set([
  "slug",
  "startedOn",
  "href",
  "tags",
  "featured",
  "resourceHref",
]);

/** 検証で誤りがあった欄から、フォーカスを移す入力欄の名前 */
const focusTarget: Record<WorkField, keyof Form> = {
  slug: "slug",
  title: "title",
  category: "category",
  description: "description",
  role: "role",
  startedOn: "startedOn",
  tags: "tags",
  href: "href",
  tool: "toolLabel",
  caseStudy: "completed",
  featuredOrder: "featured",
};

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2 text-sm">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground">
          {hint}
        </p>
      )}
      {children}
    </div>
  );
}

export function WorkForm({
  editing,
  tools,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  editing: Editing;
  tools: WorksResult["tools"];
  busy: boolean;
  onChange: (form: Form) => void;
  onSave: (draft: WorkDraft) => void;
  onCancel: () => void;
}) {
  const prefix = useId();
  const [problem, setProblem] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { form, mode } = editing;
  const id = (name: keyof Form) => `${prefix}-${name}`;
  const describedBy = (name: keyof Form) => (hinted.has(name) ? `${id(name)}-hint` : undefined);
  const set = <K extends keyof Form>(name: K, value: Form[K]) =>
    onChange({ ...form, [name]: value });
  const input = (name: keyof Form, max: number, type = "text") => (
    <input
      id={id(name)}
      type={type}
      className={field}
      value={String(form[name])}
      maxLength={max}
      disabled={busy}
      aria-describedby={describedBy(name)}
      onChange={(event) => set(name, event.target.value)}
    />
  );
  const area = (name: keyof Form, max: number, rows = 4) => (
    <textarea
      id={id(name)}
      className={`${field} leading-relaxed`}
      rows={rows}
      value={String(form[name])}
      maxLength={max}
      disabled={busy}
      aria-describedby={describedBy(name)}
      onChange={(event) => set(name, event.target.value)}
    />
  );

  // 開いたときに見出しへ移り、どの作品を編集しているかを読み上げる
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  function submit() {
    const result = validateWorkDraft(
      draftOf(form),
      tools.map((tool) => tool.slug),
    );
    if (!result.ok) {
      setProblem(`「${workFieldLabels[result.field]}」を確認してください。`);
      document.getElementById(id(focusTarget[result.field]))?.focus();
      return;
    }
    setProblem("");
    onSave(result.draft);
  }

  return (
    <form
      className="grid gap-4 rounded-xl border border-primary/50 bg-card p-4"
      aria-labelledby={`${prefix}-heading`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h3
        id={`${prefix}-heading`}
        ref={headingRef}
        tabIndex={-1}
        className="text-lg font-semibold wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {mode === "create" ? "作品を追加" : `「${form.title}」を編集`}
      </h3>
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          id={id("slug")}
          label="slug"
          hint={
            mode === "create"
              ? "URL（/hobby/slug）になります。英小文字・数字・ハイフン。公開後は変えられません。"
              : "公開済みの URL を保つため、変えられません。"
          }
        >
          <input
            id={id("slug")}
            className={field}
            value={form.slug}
            maxLength={workLimits.slug}
            disabled={busy || mode === "update"}
            aria-describedby={describedBy("slug")}
            onChange={(event) => set("slug", event.target.value)}
          />
        </Field>
        <Field id={id("title")} label="作品名">
          {input("title", workLimits.title)}
        </Field>
        <Field id={id("category")} label="区分">
          <select
            id={id("category")}
            className={field}
            value={form.category}
            disabled={busy}
            onChange={(event) => set("category", event.target.value)}
          >
            {Object.entries(projectCategories).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={id("startedOn")}
          label="作成日"
          hint="公開リポジトリの作成日。一覧はこの新しい順です。"
        >
          {input("startedOn", 10, "date")}
        </Field>
      </div>
      <Field id={id("description")} label="紹介文">
        {area("description", workLimits.description, 3)}
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field id={id("role")} label="担当">
          {input("role", workLimits.role)}
        </Field>
        <Field id={id("href")} label="リンク" hint="リポジトリなど。https で始まる URL。">
          {input("href", workLimits.href, "url")}
        </Field>
        <Field id={id("tags")} label="タグ" hint={`カンマ区切りで${workLimits.tags}個まで。`}>
          {input("tags", workLimits.tags * (workLimits.tag + 2))}
        </Field>
        <Field
          id={id("featured")}
          label="Home の代表作"
          hint="Home に載せる順。載せないときは「載せない」。"
        >
          <select
            id={id("featured")}
            aria-describedby={describedBy("featured")}
            className={field}
            value={form.featured}
            disabled={busy}
            onChange={(event) => set("featured", event.target.value)}
          >
            <option value="">載せない</option>
            {Array.from({ length: workLimits.featured }, (_, index) => (
              <option key={index} value={String(index + 1)}>
                {index + 1}番目
              </option>
            ))}
          </select>
        </Field>
        <Field id={id("toolSlug")} label="このサイトで試せる道具">
          <select
            id={id("toolSlug")}
            className={field}
            value={form.toolSlug}
            disabled={busy}
            onChange={(event) => set("toolSlug", event.target.value)}
          >
            <option value="">なし</option>
            {tools.map((tool) => (
              <option key={tool.slug} value={tool.slug}>
                {tool.title}
              </option>
            ))}
          </select>
        </Field>
        {form.toolSlug !== "" && (
          <Field id={id("toolLabel")} label="道具へのリンクの文言">
            {input("toolLabel", workLimits.toolLabel)}
          </Field>
        )}
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          checked={form.hasCase}
          disabled={busy}
          onChange={(event) => set("hasCase", event.target.checked)}
        />
        詳細ページに「完成したもの・課題・実装・結果」を載せる
      </label>
      {form.hasCase && (
        <fieldset className="grid gap-4 rounded-lg border border-border p-3">
          <legend className="px-1 text-sm font-medium">詳細ページの欄（すべて必須）</legend>
          <Field id={id("visual")} label="図">
            <select
              id={id("visual")}
              className={field}
              value={form.visual}
              disabled={busy}
              onChange={(event) => set("visual", event.target.value)}
            >
              {Object.entries(caseVisuals).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field id={id("completed")} label="完成したもの">
            {area("completed", workLimits.caseText)}
          </Field>
          <Field id={id("challenge")} label="課題">
            {area("challenge", workLimits.caseText)}
          </Field>
          <Field id={id("implementation")} label="判断と実装">
            {area("implementation", workLimits.caseText)}
          </Field>
          <Field id={id("outcome")} label="結果">
            {area("outcome", workLimits.caseText)}
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field id={id("resourceLabel")} label="関連リンクの文言">
              {input("resourceLabel", workLimits.resourceLabel)}
            </Field>
            <Field id={id("resourceHref")} label="関連リンク" hint="https で始まる URL。">
              {input("resourceHref", workLimits.href, "url")}
            </Field>
          </div>
        </fieldset>
      )}
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="min-h-11" disabled={busy}>
          {busy ? "保存中…" : "保存"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={busy}
          onClick={onCancel}
        >
          キャンセル
        </Button>
      </div>
    </form>
  );
}

function WorkRow({
  work,
  busy,
  onEdit,
  onDelete,
}: {
  work: WorkEntry;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => Promise<boolean>;
}) {
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
    }
  }, [confirming]);

  return (
    <li className="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-4">
      <div className="grid gap-1">
        <h3 className="text-lg font-semibold wrap-anywhere">{work.title}</h3>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {projectCategories[work.category]} ・ {work.startedOn} ・ /hobby/{work.slug}
          {work.featuredOrder !== null && ` ・ 代表作 ${work.featuredOrder}番目`}
        </p>
        {work.problem && (
          <p className="text-sm text-destructive">
            保存されている値の形が合わないため、公開ページに表示されていません。編集して保存し直してください。
          </p>
        )}
      </div>
      {!work.problem && (
        <a href={`/hobby/${work.slug}`} className={`${linkStyle} justify-self-start text-sm`}>
          作品ページを開く
        </a>
      )}
      {confirming ? (
        <div
          ref={confirmRef}
          tabIndex={-1}
          className="grid gap-3 rounded-lg border border-destructive/60 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <p className="text-sm leading-relaxed wrap-anywhere">
            「{work.title}」を削除します。作品ページと記事の紐づけも消え、元に戻せません。
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                void onDelete().then((deleted) => !deleted && setConfirming(false));
              }}
            >
              {busy ? "削除中…" : "削除する"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              キャンセル
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={onEdit}
          >
            編集
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={() => setConfirming(true)}
          >
            削除
          </Button>
        </div>
      )}
    </li>
  );
}

export function WorksEditor({ csrf }: { csrf: string }) {
  const [data, setData] = useState<WorksResult | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState({ message: "", failed: false, slug: "" });

  useEffect(() => {
    let current = true;
    post<WorksResult>(csrf, "works", {})
      .then((value) => current && setData(value))
      .catch((error: unknown) => current && setLoadError(errorMessage(error)))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [csrf, attempt]);

  function reload() {
    setLoading(true);
    setLoadError("");
    setAttempt((count) => count + 1);
  }

  async function save(draft: WorkDraft) {
    if (!editing) {
      return;
    }
    setBusy(true);
    try {
      await post(csrf, "work-save", { mode: editing.mode, work: draft });
      setEditing(null);
      setResult({
        message: `「${draft.title}」を保存しました。公開ページには次に開いたときから反映されます。`,
        failed: false,
        slug: draft.slug,
      });
      reload();
    } catch (error) {
      setResult({ message: errorMessage(error), failed: true, slug: "" });
    } finally {
      setBusy(false);
    }
  }

  async function remove(work: WorkEntry) {
    setBusy(true);
    try {
      await post(csrf, "work-delete", { slug: work.slug });
      setResult({ message: `「${work.title}」を削除しました。`, failed: false, slug: "" });
      reload();
      return true;
    } catch (error) {
      setResult({ message: errorMessage(error), failed: true, slug: "" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${panel} grid gap-5`} aria-labelledby="works-editor-heading">
      <div className="grid gap-2">
        <h2 id="works-editor-heading" className="text-2xl font-semibold">
          作品の編集
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Home の代表作、/hobby
          の一覧、作品の詳細ページに載せる作品を追加・修正します。保存すると、公開ページには次に開いたときから反映されます。作品ごとの共有用画像は最大24時間前のものが表示されます。
        </p>
      </div>
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          作品を読み込んでいます…
        </p>
      )}
      {loadError && (
        <div className="grid justify-items-start gap-3">
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
          <Button type="button" variant="outline" className="min-h-11" onClick={reload}>
            再読み込み
          </Button>
        </div>
      )}
      {data && (
        <>
          {editing ? (
            <WorkForm
              key={editing.mode === "create" ? "create" : editing.form.slug}
              editing={editing}
              tools={data.tools}
              busy={busy}
              onChange={(form) => setEditing({ ...editing, form })}
              onSave={(draft) => {
                void save(draft);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <Button
              type="button"
              className="min-h-11 justify-self-start"
              disabled={busy}
              onClick={() => setEditing({ mode: "create", form: emptyForm })}
            >
              作品を追加
            </Button>
          )}
          {data.works.length === 0 ? (
            <p className="text-sm text-muted-foreground">作品はまだありません。</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {data.works.map((work) => (
                <WorkRow
                  key={work.slug}
                  work={work}
                  busy={busy || editing !== null}
                  onEdit={() => setEditing({ mode: "update", form: formOf(work) })}
                  onDelete={() => remove(work)}
                />
              ))}
            </ul>
          )}
        </>
      )}
      <p role="status" className={result.failed ? "sr-only" : "text-sm text-foreground"}>
        {result.failed ? "" : result.message}
        {!result.failed && result.slug && (
          <>
            {" "}
            <a href={`/hobby/${result.slug}`} className={linkStyle}>
              作品ページを開く
            </a>
          </>
        )}
      </p>
      {result.failed && (
        <p role="alert" className="text-sm text-destructive">
          {result.message}
        </p>
      )}
    </section>
  );
}
