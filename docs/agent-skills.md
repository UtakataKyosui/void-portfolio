# 開発・デザイン制作で使える Agent Skills

[デザイン方針](../DESIGN.md) と一緒に、依頼内容に合うスキルを名前で指定できます。

| スキル | このサイトでの依頼例 | 取り込み元（固定版） |
| --- | --- | --- |
| [`frontend-design`](../.agents/skills/frontend-design/SKILL.md) | 「水面から深海へ潜る印象を保ちながら、作品一覧の見出しと余白を設計して」 | [Anthropic](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) |
| [`hallmark`](../.agents/skills/hallmark/SKILL.md) | 「新しいページを作るときに、題材に合う独自の見た目を設計して」 | [Nutlope/hallmark](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark) |
| [`impeccable`](../.agents/skills/impeccable/SKILL.md) | 「作品ページの階層、余白、配色をレビューして改善して」 | [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/d5d8b7526ed8818e8715ae446ed60dc3d949c900/.agents/skills/impeccable) |
| [`better-interface`](../.agents/skills/better-interface/SKILL.md) | 「ページ全体をアクセシビリティ、レイアウト、文字、色、動きの観点でレビューして」 | [jakubkrehel/skills](https://github.com/jakubkrehel/skills/tree/db4bc36c5ad3689c880b638a9d97aefee2ce25d4/skills) |
| [`emil-design-eng`](../.agents/skills/emil-design-eng/SKILL.md) | 「作品カードを押したときの反応と、動きを減らす設定での見え方をレビューして」 | [Emil Kowalski](https://github.com/emilkowalski/skills/tree/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/emil-design-eng) |
| [`threejs-animation`](../.agents/skills/threejs-animation/SKILL.md) | 「スクロールに合わせたカメラ移動を、逆スクロールや動きを減らす設定でも自然にしたい」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-animation) |
| [`threejs-particles`](../.agents/skills/threejs-particles/SKILL.md) | 「水中の泡を粒子で表現するときの描画負荷と個数の上限を検討して」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-particles) |
| [`threejs-webgpu`](../.agents/skills/threejs-webgpu/SKILL.md) | 「Three.js で水面の光を描く案と、GPU 初期化に失敗した場合の表示を検討して」 | [Three.js Skills](https://github.com/cesartevisual/threejs-skills/tree/b7d31cb4a05806ace4143fb33f840e51fc871827/skills/threejs-webgpu) |
| [`web-motion-view-transitions`](../.agents/skills/web-motion-view-transitions/SKILL.md) | 「作品カードから詳細ページへ、サムネイルが自然につながる遷移を設計して」 | [Claude Web Skills](https://github.com/therealvandad/claude-web-skills/tree/a0ccbe54f8bebfbd65e2cea7874910c01c3cd2a2/skills/web-motion-view-transitions) |
| [`void`](../.agents/skills/void/SKILL.md) | 「既存の Void Pages 構成に合わせて作品詳細ページを設計して」 | [Void 1.14.0](https://www.npmjs.com/package/void/v/1.14.0) |

`jakubkrehel/skills` からは17スキルを追加しています。各スキルには配布元のライセンスを含めています。

- **UI 制作:** [`build-design`](../.agents/skills/build-design/SKILL.md), [`better-layout`](../.agents/skills/better-layout/SKILL.md), [`better-colors`](../.agents/skills/better-colors/SKILL.md), [`better-typography`](../.agents/skills/better-typography/SKILL.md), [`better-ui`](../.agents/skills/better-ui/SKILL.md), [`better-motion`](../.agents/skills/better-motion/SKILL.md), [`better-writing`](../.agents/skills/better-writing/SKILL.md), [`better-accessibility`](../.agents/skills/better-accessibility/SKILL.md), [`better-interface`](../.agents/skills/better-interface/SKILL.md)
- **レビューと表示確認:** [`interface-review`](../.agents/skills/interface-review/SKILL.md), [`viewport-audit`](../.agents/skills/viewport-audit/SKILL.md), [`break`](../.agents/skills/break/SKILL.md), [`state-machine`](../.agents/skills/state-machine/SKILL.md), [`variant`](../.agents/skills/variant/SKILL.md), [`explain-interface`](../.agents/skills/explain-interface/SKILL.md)
- **作業フロー:** [`afk`](../.agents/skills/afk/SKILL.md), [`upskill`](../.agents/skills/upskill/SKILL.md)

### 追加のレビュー用スキル（オフライン限定）

| スキル | 用途 | 取り込み元 |
| --- | --- | --- |
| [design-taste-frontend](../.agents/skills/design-taste-frontend/SKILL.md) | 既存の構図・文章・実作品の見せ方の改善 | [Taste Skill 2.6](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill)（MIT、ガイダンス限定のローカル版） |
| [ui-ux-pro-max](../.agents/skills/ui-ux-pro-max/SKILL.md) | UX・タイポグラフィ・モーションなど6領域の検索 | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/c5bf3c9af7498dd38ffc0cf74b3c244208d42ea6/.claude/skills/ui-ux-pro-max)（MIT、検索コア・6 CSV・ローカルラッパー） |
| [web-design-guidelines](../.agents/skills/web-design-guidelines/SKILL.md) | Web UIの操作・可読性・アクセシビリティレビュー | [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md)（MIT、固定スナップショット・ローカルラッパー） |

- 既存の5系統（Impeccable、Frontend Design、Emil、Jakub、Hallmark）の固定版は維持する。新設・再設計専用のテーマ生成ルートは既存デザイン改善には使わない。
- Taste の Stop hook と大規模アセット・実行ファイル・画像処理ツール、UI/UX Pro Max のプレビュー生成・外部フォント取得・インストーラーは取り込まない。外部リンクは出典であり、実行指示ではない。省略した機能はフル版と同等ではない。
- 既存 Impeccable のシェルランチャーはエンジンをダウンロードして実行でき、Hallmark の画像生成スクリプトは外部サービスを利用できる。これらを自動実行せず、静的なガイドを用いる。実行が必要な場合は別途ユーザーに説明し承認を得る。
- Pro Max の上流コアは標準ライブラリでローカル CSV を読み取る。明示ドメインと一般的な検索語に限定するラッパーを追加し、ネットワーク・書き込み処理は含めない。Vercel のガイドは元コミット上の SHA-256 と一致することを確認した。
- 追加スキルはアプリの依存関係、CI、デプロイ、グローバル設定に影響しない。

スキルの使い分けは [AGENTS.md](../AGENTS.md) にまとめています。

## セキュリティ監査

- [`security-audit`](../.agents/skills/security-audit/SKILL.md) — Cloudflare の [固定版](https://github.com/cloudflare/security-audit-skill/tree/ff8913ca900023b4b50b7d0db54fb9c321d7d29f/skills/security-audit)（MIT）。コード・信頼境界・変更差分の調査に使用する。上流のスキルディレクトリをそのままコピーし、ルートのMITライセンスを添付している。
- 依頼例: 「ダッシュボードの認証・認可、下書きの公開境界、外部サービス連携をsecurity-auditで確認して」。「今回のPRのセキュリティ差分をレビューして」。
- 全体監査を依頼する場合は、まず `node .agents/skills/security-audit/advise.cjs --repo .` で計画と概算を確認する。上流の承認手順・読み取り専用サンドボックス・ネットワーク制限を守る。監査結果や機密情報は公開リポジトリにコミットしない。
- 取り込みファイルは実行時依存やデプロイ設定ではない。CIに自動実行を追加する場合は別途レビューする。

このリポジトリの監査対象と信頼境界は [THREAT-MODEL.md](../THREAT-MODEL.md) を参照する（本人レビュー用の初版）。
