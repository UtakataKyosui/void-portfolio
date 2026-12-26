import { Button } from "@/components/ui/button";

export default function YearNotFound() {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto grid max-w-[1120px] gap-5 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <h1 className="text-4xl font-semibold">年次記録が見つかりません</h1>
      <p className="text-muted-foreground">この年の記録はまだ公開していません。</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild className="min-h-11">
          <a href="/year">年次記録の一覧へ</a>
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <a href="/">ホームへ戻る</a>
        </Button>
      </div>
    </main>
  );
}
