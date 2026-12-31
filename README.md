# void-portfolio

GitHub プロフィールと同じ「海中の観測基地 / Utakata’s Underwater Observatory」の世界観で作品や知見を紹介する個人ポートフォリオです。水中をゆっくり潜っていく演出と、円形の観測窓・光・波、青とシアンの配色を共有しています。

**公開ページ:** https://portfolio.utakata.workers.dev/

## 画面

観測基地のデザインを反映した [デスクトップ（1280px）](docs/images/observatory-preview-desktop.jpg) と [モバイル（390px）](docs/images/observatory-preview-mobile.jpg) の静的プレビューです。実際の React コンポーネントとビルド済み CSS を Chromium で表示し、動きを減らす設定相当の背景で撮影しました。Cloudflare の実行環境や WebGPU の動作を撮影したものではありません。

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

### 正月デザインの自動マージ

[`newyear-merge.yml`](.github/workflows/newyear-merge.yml) が日本時間の1月1日0時7分から数回起動し、`newyear-<その年>` ブランチを `main` へマージして本番へデプロイします。マージの前に、マージ後の内容で CI と同じ確認を行います。

- ブランチがないときと、すでに `main` に入っているときは、マージしません。
- 競合、確認の失敗、`.github/workflows` の変更があるときは、`main` を変えずに失敗で終わります。
- 事前の確認や再実行は、Actions の「Merge New Year design」の「Run workflow」で行います。`dry_run` にチェックが入っていれば、`main` は変わりません。チェックを外したマージは、1月1日〜3日だけ動きます。

### お問い合わせ

お問い合わせフォームは設けず、Home の Contact にメールアドレス（`src/content/portfolio.ts` の `contact.email`）を掲載しています。

環境変数の定義は `env.ts` にあります。

### 本人用の開発ダッシュボード

`/dashboard` では GitHub ログイン後に開発相談と GitHub 操作を利用できます。認可方式と [設定・検証手順](docs/dashboard.md) を参照してください。

### Notion から実績を更新する

Home の Profile にある「実績」欄は、Notion のデータベースから取得します（`src/lib/notion.ts`）。コードを編集せず、Notion でページを追加・編集・非公開化するだけで反映されます。

**Notion の設定**

