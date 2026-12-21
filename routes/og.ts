import { defineHandler } from "void";
import { html } from "void/html";
import { OgImageResponse } from "void/image";

import emblem from "@/assets/og-emblem.webp?inline";
import { site } from "@/content/portfolio";

// サイト共通の OGP 画像（1200×630）。void/image が HTML をブラウザで描画して PNG にする。
// 開発時はローカルの Chromium、本番は Cloudflare Browser Run が描画する。
// 色は src/index.css の --glow（#172a45）・--abyss（#020813）・シアン（#00f0ff）に合わせる
export const GET = defineHandler(
  () =>
    new OgImageResponse(
      html`<style>
          .card {
            display: flex;
            align-items: center;
            gap: 64px;
            height: 100%;
            padding: 0 88px;
            background:
              radial-gradient(circle at 26% 50%, rgba(0, 240, 255, 0.22), transparent 42%),
              linear-gradient(180deg, #172a45 0%, #020813 100%);
            color: #e6f6ff;
          }
          .emblem {
            width: 400px;
            height: 400px;
            flex-shrink: 0;
            border-radius: 50%;
            box-shadow: 0 0 80px rgba(0, 240, 255, 0.35);
          }
          .text {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }
          .brand {
            margin: 0;
            font-size: 30px;
            letter-spacing: 0.12em;
            color: #00f0ff;
          }
          .name {
            margin: 0;
            font-size: 76px;
            font-weight: 700;
            line-height: 1.2;
          }
          .role {
            margin: 0;
            font-size: 36px;
            color: #9fc3d9;
          }
          .intro {
            margin: 12px 0 0;
            font-size: 24px;
            line-height: 1.6;
            color: #9fc3d9;
          }
        </style>
        <article class="card">
          <img class="emblem" src="${emblem}" alt="" />
          <div class="text">
            <p class="brand">${site.brand}</p>
            <h1 class="name">${site.name}</h1>
            <p class="role">${site.role}</p>
            <p class="intro">${site.intro}</p>
          </div>
        </article>`,
      {
        lang: "ja",
        font: ["Noto Sans CJK JP", "Roboto", "sans-serif"],
      },
    ),
);
