import { defineHandler } from "void";
import type { InferProps } from "void";
import { env } from "void/env";

import { getAchievements } from "@/lib/notion";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => {
  const achievements = await getAchievements({
    token: env.NOTION_TOKEN,
    databaseId: env.NOTION_ACHIEVEMENTS_DATABASE_ID,
  });
  return { achievements };
});
