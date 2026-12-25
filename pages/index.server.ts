import { defineHandler } from "void";
import type { InferProps } from "void";
import { env } from "void/env";

import { getAchievements } from "@/lib/notion";
import { workStore } from "@/lib/works";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const [achievements, selectedWorks] = await Promise.all([
    getAchievements({
      token: env.NOTION_TOKEN,
      databaseId: env.NOTION_ACHIEVEMENTS_DATABASE_ID,
    }),
    workStore(c.env).featured(),
  ]);
  return { achievements, selectedWorks };
});
