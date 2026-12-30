import { LinkButton } from "@utakata-ui/react";

export default function YearNotFound() {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto grid max-w-[1120px] gap-5 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <h1 className="text-4xl font-semibold">年次記録が見つかりません</h1>
      <p className="text-muted-foreground">この年の記録はまだ公開していません。</p>
      <div className="flex flex-wrap gap-3">
        <LinkButton className="min-h-11" href="/year">
          年次記録の一覧へ
        </LinkButton>
        <LinkButton variant="outline" className="min-h-11" href="/">
          ホームへ戻る
        </LinkButton>
      </div>
    </main>
  );
}
