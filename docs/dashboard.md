# 本人用の開発ダッシュボード

`/dashboard` を直接開き、GitHub でログインする。公開ページは従来どおり Cloudflare Access なしで閲覧できる。ダッシュボードと専用 API は Worker で認証・認可する。

## GitHub の認可

| 処理 | 認証主体・API | 権限と対象範囲 |
| --- | --- | --- |
| ログイン | OAuth App で `repo` を要求し、`GET /user` で本人の数値 ID を照合 | 付与されたスコープが `repo` のみの場合にログインできる。 |
| 公開 OSS 検索 | 未認証で `GET /search/repositories` | 確認された検索語とアプリが付ける `is:public` のみ。取得した候補も `private: false` で確認する。 |
| リポジトリ作成 | `POST /user/repos` | 本人の個人アカウントに作成する。既定は非公開。 |
| Issue 作成 | `POST /repos/{owner}/{repo}/issues` | 本人が個人所有する全リポジトリが対象。新規作成分も自動で含む。実行直前に GitHub から所有者の数値 ID とリポジトリのフルネームを取得して照合する。組織所有や共同編集のみのリポジトリは対象外。 |
| Fork | `POST /repos/{owner}/{repo}/forks` | 承認前と実行直前に未認証で公開元の ID を照合し、本人のアカウントに作成する。 |

非公開リポジトリを作成するため、ログイン時に [repo スコープ](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps) を要求する。この権限は既存の非公開リポジトリのコードの読み書きにも及ぶ。アプリは本人が承認した上記3操作に書き込みを限定し、実行前に同じ OAuth トークンで `GET /user` を呼び、本人とスコープを再確認する。公開検索と Fork 元の確認にはトークンを送らない。

