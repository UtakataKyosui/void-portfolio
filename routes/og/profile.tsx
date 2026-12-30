import { defineHandler } from "void";

import { ogCardResponse } from "@/lib/og-card";

export const GET = defineHandler(() =>
  ogCardResponse({
    label: "EXPLORATION MAP",
    title: "技術の探索マップ",
    description: "課題を起点に、取り組みと作品、これからの方向性をたどる。",
  }),
);
