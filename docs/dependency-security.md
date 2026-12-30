# 依存関係のセキュリティ確認（2026-12-31）

## 結果と対処

Cloudflare security-audit の依存関係チェック（OSV）と npm audit を、公開 npm レジストリにあるロック済みパッケージ名・バージョンだけで実施した。開始時は npm audit 9件（High 1 / Moderate 7 / Low 1）、OSVでは4パッケージの8アドバイザリー。npm audit は親依存への伝播も1件ずつ数えるため、同じ意味の件数ではない。

| パッケージ（更新前 → 更新後） | 影響・判断 | アドバイザリー |
| --- | --- | --- |
| vite-plus 1.9.0 → 1.12.0 | 開発・CIツールの信頼できないリポジトリやレジストリ設定に関するHigh。公開WorkerのHTTP経路とは異なるが開発環境を守るため優先。Vite core aliasも1.12.0が依存する8.4.5000へ合わせる。 | [GHSA-w3fr-4c3g-xhw3](https://github.com/advisories/GHSA-w3fr-4c3g-xhw3), [GHSA-9hp4-wvx6-pwcw](https://github.com/advisories/GHSA-9hp4-wvx6-pwcw), [GHSA-h9gv-f842-2hfx](https://github.com/advisories/GHSA-h9gv-f842-2hfx), [GHSA-ff83-cvp9-h5h3](https://github.com/advisories/GHSA-ff83-cvp9-h5h3), [GHSA-wjh6-3hx9-jchm](https://github.com/advisories/GHSA-wjh6-3hx9-jchm) |
| hono 4.13.24 → 4.13.26 | AWS Lambdaアダプターの低重要度の問題。本プロジェクトはCloudflare Workersを対象としているが、修正版は同一メジャーなので更新。 | [GHSA-fchq-xxfc-3c5m](https://github.com/advisories/GHSA-fchq-xxfc-3c5m) |
| minimatch 11.0.12 → 11.0.31 | Voidからの推移依存。信頼されないglobパターンに対するCPU消費の問題。公開HTTP入力からの到達は確認できていない。現行の依存範囲内で更新。 | [GHSA-p9q2-3w37-w9wr](https://github.com/advisories/GHSA-p9q2-3w37-w9wr) |
| esbuild 0.18.20 → 0.25.12（旧ローダーに限定） | `void → drizzle-kit → @esbuild-kit/esm-loader → @esbuild-kit/core-utils → esbuild`。問題は旧esbuildの開発サーバー。実際の公開アーカイブをロックファイルのintegrityと照合し、core-utilsの操作は同期・非同期transformであると確認した。対応パッケージは保守終了かつ最新Drizzle Kitにも残るため、旧ローダーのesbuildだけを上書きする。 | [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) |

## 更新後の確認

| スキャナー | 更新前 | 更新後 |
| --- | --- | --- |
| npm audit | 9（High 1 / Moderate 7 / Low 1） | 0 |
| OSV（security-audit Skill） | 8アドバイザリー | 0 |

既存のテストは直接 Vitest API をimportしているため、Vite+ 1.12.0と同じ既存のVitest 5.1.2を開発依存に明示し、重複する実行用依存は追加しない。

## 限定overrideの扱い

`@esbuild-kit/core-utils@3.3.2` のみを対象とする。宣言された互換範囲外のため、0.25.12で同期・非同期のTypeScript変換とソースマップ、実際に解決されるバージョンを回帰テストする。利用側のDrizzle Kitが旧ローダーを除去したらoverrideと専用テストを削除する。

VoidやReactなどの無関係な直接依存の一括更新、`npm audit fix --force`、運用中DBへの変更は行わない。

## 再確認

- 公開依存の照会は本人の承認を得て行う。
- `npm audit --package-lock-only --ignore-scripts --json`
- `node .agents/skills/security-audit/deps/scan-deps.cjs --repo . --out <repo外の出力先> --advisories --yes`
- `npm test`、`npx vp lint`、`npx tsc --noEmit -p .`、`npm run build`。

監査時点の既知アドバイザリーを確認したものであり、実行環境への侵入や実際の悪用を確認したわけではない。依存情報・Advisory DBは時間とともに変わるため、継続的に確認する。
