// Preview branch only. Public seed fixtures from D1 migrations, no connection to production.
import type { YearRecord } from "./year-records";
import { toProject } from "@/lib/works";
import type { Project } from "./portfolio";

const rows = [
  {
    "slug": "gh-sync-issues",
    "title": "gh-sync-issues",
    "category": "tool",
    "description": "GitHubのIssueをYAMLファイルと同期するGitHub CLI拡張。Sub-issueの親子関係とStacked PRの実装順もYAMLに書いてまとめて作成できます。",
    "role": "Fork元のPython実装のGo移行と、Sub-issue・Stacked PR順・Projects連携の実装、AELによる契約検証の導入",
    "started_on": "2026-12-13",
    "tags": "[\"Go\",\"GitHub CLI\",\"YAML\",\"AEL\"]",
    "href": "https://github.com/UtakataKyosui/gh-sync-issues",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": "plan",
    "case_completed": "YAMLに書いたIssueをpushすると、GitHubへまとめて作成・更新されます。idとparentでSub-issueの親子関係を張り、親Issueにstacked_prsを書くと、子Issueの実装順がStacked PR向けのリンク一覧として本文に入ります。マイルストーンやProjects v2の項目も同じファイルで扱えます。",
    "case_challenge": "AIエージェントにIssueを作らせると、Sub-issueやStacked PRのように関係を持つIssueが増えます。1件ずつ作成すると親子や実装順の整合を保ちにくく、作る前に全体を見直す手段もありませんでした。",
    "case_implementation": "Issueの一括同期を持つjrs65/gh-sync-issuesをForkし、Python 1ファイルの実装をGoへ移しました。そのうえで、YAMLの検証、Sub-issue、マイルストーン、Stacked PR順、Projects v2を機能ごとに追加しています。コマンドの仕様、YAMLの互換性、dry-runが書き込みをしないことはAELで契約として記述し、関数のシグネチャが変わると検出する構成にしました。テストはGitHubの代わりに偽のバックエンドを使い、オフラインで動かします。",
    "case_outcome": "pushの前に-nで作成内容と順序を確認できます。シグネチャを変えるとコンパイルは通りますが、AELがdrift/signature-changedとして報告することを手順つきで確認しました。一方で、AELは関数の中身までは見ないため、テストの省略判断にはGoのテストキャッシュを使っています。Agent Skillも用意し、エージェントから使い方を読めるようにしています。",
    "case_resource_label": "AELの検証手順を読む",
    "case_resource_href": "https://github.com/UtakataKyosui/gh-sync-issues/blob/main/docs/ael.md",
    "featured_order": null
  },
  {
    "slug": "vercel-container-rust-backend-server",
    "title": "生活タスク管理アプリ",
    "category": "app",
    "description": "タスクごとに必要な持ち物と前提タスクを登録し、準備が整うまで完了できないようにしたRust製のWebアプリ。Google連携とMCPエンドポイントを備え、Vercelのコンテナで動かしています。",
    "role": "タスクの完了条件とWebアプリの実装",
    "started_on": "2026-12-04",
    "tags": "[\"Rust\",\"Inertia\",\"React\",\"PostgreSQL\",\"MCP\"]",
    "href": "https://github.com/UtakataKyosui/vercel-container-rust-backend-server",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": null,
    "case_completed": null,
    "case_challenge": null,
    "case_implementation": null,
    "case_outcome": null,
    "case_resource_label": null,
    "case_resource_href": null,
    "featured_order": null
  },
  {
    "slug": "utakata-my-gas-ts",
    "title": "utakata-my-gas-ts",
    "category": "tool",
    "description": "GmailとGoogleカレンダーの定型作業を、TypeScriptで書いたGoogle Apps Scriptで自動化。ビルド・テスト・CIは1つのリポジトリで共通にしています。",
    "role": "自動化スクリプトと開発環境の実装",
    "started_on": "2026-12-02",
    "tags": "[\"TypeScript\",\"Google Apps Script\",\"Vitest\"]",
    "href": "https://github.com/UtakataKyosui/utakata-my-gas-ts",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": null,
    "case_completed": null,
    "case_challenge": null,
    "case_implementation": null,
    "case_outcome": null,
    "case_resource_label": null,
    "case_resource_href": null,
    "featured_order": null
  },
  {
    "slug": "entities-models",
    "title": "entities-models",
    "category": "library",
    "description": "持ち物・服・定期タスク・支出予定を扱うTypeScriptのドメインモデル集。純粋関数とResultで業務ルールをアプリから切り離し、6パッケージをnpmで公開しています。",
    "role": "ドメインモデルとパッケージの設計・実装",
    "started_on": "2026-12-01",
    "tags": "[\"TypeScript\",\"Zod\",\"Effect\"]",
    "href": "https://github.com/UtakataKyosui/entities-models",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": null,
    "case_completed": null,
    "case_challenge": null,
    "case_implementation": null,
    "case_outcome": null,
    "case_resource_label": null,
    "case_resource_href": null,
    "featured_order": null
  },
  {
    "slug": "zenn-book-studio",
    "title": "Zenn Book Studio",
    "category": "app",
    "description": "Zennの記事と本を執筆し、同じMarkdownからWebの表示と技術書典向けの本文PDFを確認できるCMS。",
    "role": "編集画面、原稿変換、プレビューの設計・実装",
    "started_on": "2026-11-28",
    "tags": "[\"TypeScript\",\"React\",\"Typst\",\"Cloudflare Workers\",\"MCP\"]",
    "href": "https://github.com/UtakataKyosui/zenn-book-studio",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": "studio",
    "case_completed": "記事や本の章をWYSIWYGとMarkdownの両方で編集できます。編集画面からZennでの表示を確認し、本の本文は技術書典向けPDFとして確認できます。",
    "case_challenge": "Zenn独自の記法を含む原稿をWYSIWYGで編集するときも、保存後に元の記法で表示できる必要があります。また、紙面にはZennとは異なる組版設定が必要です。",
    "case_implementation": "原稿ライブラリでYAMLヘッダーを分離し、Zennの独自記法を編集時に保護して保存時に復元します。Web向けにはZennのエディターパッケージ、紙面向けにはTypstを使用し、原稿の変換処理をCMSの画面から切り出しました。",
    "case_outcome": "サンプルの章を開くと、Zennのメッセージ記法を含む原稿を編集しながら、Zenn表示と本文PDFの両方へ同じ画面から進めます。公開ドキュメントにローカルでの利用手順があります。",
    "case_resource_label": "使い方を読む",
    "case_resource_href": "https://utakatakyosui.github.io/zenn-book-studio/",
    "featured_order": 1
  },
  {
    "slug": "my-money-check-app",
    "title": "my-money-check-app",
    "category": "app",
    "description": "生活の資金繰りを確認するためのWebアプリ。三井住友銀行の口座明細と楽天カードの利用明細のCSVを、月別・摘要別に整理して表示します。",
    "role": "CSVの解析・集計ロジックと画面の実装",
    "started_on": "2026-11-25",
    "tags": "[\"React\",\"TypeScript\",\"Vite\",\"Vitest\"]",
    "href": "https://github.com/UtakataKyosui/my-money-check-app",
    "tool_slug": "money-check",
    "tool_label": "ブラウザーで試す（Money Check）",
    "case_visual": null,
    "case_completed": null,
    "case_challenge": null,
    "case_implementation": null,
    "case_outcome": null,
    "case_resource_label": null,
    "case_resource_href": null,
    "featured_order": null
  },
  {
    "slug": "gh-pj-synker",
    "title": "gh-pj-synker",
    "category": "tool",
    "description": "条件を満たしたIssueとPull RequestだけをGitHub Projectsに追加するGitHub CLIの拡張機能。ローカルでもGitHub Actionsでも同じ設定で動きます。",
    "role": "GitHub CLI拡張と条件判定の実装",
    "started_on": "2026-11-08",
    "tags": "[\"Go\",\"GitHub CLI\",\"GitHub Actions\"]",
    "href": "https://github.com/UtakataKyosui/gh-pj-synker",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": null,
    "case_completed": null,
    "case_challenge": null,
    "case_implementation": null,
    "case_outcome": null,
    "case_resource_label": null,
    "case_resource_href": null,
    "featured_order": null
  },
  {
    "slug": "utakata-ui",
    "title": "Utakata-UI",
    "category": "library",
    "description": "人とAIが同じコンポーネント仕様を参照してReactの画面を実装するためのUIフレームワーク。",
    "role": "コンポーネントAPI、公開仕様、検証方法の設計・実装",
    "started_on": "2026-10-31",
    "tags": "[\"React\",\"TypeScript\",\"Base UI\",\"Accessibility\"]",
    "href": "https://github.com/UtakataKyosui/Utakata-UI",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": "dialog",
    "case_completed": "Button、Field、DialogなどのReactコンポーネントと、その構成・Props・アクセシビリティ要件を記述した公開仕様を用意しました。",
    "case_challenge": "UIを組み立てる人やAIが、見た目に加えてラベルの関連付けやキーボード操作を把握できる仕様が必要でした。",
    "case_implementation": "Base UIで操作と状態を扱い、Lism CSSで余白や色などを調整できる構成にしました。Dialogでは名前を与える条件や閉じたときに起点へフォーカスを戻す動作も扱い、実装と公開仕様をテストで確認する形にしています。",
    "case_outcome": "公開manifestからコンポーネントの構成や要件を確認でき、ドキュメントの実例から操作を試せます。テーマ変更後のコントラストなどは利用側で確認する範囲として案内しています。",
    "case_resource_label": "公開仕様のコードを見る",
    "case_resource_href": "https://github.com/UtakataKyosui/Utakata-UI/blob/main/packages/react/src/metadata/manifest.ts",
    "featured_order": 2
  },
  {
    "slug": "utakata-cc-mod",
    "title": "utakata-cc-mod",
    "category": "tool",
    "description": "Claude Codeの動作をカスタマイズする28個のプラグイン集。タスク分解とSubAgentへの委譲、別エージェントによる差分レビューなどを組み合わせて使えます。",
    "role": "Claude Code向けプラグインの実装",
    "started_on": "2026-10-03",
    "tags": "[\"Claude Code\",\"TypeScript\",\"Bun\"]",
    "href": "https://github.com/UtakataKyosui/utakata-cc-mod",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": null,
    "case_completed": null,
    "case_challenge": null,
    "case_implementation": null,
    "case_outcome": null,
    "case_resource_label": null,
    "case_resource_href": null,
    "featured_order": null
  },
  {
    "slug": "gearmesh",
    "title": "GearMesh",
    "category": "tool",
    "description": "Rustの型にderiveを付けるだけで、TypeScriptの型定義とバリデーション、Zodスキーマを生成するクレート。crates.ioで公開しています。",
    "role": "deriveマクロとTypeScript生成処理の設計・実装",
    "started_on": "2025-12-13",
    "tags": "[\"Rust\",\"TypeScript\",\"proc-macro\",\"Zod\"]",
    "href": "https://github.com/UtakataKyosui/GearMesh",
    "tool_slug": null,
    "tool_label": null,
    "case_visual": "gearmesh",
    "case_completed": "Rustで定義した構造体をもとにTypeScriptの型を出力します。設定に応じて実行時のバリデーション関数やZodスキーマも生成できます。",
    "case_challenge": "RustのバックエンドとTypeScriptのUIで型を別々に管理すると、片方の変更をもう片方にも反映する必要があります。同じ数値型を使うID同士の区別や、実行時に値を確かめるルールも共有したいと考えました。",
    "case_implementation": "対象の型をderiveで指定し、RustのnewtypeをTypeScriptのBranded Typeとして出力できるようにしました。Rust側で指定した型や検証ルールを生成に使い、ドキュメントコメントもJSDocへ引き継ぎます。",
    "case_outcome": "公開READMEでは、RustのUserIdとUserから、IDの型を区別するTypeScriptの型定義を生成する例を確認できます。クレートはcrates.ioから入手できます。",
    "case_resource_label": "crates.ioで見る",
    "case_resource_href": "https://crates.io/crates/gear-mesh",
    "featured_order": 3
  }
];
const toProjects = (values: typeof rows): Project[] => values.flatMap((row) => {
  const project = toProject(row);
  return project ? [project] : [];
});
export const previewWorks = toProjects(rows);
export const previewFeatured = toProjects(rows.filter((row) => row.featured_order !== null)
  .sort((a, b) => (a.featured_order ?? 0) - (b.featured_order ?? 0)).slice(0, 3));
