import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ArticleBlock, Span } from "@/lib/notion-article";
import { ArticleBlocks } from "./article-blocks";

const t = (text: string, extra: Partial<Span> = {}) => [{ text, ...extra }];
const render = (blocks: Array<ArticleBlock>) =>
  renderToStaticMarkup(<ArticleBlocks blocks={blocks} />);

describe("ArticleBlocks", () => {
  it("本文の見出しは h2 から始め、記事タイトルの h1 と重ねない", () => {
    const html = render([
      { type: "heading", level: 1, text: t("一") },
      { type: "heading", level: 2, text: t("二") },
      { type: "heading", level: 3, text: t("三") },
    ]);
    expect(html).not.toContain("<h1");
    expect(html).toMatch(/<h2[^>]*><span>一<\/span><\/h2>/);
    expect(html).toMatch(/<h3[^>]*><span>二<\/span><\/h3>/);
    expect(html).toMatch(/<h4[^>]*><span>三<\/span><\/h4>/);
  });

  it("リンクは外部リンクとして rel を付け、装飾を重ねる", () => {
    const html = render([
      {
        type: "paragraph",
        text: t("リンク", { href: "https://example.com/", bold: true, code: true }),
      },
    ]);
    expect(html).toContain('href="https://example.com/"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("<strong");
    expect(html).toContain("<code");
  });

  it("入れ子のリストを ul / ol で描く", () => {
    const html = render([
      {
        type: "list",
        ordered: false,
        items: [
          {
            text: t("親"),
            children: [{ type: "list", ordered: true, items: [{ text: t("子"), children: [] }] }],
          },
        ],
      },
    ]);
    expect(html).toMatch(/<ul[^>]*><li[^>]*><span>親<\/span>.*<ol[^>]*><li[^>]*><span>子/);
  });

  it("ToDo は状態を文字でも伝える", () => {
    const html = render([
      { type: "todo", checked: true, text: t("済"), children: [] },
      { type: "todo", checked: false, text: t("未"), children: [] },
    ]);
    expect(html).toContain("完了: ");
    expect(html).toContain("未完了: ");
  });

  it("トグルは details、コードは pre、区切り線は hr で描く", () => {
    const html = render([
      { type: "toggle", text: t("概要"), children: [{ type: "paragraph", text: t("中身") }] },
      { type: "code", language: "ts", text: "const a = 1;" },
      { type: "divider" },
    ]);
    expect(html).toMatch(/<details[^>]*><summary[^>]*><span>概要<\/span><\/summary>.*中身/);
    expect(html).toMatch(/<pre[^>]*><code>const a = 1;<\/code><\/pre>/);
    expect(html).toContain("<hr");
  });

  it("画像は lazy 読み込みで、キャプションを alt にする。なければ alt は空", () => {
    const withCaption = render([
      { type: "image", src: "https://example.com/a.png", caption: "図1" },
    ]);
    expect(withCaption).toContain('loading="lazy"');
    expect(withCaption).toContain('alt="図1"');
    const without = render([{ type: "image", src: "https://example.com/a.png", caption: "" }]);
    expect(without).toContain('alt=""');
  });

  it("ブックマークは外部リンクとして描く", () => {
    const html = render([{ type: "bookmark", href: "https://example.com/x", caption: "" }]);
    expect(html).toContain('href="https://example.com/x"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
