import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { linkedPage } from "@/lib/dashboard/shared";
import type { ArticleOption, ArticlesResult, ArticleWork } from "@/lib/dashboard/shared";
import { ApiError, errorMessage, field, linkStyle, panel, post } from "./client";

type Pending = { slug: string; page: ArticleOption };

function WorkRow({
  work,
  pages,
  csrf,
  busy,
  onSaved,
  onRemoved,
  onResult,
  onBusy,
}: {
  work: ArticleWork;
  pages: Array<ArticleOption>;
  csrf: string;
  busy: boolean;
  onSaved: (slug: string, pageId: string) => void;
  onRemoved: (slug: string) => void;
  onResult: (message: string, failed: boolean) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [choice, setChoice] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const current = linkedPage(work, pages);
  const selectId = `article-select-${work.slug}`;

  useEffect(() => {
    if (pending) {
      confirmRef.current?.focus();
    }
  }, [pending]);

  async function run(task: () => Promise<string>) {
    onBusy(true);
    try {
      onResult(await task(), false);
    } catch (error) {
      onResult(errorMessage(error), true);
    } finally {
      onBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      if (!pending) {
        throw new ApiError("article_input");
      }
      await post(csrf, "article-link", { slug: pending.slug, pageId: pending.page.id });
      onSaved(pending.slug, pending.page.id);
      setPending(null);
      setChoice("");
      return `「${work.title}」に「${pending.page.title}」を紐づけました。`;
    });

  const remove = () =>
    run(async () => {
      await post(csrf, "article-unlink", { slug: work.slug });
      onRemoved(work.slug);
      return `「${work.title}」の紐づけを解除しました。`;
    });

  return (
    <li className="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-4">
      <h3 className="text-lg font-semibold wrap-anywhere">{work.title}</h3>
      <p className="text-sm leading-relaxed wrap-anywhere text-muted-foreground">
        {work.pageId === null
          ? "紐づけ: 未設定"
          : current
            ? `紐づけ: ${current.title}${current.published ? "" : "（未公開）"}`
            : "紐づけ: 一覧にないページ（取得できる先頭の100件に含まれていません）"}
      </p>
      {work.pageId !== null && (current?.published ?? true) && (
        <a href={`/hobby/${work.slug}/article`} className={`${linkStyle} text-sm`}>
          記事ページを開く
        </a>
      )}
      <label className="grid gap-2 text-sm" htmlFor={selectId}>
        紐づける Notion ページ
        <select
          id={selectId}
          className={field}
          value={choice}
          disabled={busy || pending !== null}
          onChange={(event) => setChoice(event.target.value)}
        >
          <option value="">選択してください</option>
          {pages.map((page) => (
            <option key={page.id} value={page.id}>
              {page.title}
              {page.published ? "" : "（未公開）"}
            </option>
          ))}
        </select>
      </label>
      {pending ? (
        <div
          ref={confirmRef}
          tabIndex={-1}
          className="grid gap-3 rounded-lg border border-primary/50 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <p className="text-sm leading-relaxed wrap-anywhere">
            「{work.title}」に、Notion ページ「{pending.page.title}」を紐づけます。
            {!pending.page.published &&
              "このページは未公開です。Notion で「公開」をオンにしないと保存できません。"}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                void save();
              }}
            >
              {busy ? "保存中…" : "確認して保存"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                setPending(null);
                document.getElementById(selectId)?.focus();
              }}
            >
              キャンセル
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            className="min-h-11"
            disabled={busy || !choice}
            onClick={() => {
              const page = pages.find((item) => item.id === choice);
              if (page) {
                setPending({ slug: work.slug, page });
              }
            }}
          >
            紐づけを確認
          </Button>
          {work.pageId !== null && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                void remove();
              }}
            >
              解除
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

export function NotionArticles({ csrf }: { csrf: string }) {
  const [data, setData] = useState<ArticlesResult | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState({ message: "", failed: false });

  useEffect(() => {
    let current = true;
    post<ArticlesResult>(csrf, "articles", {})
      .then((value) => current && setData(value))
      .catch((error: unknown) => current && setLoadError(errorMessage(error)))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [csrf, attempt]);

  function setLink(slug: string, pageId: string | null) {
    setData((current) =>
      current
        ? {
            ...current,
            works: current.works.map((work) => (work.slug === slug ? { ...work, pageId } : work)),
          }
        : current,
    );
  }

  return (
    <section className={`${panel} grid gap-5`} aria-labelledby="article-links-heading">
      <div className="grid gap-2">
        <h2 id="article-links-heading" className="text-2xl font-semibold">
          記事の紐づけ
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          作品ごとに、Notion の記事ページを1つ選びます。「公開」がオンのページだけが
          /hobby/作品名/article
          に表示され、変更の反映には最大5分かかります。ページ一覧は1分間保持します。
        </p>
      </div>
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Notion のページ一覧を読み込んでいます…
        </p>
      )}
      {loadError && (
        <div className="grid justify-items-start gap-3">
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setLoading(true);
              setLoadError("");
              setAttempt((count) => count + 1);
            }}
          >
            再読み込み
          </Button>
        </div>
      )}
      {data && (
        <>
          {data.pages.length === 0 && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              データベースにページがありません。Notion
              にページを作り、インテグレーションに共有してから再読み込みしてください。
            </p>
          )}
          {data.truncated && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              ページが多いため、更新の新しい先頭100件だけを表示しています。
            </p>
          )}
          <ul className="grid gap-4 md:grid-cols-2">
            {data.works.map((work) => (
              <WorkRow
                key={work.slug}
                work={work}
                pages={data.pages}
                csrf={csrf}
                busy={busy}
                onBusy={setBusy}
                onSaved={setLink}
                onRemoved={(slug) => setLink(slug, null)}
                onResult={(message, failed) => setResult({ message, failed })}
              />
            ))}
          </ul>
        </>
      )}
      <p role="status" className={result.failed ? "sr-only" : "text-sm text-foreground"}>
        {result.failed ? "" : result.message}
      </p>
      {result.failed && (
        <p role="alert" className="text-sm text-destructive">
          {result.message}
        </p>
      )}
    </section>
  );
}