export const previewYears: YearRecord[] = [
  {
    "year": 2026,
    "theme": "日常のアイデアを、動く仕組みに。",
    "introduction": "個人開発で出会った課題から、UI、開発ツール、執筆環境、生活の自動化へと取り組みを広げた一年。",
    "summary": "日常の手間を減らすアプリだけでなく、作る過程そのものを楽にする仕組みに取り組んだ。UIの公開仕様やAgentの開発環境、技術文書など、得た知見を再利用できる形にして共有してきた。",
    "plans": [
      {
        "period": "12月・年末",
        "title": "一年の活動を公開する",
        "description": "公開作品や開発の知見を年次記録として整理し、次年度の取り組みにつなげる。"
      }
    ],
    "achievements": [
      {
        "date": "2026-01-03",
        "category": "生活 / 自動化",
        "title": "LifeManageLLMAction",
        "description": "商品情報の取得・カレンダーへの登録・期限通知を自動化する仕組みを試した。現在はアーカイブされている実験。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/LifeManageLLMAction"
        }
      },
      {
        "date": "2026-02-26",
        "category": "ネイティブ / Rust",
        "title": "tauri-plugin-alarm-android",
        "description": "AndroidのAlarmManagerをTauriから利用し、指定した時刻にシステム通知を表示するプラグインを開発した。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/tauri-plugin-alarm-android"
        }
      },
      {
        "date": "2026-06-28",
        "category": "開発ツール",
        "title": "ryoiki",
        "description": "Jujutsu（jj）のワークスペースを作成・移動・管理するRust製CLIに取り組んだ。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/ryoiki"
        }
      },
      {
        "date": "2026-07-30",
        "category": "ネイティブ / 型安全性",
        "title": "tauri-invoke-binding",
        "description": "TauriのRustとTypeScript間のIPCを型安全に扱うライブラリを開発。エラー処理やテスト境界を整えた（pre-alpha）。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/tauri-invoke-binding"
        }
      },
      {
        "date": "2026-09-11",
        "category": "執筆 / 組版",
        "title": "TechBooks",
        "description": "Zennの原稿を複製せず、Markdownから印刷・配布向けPDFを組版する環境を構築した。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/TechBooks"
        }
      },
      {
        "date": "2026-09-19",
        "category": "品質保証",
        "title": "documentlint",
        "description": "textlint、Markdownの検査、用語辞書などを統合し、技術文書の品質を確認するツールに取り組んだ。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/documentlint"
        }
      },
      {
        "date": "2026-10-03",
        "category": "Agent / 開発ツール",
        "title": "utakata-cc-mod",
        "description": "Claude Codeの動作をカスタマイズするプラグイン集。タスク分解、委譲、差分レビューなどを組み合わせる開発基盤に取り組んだ。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/utakata-cc-mod"
        }
      },
      {
        "date": "2026-10-31",
        "category": "UI / ライブラリ",
        "title": "Utakata-UI",
        "description": "人とAIが同じ仕様からReact UIを組み立てられるよう、コンポーネントのAPI、アクセシビリティ要件、検証方法を整備した。",
        "link": {
          "label": "作品詳細",
          "href": "/hobby/utakata-ui"
        }
      },
      {
        "date": "2026-11-08",
        "category": "開発ツール",
        "title": "gh-pj-synker",
        "description": "条件に合うIssue・Pull RequestをGitHub Projectsへ追加するCLI拡張を作った。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/gh-pj-synker"
        }
      },
      {
        "date": "2026-11-28",
        "category": "執筆 / Webアプリ",
        "title": "Zenn Book Studio",
        "description": "同じMarkdownからZenn表示と技術書典向け本文PDFを確認できる執筆環境を開発した。",
        "link": {
          "label": "作品詳細",
          "href": "/hobby/zenn-book-studio"
        }
      },
      {
        "date": "2026-12-01",
        "category": "設計 / ライブラリ",
        "title": "entities-models",
        "description": "持ち物、服、定期タスク、支出予定などの業務ルールをTypeScriptのドメインモデルとして切り出した。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/entities-models"
        }
      },
      {
        "date": "2026-12-04",
        "category": "生活 / Webアプリ",
        "title": "生活タスク管理アプリ",
        "description": "必要な持ち物や前提タスクを扱い、準備が整うまで完了できない仕組みをRustで実装した。",
        "link": {
          "label": "公開リポジトリ",
          "href": "https://github.com/UtakataKyosui/vercel-container-rust-backend-server"
        }
      },
      {
        "date": "2026-12-26",
        "category": "知見の共有",
        "title": "Utakata Develop Guide",
        "description": "TypeScript Web、Tauri、Go、Rust、Agentハーネス、品質保証の開発ガイドをCloudflare Workersで公開した。",
        "link": {
          "label": "開発ガイドを読む",
          "href": "https://utakata-develop-guide.utakata.workers.dev/"
        }
      }
    ]
  }
];
