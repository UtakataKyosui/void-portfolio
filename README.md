# void-portfolio

Voidで開発したポートフォリオです。水槽の中で、Smooth ScrollとView Transitionを使ったPortfolioになります。

## 開発

### デザイン制作で使える Agent Skills

[デザイン方針](DESIGN.md) と一緒に、依頼内容に合うスキルを名前で指定できます。

| スキル | このサイトでの依頼例 | 取り込み元（固定版） |
| --- | --- | --- |
| [`frontend-design`](.agents/skills/frontend-design/SKILL.md) | 「水面から深海へ潜る印象を保ちながら、作品一覧の見出しと余白を設計して」 | [Anthropic](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) |
| [`emil-design-eng`](.agents/skills/emil-design-eng/SKILL.md) | 「作品カードを押したときの反応と、動きを減らす設定での見え方をレビューして」 | [Emil Kowalski](https://github.com/emilkowalski/skills/tree/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/emil-design-eng) |
| [`threejs-animation`](.agents/skills/threejs-animation/SKILL.md) | 「スクロールに合わせたカメラ移動を、逆スクロールや動きを減らす設定でも自然にしたい」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-animation) |
| [`threejs-particles`](.agents/skills/threejs-particles/SKILL.md) | 「水中の泡を粒子で表現するときの描画負荷と個数の上限を検討して」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-particles) |
| [`threejs-webgpu`](.agents/skills/threejs-webgpu/SKILL.md) | 「Three.js で水面の光を描く案と、GPU 初期化に失敗した場合の表示を検討して」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-webgpu) |
| [`web-motion-view-transitions`](.agents/skills/web-motion-view-transitions/SKILL.md) | 「作品カードから詳細ページへ、サムネイルが自然につながる遷移を設計して」 | [Claude Web Skills](https://github.com/therealvandad/claude-web-skills/tree/a0ccbe54f8bebfbd65e2cea7874910c01c3cd2a2/skills/web-motion-view-transitions) |
| [`void`](.agents/skills/void/SKILL.md) | 「既存の Void Pages 構成に合わせて作品詳細ページを設計して」 | [Void 1.14.0](https://www.npmjs.com/package/void/v/1.14.0) |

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
