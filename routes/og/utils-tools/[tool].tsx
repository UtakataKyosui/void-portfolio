import { defineHandler } from "void";

import { findUtilsTool } from "@/content/utils-tools";
import { ogCardResponse } from "@/lib/og-card";

// ブラウザで使える道具（/utils-tools/<tool>）の OGP 画像
export const GET = defineHandler((c) => {
  const tool = findUtilsTool(c.req.param("tool") ?? "");
  if (!tool) {
    return c.notFound();
  }
  return ogCardResponse({ label: "TOOL", title: tool.title, description: tool.description });
});
