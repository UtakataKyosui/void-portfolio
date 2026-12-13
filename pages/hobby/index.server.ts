import { defineHead } from "void";

import { site } from "@/content/portfolio";

export const head = defineHead(() => ({
  title: `趣味の個人開発 | ${site.name}`,
  meta: [
    {
      name: "description",
      content: "趣味で作っているアプリ、ライブラリ、開発ツールの一覧。",
    },
  ],
}));