[GitHub OAuth と PKCE](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)・[ユーザー API](https://docs.github.com/en/rest/users/users#get-the-authenticated-user)・[リポジトリ検索 API](https://docs.github.com/en/rest/search/search#search-repositories)・[作成 API](https://docs.github.com/en/rest/repos/repos#create-a-repository-for-the-authenticated-user)・[Issue API](https://docs.github.com/en/rest/issues/issues#create-an-issue)・[Fork API](https://docs.github.com/en/rest/repos/forks#create-a-fork)

## 設定

1. GitHub の **Settings → Developer settings → OAuth Apps** でこの用途の OAuth App を作る。Homepage URL をダッシュボードと同じオリジンにし、Authorization callback URL はそのオリジンの `/api/dashboard/callback` にする。別のオリジンのローカル検証用には別アプリを作る。
2. 本人の GitHub 数値 ID を確認する。新しい構成では PAT は不要。移行時は D1 のマイグレーション適用後に再ログインする。旧構成で発行した専用 PAT は GitHub で失効させ、不要になった Worker secret を削除する。
3. 環境変数を設定する。ローカルの設定先は Git 管理外のルート `.env`。リリース時は `npx void secret put <変数名>` の入力欄を使う。値をコマンドやログに出力しない。
4. 既存の Void Cloudflare デプロイ手順を使うと `db/migrations/` のスキーマが D1 に適用される。デプロイ用のアカウントには D1 の作成・マイグレーション権限が必要。ローカル D1 には `npx void db migrate` を実行する。アプリはセッション・承認の読み取りを D1 プライマリで行う。
5. Workers AI の `AI` バインディングは `void.config.ts` に定義済み。Cloudflare アカウントで Workers AI と `@cf/google/gemma-4-26b-a4b-it` を利用できることを確認する。ローカルの Workers AI も Cloudflare に接続するため、実サービスの利用を許可された環境で実施する。モックテストにはアカウントが不要。

| 名前 | 設定する内容 |
| --- | --- |
| `DASHBOARD_ORIGIN` | ダッシュボードの正規オリジン。スキーム・ホスト・必要ならポートを含む。末尾の `/` は省く。ローカル確認には HTTPS またはブラウザーが Secure Cookie を許可する localhost を使う。 |
| `DASHBOARD_OWNER_ID` | 本人の数値 GitHub ユーザー ID |
| `DASHBOARD_GITHUB_CLIENT_ID` / `DASHBOARD_GITHUB_CLIENT_SECRET` | OAuth App のクライアント ID とシークレット |
| `NOTION_API_TOKEN` | 任意。Notion 記事の紐づけに使うインテグレーションのシークレット。実績用の `NOTION_TOKEN` とは別。 |
| `NOTION_DATABASE_ID` | 任意。記事用の Notion データベースの ID。実績用の `NOTION_ACHIEVEMENTS_DATABASE_ID` とは別。 |
| `DB` | Void が管理する Cloudflare D1 バインディング |
| `AI` | Workers AI バインディング |

OAuth トークンは Worker で AES-256-GCM により暗号化して D1 のセッションに保存する。鍵は OAuth クライアントシークレットとランダムなセッション Cookie から HKDF で導出する。D1 には Cookie のハッシュのみを保存し、ブラウザや AI に OAuth トークンを渡さない。クライアントシークレットを変更した場合は再ログインする。期限切れセッションは次回のログイン開始時に削除する。

ログアウトすると該当セッションと暗号文が削除される。GitHub 側の認可も取り消すには **Settings → Applications → Authorized OAuth Apps** を使う。すべてのアプリセッションを直ちに失効させる場合は D1 の `dashboard_sessions` を空にする。

[Void のシークレット管理](https://void.cloud/reference/cli/secrets)・[Workers AI Gemma 4](https://developers.cloudflare.com/ai/models/@cf/google/gemma-4-26b-a4b-it/)

## Notion 記事の紐づけ

作品ごとに Notion のページを 1 つ選び、`/hobby/{slug}/article` に本文を表示する。紐づけは D1 の `article_links`（`slug`、ページ ID、更新時刻）に保存する。既存のテーブルは変更しない。ログイン不要の公開ページはこのテーブルを読むだけで、書き込めるのは下記の API だけ。

### Notion の準備

1. [Notion のインテグレーション](https://www.notion.so/profile/integrations)を作り、権限は「コンテンツを読み取る」だけにする。
2. 記事用のデータベースにタイトルのプロパティを用意する。タイトルは「タイトル」という名前を優先し、なければタイトル型のプロパティを使う。「公開」チェックボックスは不要で、作品に紐づけたページが記事として表示される。紐づけを解除すると以降の新規リクエストで記事を返さない。記事取得中にも紐づけを再確認する。
3. データベースの **…** メニュー → **コネクト** で、作成したインテグレーションを追加する。配下のページにも共有が及ぶ。
4. `NOTION_API_TOKEN`（インテグレーションのシークレット）と `NOTION_DATABASE_ID`（データベース URL の 32 桁）を、上の設定手順と同じ方法で設定する。値は出力しない。どちらかが未設定のときは、ダッシュボードに「Notion の設定が未完了です」と表示し、記事ページは 404 になる。

### 操作

`/dashboard` の「記事の紐づけ」で、作品ごとに現在の紐づけ（ページ名）を確認し、データベースのタイトル一覧から選んで「紐づけを確認」→「確認して保存」を押す。解除は「解除」。ページ ID や URL の直接入力はできない。一覧は更新の新しい先頭 100 件までで、超える場合は画面に注記する。ページ一覧は 1 分間保持する。

保存時に Notion へ問い合わせ、ページが存在しアーカイブされていないこと、`NOTION_DATABASE_ID` のデータベースに属することを確認する。満たさなければ保存しない。Notion本文の公開可否と内容は最大5分のメモリキャッシュを使う。HTMLは共有キャッシュに置かない。期限後の取得に失敗したら古い本文は返さず503を返し、30秒後に再試行する。キャッシュは認証情報・データベース・ページで分離する。

### API

すべて `POST /api/dashboard/{action}`。本人のセッション、同一オリジン、`x-dashboard-csrf`、JSON 本文（64 KiB まで）を既存の API と同じ順で確認し、本人以外・未ログインは 401、CSRF や Origin の不一致は 403 で拒否する。応答は `no-store, private`。トークンと Notion の応答本文は、レスポンスにもログにも含めない（ログには HTTP ステータスだけを残す）。

| action | 入力 | 応答 | 主なエラー |
| --- | --- | --- | --- |
| `articles` | なし | `pages`（`id`、`title`）、`truncated`、`works`（`slug`、`title`、`pageId`） | 503 `notion_not_configured`、503 `article_unavailable`、429 |
| `article-link` | `slug`、`pageId`（32 桁の 16 進。ハイフンの有無は問わない） | `ok`、`slug`、`pageId`、`title` | 400 `article_input`、422 `article_not_found` / `article_not_in_database`、503、429 |
| `article-unlink` | `slug` | `ok`、`slug`（未設定でも成功） | 400 `article_input` |

`slug` は D1 の `works` テーブルにある作品だけを受け付ける。`articles` と `article-link` は Notion を呼ぶため、通常の 1 分 30 回とは別に、本人あたり 1 分 6 回の枠で制限する（ページ一覧がキャッシュにあるときは枠を使わない）。

## 作品の編集

`/dashboard` の「作品の編集」で、D1 の `works`（Home の代表作、`/hobby`、`/hobby/{slug}` に載せる作品）を一覧・追加・修正・削除する。公開ページはこのテーブルを読むだけで、書き込めるのは下記の API だけ。

### 操作

- 「作品を追加」で空の入力欄を開く。slug は追加のときだけ決められ、公開済みの URL を保つため後から変えられない。
- 各作品の「編集」で、作品名、区分、紹介文、担当、作成日、タグ（カンマ区切り）、リンク、Home の代表作の順、このサイトで試せる道具、詳細ページの「完成したもの・課題・判断と実装・結果」と関連リンクを直す。詳細ページの欄は、すべて埋めるか、まとめて外す。
- 「削除」→「削除する」で作品を消す。記事の紐づけも一緒に消え、元に戻せない。
- 保存前に画面と API の両方で同じ検証を行い、誤りのある欄を示す。D1 に保存されている値の形が合わず公開ページに出ていない作品は、一覧に注記を出す。
- 反映は次のリクエストから。作品ごとの OGP 画像は最大 24 時間前のものが表示される。

### API

記事の紐づけと同じく `POST /api/dashboard/{action}` で、本人のセッション、同一オリジン、`x-dashboard-csrf`、JSON 本文を確認する。上限は操作 API と同じ本人あたり1分30回。

| action | 入力 | 応答 | 主なエラー |
| --- | --- | --- | --- |
| `works` | なし | `works`（作品の各欄、`featuredOrder`、`problem`）、`tools`（選べる道具の `slug`、`title`） | 503 `not_configured` |
| `work-save` | `mode`（`create` / `update`）、`work` | `ok`、`work`（保存した値） | 400 `work_input_{欄}`、409 `work_exists` / `work_featured_taken`、404 `work_missing` |
| `work-delete` | `slug` | `ok`、`slug`（なくても成功） | 400 `work_input` |

入力の上限: slug 100 文字（英小文字・数字・ハイフン）、作品名 100、紹介文 400、担当 200、タグ 12 個（各 40 文字、重複不可）、URL 500（https のみ）、詳細ページの各欄 2,000、関連リンクの文言 60。代表作の順は 1〜3 で、ほかの作品と重ねられない。

## 年次観測記録の編集

`/dashboard#annual-editor` から年を選択し、テーマ・紹介・振り返り、目標（従来の計画）、活動記録を編集する。目標の並び順も変更できる。各目標に達成チェック項目を追加・編集・削除し、完了または未完了を切り替えられる。チェック状態は下書き保存または明示的な公開で永続化し、公開ページには完了件数と読み取り専用の状態を表示する。下書き保存は公開版に影響せず、「公開する」→「確認して公開」で現在の入力を公開スナップショットにする。非公開にしても保存済みの下書きは残る。2026年は活動記録を公開版に移行し、2027年は本人の確認前の目標案なので下書きのみ移行する。公開一覧・年別ページは公開版だけを読み込み、未公開年は404。

APIは既存と同じ本人認証・Origin・CSRF・64KiB制限を使用する。

- `years`: 原稿一覧、公開状態、改訂番号を返す。
- `year-save`: `mode: draft | publish | unpublish`、`revision`（新規はnull）、`draft`（非公開操作は `year`）を受け付ける。古い改訂番号で書き込むと409を返す。
- 公開時は必須項目、年に一致する実在日付（Temporal）、HTTPSまたはサイト内相対リンクを検証する。各目標の任意の `checklist` は最大20件、各項目はタイトル（120文字まで）と真偽値の `completed` を持つ。既存のチェック項目を持たない原稿は引き続き利用でき、D1のスキーマ変更は不要。

## Google カレンダーとの双方向同期（専用カレンダー）

年次記録の「日付付き計画」は D1 の `calendar_milestones` に保存する。開催日時が決まっていない抱負は既存の年次記録に残す。終日予定は Temporal.PlainDate、時刻付き予定は Temporal.Instant を使い、画面では JST に統一する。開始日の日本時間の年に掲載し、過去年の予定を成果へ自動変換しない。

### 接続設定

1. Google カレンダーで新しい専用のセカンダリカレンダー（例: Portfolio Plans）を作成する。メインカレンダーの公開範囲は変更しない。カレンダー自体は公開不要。
2. Google Cloud プロジェクトで Calendar API を有効化し、専用サービスアカウントを作成する。ドメイン全体の委任は不要。専用カレンダーだけをサービスアカウントのメールアドレスへ「予定の変更」権限で共有する。
3. サービスアカウントの鍵を用意し、Cloudflare Worker のシークレットとして以下を設定する。秘密鍵のJSONやPEMをリポジトリに置かない。シークレットを削除すれば接続を止められる。不要になった鍵は Google Cloud 側でも無効化する。

| シークレット | 値 |
| --- | --- |
| `CALENDAR_ID` | 専用カレンダーの ID（`@group.calendar.google.com` で終わるもの） |
| `CALENDAR_SERVICE_ACCOUNT_EMAIL` | 専用サービスアカウントのメールアドレス |
| `CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY` | PKCS#8 秘密鍵（PEM、改行付きまたはエスケープ改行） |

Google APIのアクセスは [サーバー間OAuth](https://developers.google.com/identity/protocols/oauth2/service-account) を使用し、署名済みJWTを短時間のアクセストークンに交換する。Calendar ID をサーバーで固定。メインカレンダーや任意のカレンダー ID は受け付けない。Google の ACL と専用アカウントで実際の権限を制限する。

### 操作

- `/dashboard#calendar-editor` で予定を追加・編集・下書き保存。公開操作は年次記録と同じく本人の明示確認が必要。対象年の年次記録も公開済みであることが条件。
- 「同期の差分を確認」で両側の作成・更新・削除を比較。該当する差分で「Google側を反映」または「Portfolio側を反映」を押して確認する。同期対象は下書きのみで、公開スナップショットには触れない。削除を同期しても公開版は個別に公開解除する。
- 最終同期内容と双方の内容を比較し、両方で変更された場合は競合として両案を表示する。GoogleのETagとD1のrevisionが差分確認後に変化したら409で拒否する。Googleへの作成IDは安定させ、書き込み成功後にD1が失敗しても再確認可能にする。
- 繰り返し、招待者付き、非公開・機密、通常の予定以外、検証不能な予定は取り込まず変更もしない。Googleの場所、参加者、会議URLなどは公開原稿に取り込まない。Google側の削除は下書き削除として扱う。Googleへの削除・変更は確認した1件のみ行う。カレンダー変更時は既存の別カレンダーの紐づけを変更しない。
- 初期版は確認付きの手動同期。認証の設定や公開を伴う完全自動同期は行わない。

APIは同じGitHub本人ログイン・Origin・CSRF・レート制限を利用し、`calendar-entries`、`calendar-save`、`calendar-preview`、`calendar-sync` を `POST /api/dashboard/{action}` から呼ぶ。Googleの秘密鍵・アクセストークンはレスポンスに含めない。

## 検索・承認・結果の照合

- 検索は確定した検索語を毎回 GitHub に送る。Gemma 4 に送るのは相談、画面内の会話履歴、検索で得た公開候補。リポジトリの説明は外部入力として扱い、モデルに検索や書き込みの実行権限を渡さない。最大5件を比較し、更新日と SPDX ライセンスの欠損は「不明」と表示する。ライセンスの実際の条件は GitHub のリポジトリで確認できる。
- 相談は1メッセージ2,000文字、会話履歴は最大6往復・合計12,000文字、検索語160文字。Issue 本文は8,000文字、JSON 本文は64 KiB。相談は1分に8回、操作 API は本人あたり1分に30回。ログイン試行は IP あたり1分に8回、全体で60回。GitHub 通信は各8秒、モデルの応答待ちは25秒。
- OAuth の state と PKCE verifier は D1 に10分間保持し、state は一度だけ使う。セッションは最大8時間で、ログアウト時は D1 の対応レコードを削除する。状態変更には同一オリジンとセッションごとの CSRF トークンを要求する。ログイン開始は同一オリジンのフォーム、コールバックは state で保護する。
- 操作を実行するには5分以内に、確認した内容で「承認して実行」を押す。編集へ戻ると確認 ID を破棄する。実行時は確定内容のハッシュとセッションを突き合わせ、D1 の条件付き更新で一回分だけ消費してから GitHub に送信する。同じ作成先、または同じ Issue 宛先・タイトルの処理中・結果不明の操作は重複実行を防ぎ、成功も10分間は重複を抑止する。
- Fork が `202 Accepted` の間は「作成中」と表示する。「状態を確認」で本人の作成先と元リポジトリの ID を照合する。接続切断、タイムアウト、GitHub の 5xx、Worker の中断などで結果が分からない場合は成否不明として扱い、書き込みを再送しない。GitHub で作成先・タイトル・時刻を照合し、未作成と判断できた場合のみ操作開始から5分経過後に未作成を記録できる。再実行する場合は新しい確認と承認が必要。照合済みの操作からは自動実行されない。
- 会話と Issue 本文は D1 に保存しない。実行状態、ハッシュ、宛先、Issue のタイトル、結果 URL は照合用に D1 に保存する。完了・失敗・照合済みの履歴は30日経過後のログイン処理で削除し、未解決の履歴は照合まで保持する。

## 検証

`npm test` は SQLite メモリデータベースに実際のマイグレーションを適用し、GitHub と Workers AI をモックする。次に `npx tsc --noEmit -p .`、`npx vp lint`、`npm run build` を実行する。

Notion 記事の紐づけは、同じテストで本人以外・CSRF・Origin の拒否、不正な slug とページ ID、データベース外・未公開・見つからないページの拒否、保存・上書き・解除、レート制限、Notion の未設定と取得失敗、トークンがレスポンスに含まれないことを、Notion の応答をモックして確認する。

実サービスを検証する許可を得たら、ログイン前の `/` と `/dashboard`、別アカウントの拒否、本人ログイン、検索語の確認を経た複数ターンの相談を確認する。書き込みは許可済みの検証対象を使い、非公開リポジトリの作成、本人所有リポジトリへの Issue 作成、公開 OSS の Fork がそれぞれ確認画面と承認を経て GitHub に反映されることを照合する。

### プロフィールのNotion実績

公開チェックが有効で、アーカイブ・ゴミ箱入りでないページだけを表示する。公開状態の再確認は最大5分ごとに行い、取得に失敗した場合に以前の実績を延長公開しない。失敗結果は30秒だけ保持し、HTMLは共有キャッシュに置かない。認証情報・データベースの変更時は以前のキャッシュを利用しない。
