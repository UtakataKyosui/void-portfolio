import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { env } from "void/env";
import { getAchievements } from "@/lib/notion";

import { explorationIntro } from "@/content/exploration";
import { site } from "@/content/portfolio";
import { ogImageMeta } from "@/lib/og-meta";

export const revalidate = 0;

export const loader = defineHandler(async (c) => {
  c.header("Cache-Control", "no-store");
  return {
    achievements: await getAchievements({
      token: env.NOTION_TOKEN,
      databaseId: env.NOTION_ACHIEVEMENTS_DATABASE_ID,
    }),
  };
});
export type Props = InferProps<typeof loader>;

export const head = defineHead(() => ({
  title: `プロフィール・技術の探索マップ | ${site.name}`,
  meta: [
    { name: "description", content: explorationIntro },
    { property: "og:title", content: `プロフィール・技術の探索マップ | ${site.name}` },
    { property: "og:description", content: explorationIntro },
    ...ogImageMeta("/profile", "課題から広がる技術の探索マップ"),
  ],
}));
