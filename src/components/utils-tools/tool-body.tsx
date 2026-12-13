import type { ComponentType } from "react";

/** slug ごとの道具本体。ページを公開する層で登録する。 */
const toolBodies: Record<string, ComponentType | undefined> = {};

export function ToolBody({ slug }: { slug: string }) {
  const Body = toolBodies[slug];
  return Body ? <Body /> : null;
}
