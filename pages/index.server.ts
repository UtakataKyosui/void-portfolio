import { defineHandler } from "void";
import type { InferProps } from "void";
import { env } from "void/env";

import { getAchievements } from "@/lib/notion";
import { featuredOrEmpty } from "@/lib/works";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const [achievements, selectedWorks] = await Promise.all([
    getAchievements({
      token: env.NOTION_TOKEN,
      databaseId: env.NOTION_ACHIEVEMENTS_DATABASE_ID,
    }),
    // D1 を読めなくても、代表作の欄を空にして Home を表示する
    featuredOrEmpty(c.env),
  ]);
  return { achievements, selectedWorks };
});
