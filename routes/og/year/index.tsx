import { defineHandler } from "void";
import { ogCardResponse } from "@/lib/og-card";

export const GET = defineHandler(() =>
  ogCardResponse({
    label: "ANNUAL LOG",
    title: "年次観測記録",
    description: "一年ごとの活動と、これから取り組みたいこと。",
  }),
);
