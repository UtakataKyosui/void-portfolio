import { defineHandler } from "void";

import { ogCardResponse } from "@/lib/og-card";

// 作品一覧（/hobby）の OGP 画像。説明文は pages/hobby/index.server.ts と同じ
export const GET = defineHandler(() =>
  ogCardResponse({
    label: "HOBBY",
    title: "趣味の個人開発",
    description: "趣味で作っているアプリ、ライブラリ、開発ツールの一覧。",
  }),
);
