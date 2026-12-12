# void-portfolio

水槽の中をゆっくり潜っていくような演出で作品を紹介する、個人のポートフォリオサイトです。

**公開ページ:** https://portfolio.utakata.workers.dev/

## 画面

<!-- 実際の画面のスクリーンショットは、撮影したらここに追加してください（例: docs/images/home-desktop.png）。 -->

下の画像は、制作前に [Stitch](design/stitch/README.md) で作ったデザイン案です。実際の画面とは異なり、名前や実績などの内容も仮のものです。

<img src="design/stitch/desktop-home.png" alt="Stitch で作ったデスクトップ版トップページのデザイン案" width="640">

## 技術構成

| 用途 | 使っている技術 |
| --- | --- |
| フレームワーク | [Void](https://void.cloud/)（ページは `pages/` に配置） |
| UI | React 19 |
| スタイル | Tailwind CSS v4、shadcn/ui |
| 水中の光 | Three.js の WebGPURenderer と TSL |
| 泡 | CSS アニメーション（背景の泡）、WebGPU と Canvas 2D（カーソルの泡） |
| 公開先 | Cloudflare Workers（main への push で GitHub Actions からデプロイ） |

## 水中演出の仕組み

デザインの方針は [DESIGN.md](DESIGN.md) にまとめています。演出は背景のレイヤーに分けて描き、本文や操作部品より目立たないようにしています。

- **水中の光（[`src/lib/underwater-scene.ts`](src/lib/underwater-scene.ts)）:** Three.js の WebGPURenderer と TSL で、右上の水面の揺らぎ、幅と揺れ方の異なる2種類の光芒、漂う微粒子を1枚の画面に描いています。スクロールが進むほど光を弱め、深く潜っていくように見せます。負荷を抑えるため、30fps 程度に間引き、解像度も下げて描画し、タブが見えていないときは止めます。WebGPU が使えない環境では Three.js が WebGL 2 に切り替えます。GPU での描画に失敗したときは、CSS で描いた光芒と水面の模様を代わりに表示します。
- **背景の泡（[`src/components/portfolio/ambient-bubbles.tsx`](src/components/portfolio/ambient-bubbles.tsx)）:** CSS アニメーションで、泡を画面の下から上へ昇らせます。一周するたびに大きさ、出現位置、横揺れを変えます。表示数はモバイルで最大64個、デスクトップで最大144個です。
- **カーソルの泡（[`src/components/cursor-bubbles.tsx`](src/components/cursor-bubbles.tsx)）:** マウスを動かした位置から泡が生まれ、ゆっくり昇りながら消えます。WebGPU で描き、使えない環境や描画に失敗したときは Canvas 2D に切り替えます。同時に表示する泡は最大60個です。マウスのように細かく指せる入力のときだけ表示し、タッチ操作では出しません。

### 動きを減らす設定

OS やブラウザーで動きを減らす設定（`prefers-reduced-motion: reduce`）が有効な場合は、次のように動きを止めます。表示中に設定を切り替えた場合も追従します。

- Three.js の水中の光は読み込まず、CSS の背景を止まった状態で表示します。
- 背景の泡とカーソルの泡は表示しません。
- ページ内リンクで移動するときのなめらかなスクロールもオフにします。

[サイトの情報設計](design/information-architecture.md) に、追加するページ、各ページの掲載順、公開までに必要な素材をまとめています。

## 開発

開発で使う Agent Skills の一覧と取り込み元は [docs/agent-skills.md](docs/agent-skills.md) にまとめています。スキルの使い分けは [AGENTS.md](AGENTS.md) を参照してください。

### ローカルで起動

Node.js 24.22以上（または26.12以上）を使用します。

```sh
npm ci
npm run dev
```

ブラウザで表示されたURLを開いてください。Reactのページは `pages/` に配置し、VoidのAPIルートは `routes/` に追加できます。

## UIコンポーネント

Tailwind CSSとshadcn/uiを設定済みです。コンポーネントは次のコマンドで追加できます。

```sh
npx shadcn add button
```

`components.json` と `@/*` エイリアスにより、生成先はルーティング対象外の `src/components/ui/` です。`@/components/ui/button` のようにインポートできます。共通スタイルは `src/index.css` にあります。新しいページでもこのスタイルシートを読み込んでください。

```sh
npm run build
```

CloudflareへのデプロイにはCloudflareアカウントが必要です。初回は `npx void deploy --platform cloudflare` を実行してください。詳しくは [Void Quickstart](https://void.cloud/guide/quickstart) を参照してください。

### お問い合わせフォームの送信先

お問い合わせフォームは `POST /api/contact`（`routes/api/contact.ts`）に送られ、環境変数 `CONTACT_WEBHOOK_URL` の Webhook へ転送されます。Discord や Slack の Incoming Webhook の URL を指定してください。未設定の場合、フォームは「送信できません」と表示します。

- ローカル: リポジトリ直下の `.env`（Git の管理外）に `CONTACT_WEBHOOK_URL=https://...` と書きます。
- 本番: `npx void secret put CONTACT_WEBHOOK_URL` を実行し、表示される入力欄に URL を貼り付けます。値は Worker の暗号化された secret として保存されます。

環境変数の定義は `env.ts` にあります。

## ライセンス

[MIT License](LICENSE)
