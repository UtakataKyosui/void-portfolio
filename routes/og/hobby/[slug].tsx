import { defineHandler } from "void";

import { findProject, projectCategories } from "@/content/portfolio";
import { ogCardResponse } from "@/lib/og-card";

// 作品詳細（/hobby/<slug>）の OGP 画像
export const GET = defineHandler((c) => {
  const project = findProject(c.req.param("slug") ?? "");
  if (!project) {
    return c.notFound();
  }
  return ogCardResponse({
    label: projectCategories[project.category],
    title: project.title,
    description: project.description,
  });
});
