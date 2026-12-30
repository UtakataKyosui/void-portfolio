import { defineHead } from "void";

import { explorationIntro } from "@/content/exploration";
import { site } from "@/content/portfolio";
import { ogImageMeta } from "@/lib/og-meta";

export const head = defineHead(() => ({
  title: `プロフィール・技術の探索マップ | ${site.name}`,
  meta: [
    { name: "description", content: explorationIntro },
    { property: "og:title", content: `プロフィール・技術の探索マップ | ${site.name}` },
    { property: "og:description", content: explorationIntro },
    ...ogImageMeta("/profile", "課題から広がる技術の探索マップ"),
  ],
}));
