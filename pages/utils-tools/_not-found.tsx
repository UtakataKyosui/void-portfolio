import { Link } from "@void/react";

import { Button } from "@/components/ui/button";

export default function UtilsToolNotFound() {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto grid max-w-[1120px] gap-5 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <h1 className="text-4xl font-semibold">道具が見つかりません</h1>
      <div className="flex flex-wrap gap-3">
        <Button asChild className="min-h-11">
          <Link href="/">ホームへ戻る</Link>
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <Link href="/works">趣味の開発一覧へ</Link>
        </Button>
      </div>
    </main>
  );
}
