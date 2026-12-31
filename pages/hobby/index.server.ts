import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { ogImageMeta } from "@/lib/og-meta";
import { previewWorks } from "@/content/new-year-preview-data";

export type Props = InferProps<typeof loader>;

// 作品は D1 から作成日の新しい順に読む。区分での絞り込みは画面側で行う
export const loader = defineHandler(async () => ({ works: previewWorks }));

export const head = defineHead(() => ({
  title: `趣味の個人開発 | ${site.name}`,
  meta: [
    {
      name: "description",
      content: "趣味で作っているアプリ、ライブラリ、開発ツールの一覧。",
    },
    ...ogImageMeta("/hobby", `「趣味の個人開発」と${site.name}のエンブレム`),
  ],
}));
