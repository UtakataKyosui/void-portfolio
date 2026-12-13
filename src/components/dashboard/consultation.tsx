import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { limits } from "@/lib/dashboard/shared";
import type { Action, Choice, Consultation, Message } from "@/lib/dashboard/shared";
import { errorMessage, field, linkStyle, panel, post } from "./client";

type Turn = { id: number; message: string; result: Consultation };

const choices: Array<{ key: Choice; label: string }> = [
  { key: "use", label: "既存 OSS を利用" },
  { key: "fork", label: "Fork" },
  { key: "new", label: "新規開発" },
];

function recentMessages(turns: Array<Turn>) {
  const messages: Array<Message> = [];
  let chars = 0;
  for (const { message, result } of [...turns].reverse()) {
    chars += message.length + result.reply.length;
    if (chars > limits.historyChars) {
      break;
    }
    messages.unshift(
      { role: "user", content: message },
      { role: "assistant", content: result.reply },
    );
  }
  return messages;
}

function Advice({
  result,
  onDraft,
  actionsLocked,
}: {
  result: Consultation;
  onDraft: (action: Action) => void;
  actionsLocked: boolean;
}) {
  const [choice, setChoice] = useState<Choice | null>(null);
  return (
    <div className="grid gap-5">
      <p className="whitespace-pre-wrap wrap-anywhere leading-relaxed">{result.reply}</p>
      {result.search === "empty" ? (
        <p className="text-sm text-muted-foreground">
          この検索語に該当する公開リポジトリは見つかりませんでした。
        </p>
      ) : (
        <div className="grid gap-3">
          <h3 className="text-lg font-semibold">公開リポジトリ候補</h3>
          <ul className="grid gap-3">
            {result.candidates.map((candidate) => (
              <li
                key={candidate.repository}
                className="grid gap-3 rounded-xl border border-border bg-card p-4"
              >
                <a href={candidate.url} target="_blank" rel="noreferrer" className={linkStyle}>
                  {candidate.repository}
                </a>
                <dl className="grid gap-2 text-sm leading-relaxed">
                  <div className="flex flex-wrap gap-x-2">
                    <dt>ライセンス</dt>
                    <dd className="text-muted-foreground">{candidate.license ?? "不明"}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt>最終更新日</dt>
                    <dd className="text-muted-foreground">{candidate.updated ?? "不明"}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">適合点</dt>
                    <dd className="wrap-anywhere text-muted-foreground">{candidate.fit}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">不足点・要確認点</dt>
                    <dd className="wrap-anywhere text-muted-foreground">{candidate.gap}</dd>
                  </div>
                </dl>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 justify-self-start"
                  disabled={actionsLocked}
                  onClick={() => {
                    setChoice("fork");
                    onDraft({ kind: "fork", source: candidate.repository });
                  }}
                >
                  このリポジトリを Fork 案に使う
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-3">
        <h3 className="text-lg font-semibold">進め方を選ぶ</h3>
        <ul className="grid gap-3">
          {choices.map(({ key, label }) => (
            <li className="rounded-xl border border-border bg-card p-4" key={key}>
              <p className="font-medium">{label}</p>
              <dl className="my-3 grid gap-2 text-sm leading-relaxed">
                <div>
                  <dt>利点</dt>
                  <dd className="wrap-anywhere text-muted-foreground">
                    {result.comparison[key].benefit}
                  </dd>
                </div>
                <div>
                  <dt>負担</dt>
                  <dd className="wrap-anywhere text-muted-foreground">
                    {result.comparison[key].cost}
                  </dd>
                </div>
              </dl>
              <Button
                type="button"
                variant={choice === key ? "default" : "outline"}
                aria-pressed={choice === key}
                className="min-h-11"
                disabled={key !== "use" && actionsLocked}
                onClick={() => {
                  setChoice(key);
                  if (key === "new") {
                    onDraft({ kind: "repo", name: "", description: "", private: true });
                  }
                  if (key === "fork") {
                    onDraft({ kind: "fork", source: "" });
                  }
                }}
              >
                {label}を選ぶ
              </Button>
            </li>
          ))}
        </ul>
        {choice === "use" && (
          <p role="status" className="text-sm text-muted-foreground">
            候補のリンクから利用方法を確認できます。
          </p>
        )}
      </div>
      {result.draft && (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 justify-self-start"
          disabled={actionsLocked}
          onClick={() => {
            if (result.draft) {
              onDraft(result.draft);
            }
          }}
        >
          相談で作った操作案を編集
        </Button>
      )}
    </div>
  );
}

export function ConsultationPanel({
  csrf,
  onDraft,
  actionsLocked,
}: {
  csrf: string;
  onDraft: (action: Action) => void;
  actionsLocked: boolean;
}) {
  const [turns, setTurns] = useState<Array<Turn>>([]);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const newestReply = useRef<HTMLLIElement>(null);

  useEffect(() => {
    newestReply.current?.focus();
  }, [turns]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !approved || !message.trim() || !query.trim()) {
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      const result = await post<Consultation>(csrf, "chat", {
        message,
        query,
        approved,
        history: recentMessages(turns),
      });
      setTurns((current) =>
        [...current, { id: (current.at(-1)?.id ?? 0) + 1, message, result }].slice(
          -limits.history / 2,
        ),
      );
      setMessage("");
      setQuery("");
      setApproved(false);
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panel} aria-labelledby="consultation-heading">
      <h2 id="consultation-heading" className="text-2xl font-semibold">
        開発相談
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Gemma 4 と日本語で相談できます。会話は最大6往復を画面内に保持し、再読み込みすると消えます。
      </p>
      <ol className="mt-5 grid gap-6" aria-label="相談履歴">
        {turns.map(({ id, message, result }, index) => (
          <li
            key={id}
            tabIndex={-1}
            ref={index === turns.length - 1 ? newestReply : undefined}
            className="min-w-0 space-y-4 border-b border-border pb-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <p className="whitespace-pre-wrap wrap-anywhere rounded-xl bg-secondary p-4">
              {message}
            </p>
            <Advice result={result} onDraft={onDraft} actionsLocked={actionsLocked} />
          </li>
        ))}
      </ol>
      <form
        onSubmit={(event) => {
          void send(event);
        }}
        className="mt-5 grid gap-4"
      >
        <label className="grid gap-2" htmlFor="idea">
          {turns.length ? "続けて相談する" : "作りたいもの"}
          <textarea
            id="idea"
            className={`${field} min-h-28 resize-y`}
            value={message}
            required
            maxLength={limits.message}
            disabled={busy}
            onChange={(event) => {
              setMessage(event.target.value);
              setApproved(false);
            }}
          />
        </label>
        <label className="grid gap-2" htmlFor="github-query">
          GitHub の検索語
          <input
            id="github-query"
            className={field}
            value={query}
            required
            maxLength={limits.query}
            disabled={busy}
            aria-describedby="query-help"
            onChange={(event) => {
              setQuery(event.target.value);
              setApproved(false);
            }}
          />
        </label>
        <p id="query-help" className="text-sm leading-relaxed text-muted-foreground">
          GitHub に送るのはこの検索語だけです。送信前に内容を確認し、機密情報を除いてください。
        </p>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            checked={approved}
            disabled={busy}
            onChange={(event) => setApproved(event.target.checked)}
          />
          この検索語で公開リポジトリを検索する
        </label>
        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}
        <p role="status" className="sr-only">
          {busy
            ? "検索と相談の回答を処理しています。"
            : turns.length
              ? "相談の回答を表示しました。"
              : ""}
        </p>
        <Button
          type="submit"
          className="min-h-11 justify-self-start"
          disabled={busy || !approved || !query.trim() || !message.trim()}
        >
          {busy ? "検索・回答を処理中…" : problem ? "検索と相談を再試行" : "検索して相談する"}
        </Button>
      </form>
    </section>
  );
}
