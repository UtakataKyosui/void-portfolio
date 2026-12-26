import { useState } from "react";
import { ConsultationPanel } from "@/components/dashboard/consultation";
import { GithubActions } from "@/components/dashboard/github-actions";
import { NotionArticles } from "@/components/dashboard/notion-articles";
import { CalendarEditor } from "@/components/dashboard/calendar-editor";
import { YearEditor } from "@/components/dashboard/year-editor";
import { WorksEditor } from "@/components/dashboard/works-editor";
import { errorMessage, linkStyle, panel, post } from "@/components/dashboard/client";
import { Button } from "@/components/ui/button";
import type { Action } from "@/lib/dashboard/shared";
import type { Props } from "./dashboard.server";

function Workspace({
  account,
  runs,
}: Pick<Props, "runs"> & { account: NonNullable<Props["account"]> }) {
  const [draft, setDraft] = useState<Action>({
    kind: "repo",
    name: "",
    description: "",
    private: true,
  });
  const [locked, setLocked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function logout() {
    setLeaving(true);
    setProblem("");
    try {
      await post(account.csrf, "logout", {});
      window.location.replace("/dashboard");
    } catch (error) {
      setProblem(errorMessage(error));
      setLeaving(false);
    }
  }

  function takeDraft(action: Action) {
    if (locked) {
      return;
    }
    setDraft(action);
    document.getElementById("github-actions-heading")?.focus();
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <p className="wrap-anywhere text-sm text-muted-foreground">@{account.login}</p>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={leaving}
          onClick={() => {
            void logout();
          }}
        >
          {leaving ? "ログアウト中…" : "ログアウト"}
        </Button>
        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}
      </div>
      <a href="#annual-editor" className={`${linkStyle} justify-self-start`}>
        年次観測記録の編集へ
      </a>
      <a href="#calendar-editor" className={`${linkStyle} justify-self-start`}>
        日付付き計画・カレンダーへ
      </a>
      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <ConsultationPanel csrf={account.csrf} onDraft={takeDraft} actionsLocked={locked} />
        <GithubActions
          account={account}
          initialRuns={runs}
          draft={draft}
          onDraft={setDraft}
          locked={locked}
          onLocked={setLocked}
        />
      </div>
      <YearEditor csrf={account.csrf} />
      <CalendarEditor csrf={account.csrf} />
      <WorksEditor csrf={account.csrf} />
      <NotionArticles csrf={account.csrf} />
    </>
  );
}

export default function Dashboard({ account, runs, notice, loginEnabled }: Props) {
  return (
    <main className="relative z-10 mx-auto grid max-w-[1120px] gap-6 px-4 pt-12 pb-20 sm:px-6 lg:pt-16">
      <header className="grid gap-4">
        <a href="/" className={`${linkStyle} justify-self-start`}>
          ホームへ戻る
        </a>
        <h1 className="text-3xl font-semibold sm:text-5xl">開発ダッシュボード</h1>
      </header>
      {account ? (
        <Workspace account={account} runs={runs} />
      ) : (
        <section aria-labelledby="login-heading" className={`${panel} grid max-w-lg gap-4`}>
          <h2 id="login-heading" className="text-xl font-semibold">
            本人用ログイン
          </h2>
          {notice && <p className="leading-relaxed text-muted-foreground">{notice}</p>}
          {loginEnabled && (
            <form action="/api/dashboard/login" method="post">
              <Button type="submit" className="min-h-11">
                GitHub でログイン
              </Button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
