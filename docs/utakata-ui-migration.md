# Utakata-UI 移行

npm で公開された `@utakata-ui/react@1.2.1` と `lism-css@1.1.0` を利用する。実装をコピーせず、インストールされたパッケージの manifest・型宣言・USAGE.md・同梱 Skill を基準にする。

## 移行順

1. パッケージ、ルートスタイル、観測基地の配色と CSS レイヤー。
2. 静的な Card / Badge。
3. Button / LinkButton（操作・移動のセマンティクスを区別）。
4. Sheet（モバイルナビと家計ツールのヘルプ）、未使用の生成部品と依存を除去。

各段階で lint・型チェック・テスト・ビルドを実行する。Stack PR は前の枝を base とし、下から順に確認する。テーマ、リンク先、ログイン・確認操作、GSAP、ネイティブ details、入力フォームの既存動作は変更しない。Tailwind はページレイアウト・既存の装飾に引き続き使用し、置換対象は shadcn/ui のコンポーネントとその依存。

`src/index.css` でスタイルを一度だけ読み込む。Lism のベースを Tailwind の base より先に、Utakata のコンポーネントを Tailwind utilities より先に配置する。色は既存の海中観測基地のトークンへ接続する。アプリ独自の調整は CSS / className に集約し、ライブラリの状態やフォーカス管理を再実装しない。
