# Agent guidance

## ポートフォリオの情報設計ルール

ページ、導線、掲載内容を変更する前に、[情報設計書](design/information-architecture.md) で対象ページの役割と掲載順を確認する。水中の表現や操作は [デザイン方針](DESIGN.md) に合わせる。サイト構成を変更したら、情報設計書も同じ変更で更新する。

### ページ構成と公開順

- Home `/` は Hero → 年次記録の要約 → Profile の要約 → Selected Works（最大3件の概要）→ Contact の順にする。
- 最初に作品詳細 `/hobby/{slug}` を作る。冒頭で用途と本人の担当を伝え、完成したもの、課題、判断と実装、結果を紹介する。末尾から連絡先と作品一覧へ進めるようにする。
- 作品に Notion の記事を紐づけたときだけ `/hobby/{slug}/article` を表示する。未設定・紐づけなしは 404 にし、作品詳細の「記事を読む」も出さない。
- 経歴や仕事の進め方を掲載できたら `/profile` を作る。得意領域から、それを示す作品へリンクする。
- 代表作以外の公開作品が増えたら `/hobby` を作り、制作時期の新しい順に並べる。それまでは Home の作品欄を一覧として使う。

- 年次記録は `/year/{year}` に置き、過去年は振り返り、当年・未来年は計画とする。公開資料で確認できる成果と予定を区別する。

### 導線と公開前の確認

- ヘッダー、モバイルメニュー、フッターは 年次記録 → Profile → Hobby → Contact の順に統一する。本人用の `/dashboard` へはフッターの小さなリンクだけで進め、ヘッダーとモバイルメニューには載せない。Hobby と Profile はそれぞれの公開に合わせて `/#hobby`、`/#profile` から独立ページへ切り替える。Home の既存アンカーは残す。Contact は全ページから `/#contact` にリンクする。
- 作品カードは公開済みの詳細へつなぐ。デモやコードは詳細に置く。Home と一覧では [共通の作品データ](src/lib/works.ts)（D1 の `works` テーブル）を使い、作品名を変えても公開済みの slug は維持する。
- 詳細を直接開いた場合の戻り先、存在しない作品の 404、モバイルメニューからの移動を確認する。
- 仮の経歴・実績・SNS は公開しない。問い合わせは実際に届く窓口（メールアドレス）を載せ、送信フォームは設けない。

## UI and design work

- Use the published `@utakata-ui/react` package for UI primitives. Consult its installed manifest, types, USAGE.md and bundled Skill; keep the observatory CSS tokens and Tailwind layout. Prefer LinkButton for navigation, Button for actions, and Sheet for modal panels. Do not re-add copied shadcn/ui components or duplicate Base UI focus or state logic.


- Read `DESIGN.md` and inspect the existing page and components before changing the interface. Keep the portfolio’s underwater visual direction, established tokens, and interaction patterns unless the user asks for a different direction.
- Choose only the skill or skills that fit the request. The skills under `.agents/skills/` are a toolbox; do not load the whole collection for routine UI work.
- For a new visual direction, use `frontend-design` or `hallmark`, choosing the closer fit. Hallmark can design new pages; use it to redesign an existing interface only when the user names Hallmark.
- Use `impeccable` for a requested interface critique, audit, polish, or broader redesign. For a focused review, prefer the matching `better-*` skill such as `better-interface`, `better-layout`, `better-motion`, or `better-accessibility`.
- For interaction details, prefer `emil-design-eng`; use `better-motion`, `threejs-animation`, or `web-motion-view-transitions` when the task is specifically about those areas.
- The user’s brief and `DESIGN.md` define the project direction. Treat skill advice as guidance and adapt it to the existing code, accessibility needs, and requested scope.
- Use `design-taste-frontend` to refine the composition of the existing public portfolio, `ui-ux-pro-max` for local UX catalog lookup, and `web-design-guidelines` for accessibility and interaction review. These are intentionally limited, offline adaptations; do not run the omitted upstream tools.
- For an existing site, review a real desktop and mobile render before changes and after changes. Use meaningful visual hierarchy, preserve verified content, and record the checks and remaining limitations in the PR. Use only site-owned visuals. Do not introduce a new theme, framework, or runtime dependencies merely because a skill suggests them.
- No design skill may execute a downloaded engine, enable hooks, connect browser debugging sessions, upload files or screenshots, call external AI/telemetry providers, or install software without explicit approval. Use the textual guidance and trusted local browser/tests by default. Keep the user’s security boundary intact.
- Preserve upstream skill references, invocation metadata, and license files when updating imported skills. Their source commits are recorded in `docs/agent-skills.md`.

## Security review

- セキュリティの調査・変更前に [security-audit](.agents/skills/security-audit/SKILL.md) を参照する。目的に合うガイダンス、差分レビュー、または監査手順を選ぶ。
- 認証、認可、公開・下書き境界、外部サービス連携、依存・デプロイの境界を確認する。本番への攻撃試験、秘密情報の取得・出力、無断の外部照会は行わない。エージェントの起動、外部アドバイザリー照会、依存ソース取得は上流手順に従い承認を得る。
- 監査成果物はリポジトリ外で保持し、公開PRには修正と必要最小限の検証概要を記載する。検証していない結果は確認済みとしない。
