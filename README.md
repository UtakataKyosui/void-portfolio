# void-portfolio

Voidで開発したポートフォリオです。水槽の中で、Smooth ScrollとView Transitionを使ったPortfolioになります。

## 開発

### デザイン制作で使える Agent Skills

[デザイン方針](DESIGN.md) と一緒に、依頼内容に合うスキルを名前で指定できます。

| スキル | このサイトでの依頼例 | 取り込み元（固定版） |
| --- | --- | --- |
| [`frontend-design`](.agents/skills/frontend-design/SKILL.md) | 「水面から深海へ潜る印象を保ちながら、作品一覧の見出しと余白を設計して」 | [Anthropic](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) |
| [`hallmark`](.agents/skills/hallmark/SKILL.md) | 「新しいページを作るときに、題材に合う独自の見た目を設計して」 | [Nutlope/hallmark](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark) |
| [`impeccable`](.agents/skills/impeccable/SKILL.md) | 「作品ページの階層、余白、配色をレビューして改善して」 | [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/d5d8b7526ed8818e8715ae446ed60dc3d949c900/.agents/skills/impeccable) |
| [`better-interface`](.agents/skills/better-interface/SKILL.md) | 「ページ全体をアクセシビリティ、レイアウト、文字、色、動きの観点でレビューして」 | [jakubkrehel/skills](https://github.com/jakubkrehel/skills/tree/db4bc36c5ad3689c880b638a9d97aefee2ce25d4/skills) |
| [`emil-design-eng`](.agents/skills/emil-design-eng/SKILL.md) | 「作品カードを押したときの反応と、動きを減らす設定での見え方をレビューして」 | [Emil Kowalski](https://github.com/emilkowalski/skills/tree/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/emil-design-eng) |
| [`threejs-animation`](.agents/skills/threejs-animation/SKILL.md) | 「スクロールに合わせたカメラ移動を、逆スクロールや動きを減らす設定でも自然にしたい」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-animation) |
| [`threejs-particles`](.agents/skills/threejs-particles/SKILL.md) | 「水中の泡を粒子で表現するときの描画負荷と個数の上限を検討して」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-particles) |
| [`threejs-webgpu`](.agents/skills/threejs-webgpu/SKILL.md) | 「Three.js で水面の光を描く案と、GPU 初期化に失敗した場合の表示を検討して」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-webgpu) |
| [`web-motion-view-transitions`](.agents/skills/web-motion-view-transitions/SKILL.md) | 「作品カードから詳細ページへ、サムネイルが自然につながる遷移を設計して」 | [Claude Web Skills](https://github.com/therealvandad/claude-web-skills/tree/a0ccbe54f8bebfbd65e2cea7874910c01c3cd2a2/skills/web-motion-view-transitions) |
| [`void`](.agents/skills/void/SKILL.md) | 「既存の Void Pages 構成に合わせて作品詳細ページを設計して」 | [Void 1.14.0](https://www.npmjs.com/package/void/v/1.14.0) |

`jakubkrehel/skills` からは17スキルを追加しています。各スキルには配布元のライセンスを含めています。

- **UI 制作:** [`build-design`](.agents/skills/build-design/SKILL.md), [`better-layout`](.agents/skills/better-layout/SKILL.md), [`better-colors`](.agents/skills/better-colors/SKILL.md), [`better-typography`](.agents/skills/better-typography/SKILL.md), [`better-ui`](.agents/skills/better-ui/SKILL.md), [`better-motion`](.agents/skills/better-motion/SKILL.md), [`better-writing`](.agents/skills/better-writing/SKILL.md), [`better-accessibility`](.agents/skills/better-accessibility/SKILL.md), [`better-interface`](.agents/skills/better-interface/SKILL.md)
- **レビューと表示確認:** [`interface-review`](.agents/skills/interface-review/SKILL.md), [`viewport-audit`](.agents/skills/viewport-audit/SKILL.md), [`break`](.agents/skills/break/SKILL.md), [`state-machine`](.agents/skills/state-machine/SKILL.md), [`variant`](.agents/skills/variant/SKILL.md), [`explain-interface`](.agents/skills/explain-interface/SKILL.md)
- **作業フロー:** [`afk`](.agents/skills/afk/SKILL.md), [`upskill`](.agents/skills/upskill/SKILL.md)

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
