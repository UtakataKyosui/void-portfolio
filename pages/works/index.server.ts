import { defineHead } from "void";

import { site } from "@/content/portfolio";

export const head = defineHead(() => ({
  title: `作品一覧 | ${site.name}`,
  meta: [{ name: "description", content: "公開しているライブラリ、アプリ、開発ツールの一覧。" }],
}));
