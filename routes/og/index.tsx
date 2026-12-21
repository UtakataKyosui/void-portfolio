import { defineHandler } from "void";

import { site } from "@/content/portfolio";
import { ogCardResponse } from "@/lib/og-card";

// ホーム（/）の OGP 画像
export const GET = defineHandler(() =>
  ogCardResponse({
    label: site.brand,
    title: site.name,
    description: `${site.role}。${site.intro}`,
  }),
);
