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
| `DB` | Void が管理する Cloudflare D1 バインディング |
| `AI` | Workers AI バインディング |

OAuth トークンは Worker で AES-256-GCM により暗号化して D1 のセッションに保存する。鍵は OAuth クライアントシークレットとランダムなセッション Cookie から HKDF で導出する。D1 には Cookie のハッシュのみを保存し、ブラウザや AI に OAuth トークンを渡さない。クライアントシークレットを変更した場合は再ログインする。期限切れセッションは次回のログイン開始時に削除する。

ログアウトすると該当セッションと暗号文が削除される。GitHub 側の認可も取り消すには **Settings → Applications → Authorized OAuth Apps** を使う。すべてのアプリセッションを直ちに失効させる場合は D1 の `dashboard_sessions` を空にする。

[Void のシークレット管理](https://void.cloud/reference/cli/secrets)・[Workers AI Gemma 4](https://developers.cloudflare.com/ai/models/@cf/google/gemma-4-26b-a4b-it/)

## 検索・承認・結果の照合

- 検索は確定した検索語を毎回 GitHub に送る。Gemma 4 に送るのは相談、画面内の会話履歴、検索で得た公開候補。リポジトリの説明は外部入力として扱い、モデルに検索や書き込みの実行権限を渡さない。最大5件を比較し、更新日と SPDX ライセンスの欠損は「不明」と表示する。ライセンスの実際の条件は GitHub のリポジトリで確認できる。
- 相談は1メッセージ2,000文字、会話履歴は最大6往復・合計12,000文字、検索語160文字。Issue 本文は8,000文字、JSON 本文は64 KiB。相談は1分に8回、操作 API は本人あたり1分に30回。ログイン試行は IP あたり1分に8回、全体で60回。GitHub 通信は各8秒、モデルの応答待ちは25秒。
- OAuth の state と PKCE verifier は D1 に10分間保持し、state は一度だけ使う。セッションは最大8時間で、ログアウト時は D1 の対応レコードを削除する。状態変更には同一オリジンとセッションごとの CSRF トークンを要求する。ログイン開始は同一オリジンのフォーム、コールバックは state で保護する。
- 操作を実行するには5分以内に、確認した内容で「承認して実行」を押す。編集へ戻ると確認 ID を破棄する。実行時は確定内容のハッシュとセッションを突き合わせ、D1 の条件付き更新で一回分だけ消費してから GitHub に送信する。同じ作成先、または同じ Issue 宛先・タイトルの処理中・結果不明の操作は重複実行を防ぎ、成功も10分間は重複を抑止する。
- Fork が `202 Accepted` の間は「作成中」と表示する。「状態を確認」で本人の作成先と元リポジトリの ID を照合する。接続切断、タイムアウト、GitHub の 5xx、Worker の中断などで結果が分からない場合は成否不明として扱い、書き込みを再送しない。GitHub で作成先・タイトル・時刻を照合し、未作成と判断できた場合のみ操作開始から5分経過後に未作成を記録できる。再実行する場合は新しい確認と承認が必要。照合済みの操作からは自動実行されない。
- 会話と Issue 本文は D1 に保存しない。実行状態、ハッシュ、宛先、Issue のタイトル、結果 URL は照合用に D1 に保存する。完了・失敗・照合済みの履歴は30日経過後のログイン処理で削除し、未解決の履歴は照合まで保持する。

## 検証

`npm test` は SQLite メモリデータベースに実際のマイグレーションを適用し、GitHub と Workers AI をモックする。次に `npx tsc --noEmit -p .`、`npx vp lint`、`npm run build` を実行する。

実サービスを検証する許可を得たら、ログイン前の `/` と `/dashboard`、別アカウントの拒否、本人ログイン、検索語の確認を経た複数ターンの相談を確認する。書き込みは許可済みの検証対象を使い、非公開リポジトリの作成、本人所有リポジトリへの Issue 作成、公開 OSS の Fork がそれぞれ確認画面と承認を経て GitHub に反映されることを照合する。
