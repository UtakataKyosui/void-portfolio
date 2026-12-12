import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { findProject, site } from "@/content/portfolio";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const project = findProject(c.req.param("slug") ?? "");
  // 存在しない作品は Void の 404 ページを返す
  if (!project) {
    return c.notFound();
  }
  return { project };
});

export const head = defineHead<Props>((_c, { project }) => {
  const title = `${project.title} | ${site.name}`;
  return {
    title,
    meta: [
      { name: "description", content: project.description },
      { property: "og:title", content: title },
      { property: "og:description", content: project.description },
    ],
  };
});
