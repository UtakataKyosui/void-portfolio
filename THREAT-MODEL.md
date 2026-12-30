# Threat model: void-portfolio
<!-- threat-model-format: 1 -->

本人レビュー用の初版。記述と現行コードが異なる場合はコードを根拠に監査する。

## System

Cloudflare Workers上の公開ポートフォリオと本人専用開発ダッシュボード。
D1に作品・年次原稿・予定・セッションを保存し、Notionから公開記事・実績を取得する。
本人のGitHub OAuthで認証し、GitHub操作を個別に確認する。Agent Skillとテストは実行時機能ではない。

## Principals

- P1 公開訪問者: URL・ヘッダー・入力値を制御する。公開済みコンテンツの閲覧のみ許可。
- P2 本人以外のGitHubユーザー: 自身のGitHubアカウントを制御するがダッシュボードの権限なし。
- P3 本人: 許可された数値GitHubユーザーIDで認証し、原稿・作品・予定・確認済み操作を管理する。
- P4 外部データ提供者: GitHub公開情報、Notion、Googleカレンダー、AIの応答。内容を制御するが権限を付与しない。
- P5 運用管理者: Cloudflare・D1・デプロイ環境を管理する。実際の権限はコードと運用設定を分けて確認する。

## Assets

- A1 本人用セッション、OAuthトークン、外部サービス資格情報。
- A2 未公開の年次原稿、予定、Notion記事・実績、公開状態。
- A3 GitHubリポジトリと承認済み操作・履歴。
- A4 専用Googleカレンダーと同期状態。
- A5 D1整合性、可用性、外部APIの利用枠。
- A6 閲覧者の家計CSV・ブラウザー内データ。

## Wanted

- W1 認証・認可・CSRF・失効や承認の不整合。Where: S1, S2.
- W2 公開と下書きの取り違え、非公開化後のキャッシュ露出。Where: S3.
- W3 外部データやAIによる権限混同、未承認実行。Where: S2, S4.
- W4 資格情報の漏えい、外部通信や入力・失敗時の境界不備。Where: S1, S2, S3, S4, S5.
- W5 依存・ビルド・デプロイの権限と完全性。Where: S6.

## Not wanted

セキュリティ分類を除外する合意はまだない。本番攻撃試験、秘密値の取得、外部への負荷試験は実行範囲外。

## Validation

- V1 低信頼入力から資産までの経路、実効権限、既存制御、観測可能な影響を示す。推測だけを確認済みとしない。
- V2 ダミー入力・モックによる npm test を第一候補とし、上流Skillの読み取り専用・隔離手順に従う。
- V3 実際のIAM・OAuth設定・Notion共有・Google ACLは運用者による確認が必要。秘密値と未公開本文を報告書に含めない。

## Surfaces

### S1 本人認証とダッシュボード
- paths: `routes/api/dashboard/**`, `pages/dashboard.server.ts`, `src/lib/dashboard/auth.ts`, `src/lib/dashboard/service.ts`, `src/lib/dashboard/store.ts`
- reached by: P1, P2, P3
- input: URL、Cookie、Origin、CSRF、OAuthコールバック、JSON。
- invariants:
  - I1 設定された本人の数値IDだけを許可。Enforced: `src/lib/dashboard/auth.ts` finishLogin.
  - I2 POST・Origin・CSRF・本人セッションと期限を変更前に照合。Enforced: `src/lib/dashboard/service.ts` dashboardApi.
- sinks: D1、セッション発行・失効、本人限定操作。

### S2 GitHubとAI相談
- paths: `src/lib/dashboard/github.ts`, `src/lib/dashboard/consult.ts`, `src/lib/dashboard/shared.ts`, `src/lib/dashboard/service.ts`
- reached by: P3, P4
- input: 相談・検索語、公開候補、モデル出力、承認操作。
- invariants:
  - I3 AIは操作案のみ。本人の承認内容とセッション、有効期限を照合し、一度だけ実行する。Enforced: service.ts execute, store.ts claim.
  - I4 GitHub書き込み時の本人と対象所有者を再確認。Enforced: github.ts requireActor, requireIssueOwner.
- sinks: GitHub API、Workers AI、D1履歴。

### S3 作品・公開原稿・記事・実績
- paths: `pages/index.server.ts`, `pages/profile.server.ts`, `pages/hobby/**`, `pages/year/**`, `src/lib/notion*.ts`, `src/lib/article-*.ts`, `src/lib/annual-store.ts`, `src/lib/works.ts`, `src/lib/dashboard/articles.ts`, `src/lib/dashboard/works.ts`, `routes/og/**`
- reached by: P1, P3, P4
- input: slug・年、公開版、Notion本文・リンク・画像。
- invariants:
  - I5 年次の公開列のみを読み、下書きは出さない。Enforced: annual-store.ts published.
  - I6 記事の紐づけとDB所属、実績の公開チェックを確認。Enforced: article-page.ts resolveArticleView, notion-article.ts getArticle, notion.ts getAchievements.
- sinks: 公開HTML・OGP・キャッシュ。

### S4 Googleカレンダー
- paths: `src/lib/dashboard/google-calendar.ts`, `src/lib/calendar-store.ts`, `src/lib/calendar-milestone.ts`
- reached by: P3, P4
- input: 専用カレンダーの予定、改訂番号、本人の確認。
- invariants:
  - I7 サーバー設定の専用カレンダーだけを対象とし、同期で下書きを自動公開しない。Enforced: google-calendar.ts calendarConfigured, calendar-store.ts applySync.
- sinks: Google API、D1の予定・同期状態。

### S5 ブラウザー内の道具
- paths: `pages/utils-tools/**`, `src/components/money-check/**`, `src/lib/money-check/**`, `src/components/utils-tools/**`
- reached by: P1
- input: 閲覧者のCSVと手入力。
- invariants:
  - I8 家計データはブラウザー内で処理し外部へ送信しない。
- sinks: DOM、localStorage。

### S6 ビルドとデプロイ
- paths: `.github/workflows/**`, `package.json`, `package-lock.json`, `void.config.ts`, `db/migrations/**`, `.agents/skills/**`
- reached by: P5、PR・依存を提供する外部関係者。
- input: 差分、ロックファイル、Workflow、Skill。
- invariants:
  - I9 信頼されたmainからデプロイし、秘密情報を公開成果物に含めない。
- sinks: Worker、D1、CI、配布物。

## Global invariants

- G1 公開・非公開の境界をUIだけでなくサーバー・保存・派生キャッシュでも守る。
- G2 外部入力とモデル出力は権限を付与する主体ではない。
