import { defineHandler } from "void";

import { projectCategories } from "@/content/portfolio";
import { ogCardResponse } from "@/lib/og-card";
import { workStore } from "@/lib/works";

// 作品詳細（/hobby/<slug>）の OGP 画像
export const GET = defineHandler(async (c) => {
  const project = await workStore(c.env).find(c.req.param("slug") ?? "");
  if (!project) {
    return c.notFound();
  }
  return ogCardResponse({
    label: projectCategories[project.category],
    title: project.title,
    description: project.description,
  });
});
