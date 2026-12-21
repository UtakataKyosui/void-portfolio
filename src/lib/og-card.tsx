/** @jsxImportSource void/jsx */
// OGP 画像（1200×630）の共通テンプレート。routes/og/ 以下のルートから使う。
// void/image が Hono JSX をブラウザで描画して PNG にする（開発時はローカルの Chromium、本番は Cloudflare Browser Run）。
// 色は src/index.css の --glow（#172a45）・--abyss（#020813）・シアン（#00f0ff）に合わせる
import { OgImageResponse } from "void/image";

import emblem from "@/assets/og-emblem.webp?inline";
import { site } from "@/content/portfolio";

type OgCardProps = {
  /** 見出しの上に小さく出すラベル（ページの種類など） */
  label: string;
  title: string;
  description: string;
};

const muted = "#9fc3d9";

function OgCard({ label, title, description }: OgCardProps) {
  return (
    <article
      style={{
        display: "flex",
        alignItems: "center",
        gap: "64px",
        height: "100%",
        padding: "0 80px",
        background:
          "radial-gradient(circle at 22% 50%, rgba(0, 240, 255, 0.22), transparent 40%), linear-gradient(180deg, #172a45 0%, #020813 100%)",
        color: "#e6f6ff",
      }}
    >
      <img
        src={emblem}
        alt=""
        style={{
          width: "360px",
          height: "360px",
          flexShrink: 0,
          borderRadius: "50%",
          boxShadow: "0 0 80px rgba(0, 240, 255, 0.35)",
        }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: "20px", minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: "28px", letterSpacing: "0.12em", color: "#00f0ff" }}>
          {label}
        </p>
        <h1
          style={{
            margin: 0,
            fontSize: "68px",
            fontWeight: 700,
            lineHeight: 1.2,
            overflowWrap: "anywhere",
          }}
        >
          {title}
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: "26px",
            lineHeight: 1.6,
            color: muted,
            // 長い説明文は 3 行で切る
            display: "-webkit-box",
            "-webkit-line-clamp": "3",
            "-webkit-box-orient": "vertical",
            overflow: "hidden",
          }}
        >
          {description}
        </p>
        <p style={{ margin: "8px 0 0", fontSize: "26px", color: muted }}>
          {site.name} ・ {site.brand}
        </p>
      </div>
    </article>
  );
}

/** OGP 画像のレスポンス。本番ではエッジでも 24 時間キャッシュする（void.config.ts の routing.revalidate） */
export function ogCardResponse(props: OgCardProps) {
  return new OgImageResponse(<OgCard {...props} />, {
    lang: "ja",
    font: ["Noto Sans CJK JP", "Roboto", "sans-serif"],
    headers: { "cache-control": "public, max-age=86400" },
  });
}