1. [Notion のインテグレーション](https://www.notion.so/profile/integrations)を作成し、権限は「コンテンツを読み取る」だけにします。発行されたシークレットが `NOTION_TOKEN` です。
2. 実績用のデータベースを作り、次のプロパティを用意します（名前は完全一致）。

   | プロパティ | 種類 | 内容 |
   | --- | --- | --- |
   | タイトル | タイトル | 実績の名前（空のページは表示しません） |
   | 実績日 | 日付 | 並び順に使います（新しい順） |
   | 概要 | テキスト | 1〜2文の説明 |
   | 関連リンク | URL | 任意。`http(s)` のみ表示します |
   | 公開 | チェックボックス | チェックを入れたページだけ公開します |

3. データベースの「接続」メニューから、作成したインテグレーションを追加します。
4. データベースの URL に含まれる 32 文字の ID を `NOTION_ACHIEVEMENTS_DATABASE_ID` に設定します。

**環境変数**

- ローカル: `.env` に `NOTION_TOKEN=...` と `NOTION_ACHIEVEMENTS_DATABASE_ID=...` を書きます。
- 本番: `npx void secret put NOTION_TOKEN` と `npx void secret put NOTION_ACHIEVEMENTS_DATABASE_ID` を実行します。

**更新手順と反映の目安**

- 追加・編集: Notion でページを作成または編集し、「公開」にチェックを入れます。
- 非公開化: 「公開」のチェックを外します。
- 反映: Worker が取得結果を 5 分間保持するため、最大でおよそ 5 分、Worker の再起動を含めるとそれ以上かかる場合があります。

**表示の仕様**

- ブラウザへ送るのは、タイトル・実績日・概要・関連リンクだけです。トークンと「公開」にチェックのないページの内容は、サーバー側で止めています。
- 環境変数が未設定、実績が 0 件、または Notion の取得に失敗したときは、実績欄だけを隠します。プロフィールと代表作は通常どおり表示します。失敗時は直前に取得できた内容を使います。
- Selected Works（D1 の `works.featured_order`）は手動で選んだ代表作で、実績を追加しても入れ替わりません。

### 作品（D1）

Home の代表作、`/hobby` の一覧、`/hobby/{slug}` の詳細は、D1 の `works` テーブルから読みます（`src/lib/works.ts`）。列の定義は `db/schema.ts`、移行前に `src/content/portfolio.ts` へ直書きしていた10件は `db/migrations/20261224150621_seed_works.sql` で入ります。

| 列 | 内容 |
| --- | --- |
| `slug` | 詳細ページの URL。公開後は変えません |
| `category` | `app`、`library`、`tool` のいずれか |
| `started_on` | 公開リポジトリの作成日（`YYYY-MM-DD`）。一覧はこの新しい順 |
| `tags` | JSON の文字列配列（例: `["React","TypeScript"]`） |
| `tool_slug`・`tool_label` | このサイトで試せる道具。両方入れるか、両方 NULL |
| `case_*` | 詳細ページの「完成したもの・課題・実装・結果」と関連リンク。すべて入れるか、すべて NULL |
| `featured_order` | Home の代表作に載せる順（1〜3）。載せない作品は NULL |

D1 を読めないときは、Home の代表作の欄だけを空にし、ほかの欄は表示します（ログに残します）。区分・タグ・道具の組み合わせが誤った行は D1 が保存を拒みます。詳細ページの欄が一部だけ埋まった行は、その作品だけを表示から外してログに残します。

**ローカル**: `npx void db migrate` でテーブルと10件が入ります。

**本番での追加・修正・削除**: `/dashboard` の「作品の編集」で行います（[docs/dashboard.md](docs/dashboard.md#作品の編集)）。デプロイは不要で、次のリクエストから反映されます。作品ごとの OGP 画像は最大 24 時間キャッシュされます。SQL で直接書き換えることもできます（例: `npx void db execute --remote "UPDATE works SET title = '...' WHERE slug = '...'"`）。

### Notion から制作記事を表示する

作品ごとに Notion のページを 1 つ紐づけ、`/hobby/{slug}/article` に本文を表示します（`src/lib/notion-article.ts`）。上の実績用とは別の変数・別のデータベースを使い、変数名を読み替えません。紐づけを保存するダッシュボードの画面は別の変更で追加します。

**Notion の設定**

1. 実績用とは別に、記事用のインテグレーションを作成し、権限は「コンテンツを読み取る」だけにします。発行されたシークレットが `NOTION_API_TOKEN` です。
2. 記事用のデータベースを作り、タイトルのプロパティ（名前は「タイトル」）を用意します。「公開」チェックボックスは不要で、ダッシュボードで作品に紐づけたページが表示されます。紐づけを解除すると、最大でおよそ 5 分で記事が消えます。
3. データベースの「接続」メニューからインテグレーションを追加し、データベースの 32 文字の ID を `NOTION_DATABASE_ID` に設定します。

**環境変数**（値はコマンドやログに出さず、チャットや Issue にも貼りません）

- ローカル: `.env` に `NOTION_API_TOKEN=...` と `NOTION_DATABASE_ID=...` を書きます。`.env` は Git の管理外です。
- 本番: `npx void secret put NOTION_API_TOKEN` と `npx void secret put NOTION_DATABASE_ID` を実行し、表示される入力欄に値を貼ります。

未設定でもビルドとデプロイはでき、記事ページは 404 になります。

**表示の仕様**

- ブラウザへ送るのは、タイトル・最終更新日・本文のブロックだけです。トークンとデータベースの他のプロパティは、サーバー側で止めています。
- 表示するブロックは、見出し、段落、リスト、ToDo、引用、コールアウト、トグル、区切り線、コード、画像、ブックマークです。それ以外は読み飛ばします。
- 取得結果は Worker が 5 分間保持します。取得に失敗したときは直前の内容を使い、なければ 503 で再試行を案内します。

## ライセンス

[MIT License](LICENSE)
