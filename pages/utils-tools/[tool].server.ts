import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";

import { site } from "@/content/portfolio";
import { findUtilsTool } from "@/content/utils-tools";
import { ogImageMeta } from "@/lib/og-meta";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const tool = findUtilsTool(c.req.param("tool") ?? "");
  // 存在しない道具にはホームへ戻れる 404 ページを表示する。
  if (!tool) {
    return c.notFound();
  }
  return { tool };
});

export const head = defineHead<Props>((_c, { tool }) => {
  const title = `${tool.title} | ${site.name}`;
  return {
    title,
    meta: [
      { name: "description", content: tool.description },
      { property: "og:title", content: title },
      { property: "og:description", content: tool.description },
      ...ogImageMeta(`/utils-tools/${tool.slug}`, `「${tool.title}」と${site.name}のエンブレム`),
    ],
  };
});
