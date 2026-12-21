import { defineHead } from "void";

import { site } from "@/content/portfolio";
import { ogImageMeta } from "@/lib/og-meta";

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
