import { defineHandler } from "void";
import type { InferProps } from "void";
import { env } from "void/env";

import { withRelated } from "@/lib/achievement-related";
import { relatedSources } from "@/lib/article-sources";
import { getAchievements } from "@/lib/notion";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const sources = await getAchievements({
    token: env.NOTION_TOKEN,
    databaseId: env.NOTION_ACHIEVEMENTS_DATABASE_ID,
  });
  const achievements = await withRelated(sources, relatedSources(c.env));
  return { achievements };
});
