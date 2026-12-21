// ページの <head> に入れる OGP 画像のメタタグ。画像は routes/og/ 以下のルートが生成する。
// 相対パスは Void がリクエストのオリジンで絶対 URL にする

/** OGP 画像の URL。ページのパスの前に /og を付ける（ホームは /og） */
export function ogImagePath(pagePath: string) {
  return pagePath === "/" ? "/og" : `/og${pagePath}`;
}

export function ogImageMeta(pagePath: string, alt: string) {
  const image = ogImagePath(pagePath);
  return [
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
  ];
}
