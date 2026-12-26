import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorkForm, emptyForm } from "./works-editor";

function render(mode: "create" | "update") {
  return renderToStaticMarkup(
    <WorkForm
      editing={{ mode, form: { ...emptyForm, slug: "a", toolSlug: "money-check", hasCase: true } }}
      tools={[{ slug: "money-check", title: "Money Check" }]}
      busy={false}
      onChange={() => {}}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
}

const attributeValues = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`${name}="([^"]+)"`, "g"))].map((match) => match[1]);

describe("WorkForm", () => {
  it.each(["create", "update"] as const)(
    "%s: 補足説明はすべて入力欄から aria-describedby で参照される",
    (mode) => {
      const html = render(mode);
      const hints = attributeValues(html, "id").filter((id) => id?.endsWith("-hint"));
      const described = attributeValues(html, "aria-describedby");
      // 詳細ページの欄も開いた状態で、補足説明は6つ
      expect(hints).toHaveLength(6);
      expect([...described].sort()).toEqual([...hints].sort());
    },
  );
});
