import { Link } from "@void/react";

import { LinkButton } from "@utakata-ui/react";

export default function UtilsToolNotFound() {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto grid max-w-[1120px] gap-5 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <h1 className="text-4xl font-semibold">道具が見つかりません</h1>
      <div className="flex flex-wrap gap-3">
        <LinkButton className="min-h-11" href="/" render={<Link href="/" />}>
          ホームへ戻る
        </LinkButton>
        <LinkButton
          variant="outline"
          className="min-h-11"
          href="/hobby"
          render={<Link href="/hobby" />}
        >
          趣味の開発一覧へ
        </LinkButton>
      </div>
    </main>
  );
}
