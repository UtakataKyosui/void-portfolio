/** 公開を許可した年次記録だけを登録する。私的な予定や未確認の成果は載せない。 */
export type YearChecklistItem = {
  title: string;
  completed: boolean;
};

export type YearPlan = {
  period: string;
  title: string;
  description: string;
  href?: string;
  /** 旧原稿にはなくてもよい。達成に向けた項目と本人が記録した完了状態。 */
  checklist?: ReadonlyArray<YearChecklistItem>;
};

export type YearAchievement = {
  date: string;
  category: string;
  title: string;
  description: string;
  link: { label: string; href: string };
};

export type YearRecord = {
  year: number;
  theme: string;
  introduction: string;
  summary: string;
  plans: ReadonlyArray<YearPlan>;
  achievements: ReadonlyArray<YearAchievement>;
};

export const yearRecords: ReadonlyArray<YearRecord> = [
  {
    year: 2026,
    theme: "日常のアイデアを、動く仕組みに。",
    introduction:
      "個人開発で出会った課題から、UI、開発ツール、執筆環境、生活の自動化へと取り組みを広げた一年。",
    summary:
      "日常の手間を減らすアプリだけでなく、作る過程そのものを楽にする仕組みに取り組んだ。UIの公開仕様やAgentの開発環境、技術文書など、得た知見を再利用できる形にして共有してきた。",
    plans: [
      {
        period: "12月・年末",
        title: "一年の活動を公開する",
        description: "公開作品や開発の知見を年次記録として整理し、次年度の取り組みにつなげる。",
      },
    ],
    // 日付は作品データの公開リポジトリ作成日、または公開日。リリース日とは区別する。
    achievements: [
      {
        date: "2026-01-03",
        category: "生活 / 自動化",
        title: "LifeManageLLMAction",
        description:
          "商品情報の取得・カレンダーへの登録・期限通知を自動化する仕組みを試した。現在はアーカイブされている実験。",
        link: {
          label: "公開リポジトリ",
          href: "https://github.com/UtakataKyosui/LifeManageLLMAction",
        },
      },
      {
        date: "2026-02-26",
        category: "ネイティブ / Rust",
        title: "tauri-plugin-alarm-android",
        description:
          "AndroidのAlarmManagerをTauriから利用し、指定した時刻にシステム通知を表示するプラグインを開発した。",
        link: {
          label: "公開リポジトリ",
          href: "https://github.com/UtakataKyosui/tauri-plugin-alarm-android",
        },
      },
      {
        date: "2026-06-28",
        category: "開発ツール",
        title: "ryoiki",
        description: "Jujutsu（jj）のワークスペースを作成・移動・管理するRust製CLIに取り組んだ。",
        link: { label: "公開リポジトリ", href: "https://github.com/UtakataKyosui/ryoiki" },
      },
      {
        date: "2026-07-30",
        category: "ネイティブ / 型安全性",
        title: "tauri-invoke-binding",
        description:
          "TauriのRustとTypeScript間のIPCを型安全に扱うライブラリを開発。エラー処理やテスト境界を整えた（pre-alpha）。",
        link: {
          label: "公開リポジトリ",
          href: "https://github.com/UtakataKyosui/tauri-invoke-binding",
        },
      },
      {
        date: "2026-09-11",
        category: "執筆 / 組版",
        title: "TechBooks",
        description:
          "Zennの原稿を複製せず、Markdownから印刷・配布向けPDFを組版する環境を構築した。",
        link: { label: "公開リポジトリ", href: "https://github.com/UtakataKyosui/TechBooks" },
      },
      {
        date: "2026-09-19",
        category: "品質保証",
        title: "documentlint",
        description:
          "textlint、Markdownの検査、用語辞書などを統合し、技術文書の品質を確認するツールに取り組んだ。",
        link: { label: "公開リポジトリ", href: "https://github.com/UtakataKyosui/documentlint" },
      },
      {
        date: "2026-10-03",
        category: "Agent / 開発ツール",
        title: "utakata-cc-mod",
        description:
          "Claude Codeの動作をカスタマイズするプラグイン集。タスク分解、委譲、差分レビューなどを組み合わせる開発基盤に取り組んだ。",
        link: { label: "公開リポジトリ", href: "https://github.com/UtakataKyosui/utakata-cc-mod" },
      },
      {
        date: "2026-10-31",
        category: "UI / ライブラリ",
        title: "Utakata-UI",
        description:
          "人とAIが同じ仕様からReact UIを組み立てられるよう、コンポーネントのAPI、アクセシビリティ要件、検証方法を整備した。",
        link: { label: "作品詳細", href: "/hobby/utakata-ui" },
      },
      {
        date: "2026-11-08",
        category: "開発ツール",
        title: "gh-pj-synker",
        description: "条件に合うIssue・Pull RequestをGitHub Projectsへ追加するCLI拡張を作った。",
        link: { label: "公開リポジトリ", href: "https://github.com/UtakataKyosui/gh-pj-synker" },
      },
      {
        date: "2026-11-28",
        category: "執筆 / Webアプリ",
        title: "Zenn Book Studio",
        description:
          "同じMarkdownからZenn表示と技術書典向け本文PDFを確認できる執筆環境を開発した。",
        link: { label: "作品詳細", href: "/hobby/zenn-book-studio" },
      },
      {
        date: "2026-12-01",
        category: "設計 / ライブラリ",
        title: "entities-models",
        description:
          "持ち物、服、定期タスク、支出予定などの業務ルールをTypeScriptのドメインモデルとして切り出した。",
        link: { label: "公開リポジトリ", href: "https://github.com/UtakataKyosui/entities-models" },
      },
      {
        date: "2026-12-04",
        category: "生活 / Webアプリ",
        title: "生活タスク管理アプリ",
        description:
          "必要な持ち物や前提タスクを扱い、準備が整うまで完了できない仕組みをRustで実装した。",
        link: {
          label: "公開リポジトリ",
          href: "https://github.com/UtakataKyosui/vercel-container-rust-backend-server",
        },
      },
      {
        date: "2026-12-26",
        category: "知見の共有",
        title: "Utakata Develop Guide",
        description:
          "TypeScript Web、Tauri、Go、Rust、Agentハーネス、品質保証の開発ガイドをCloudflare Workersで公開した。",
        link: {
          label: "開発ガイドを読む",
          href: "https://utakata-develop-guide.utakata.workers.dev/",
        },
      },
    ],
  },
  {
    year: 2027,
    theme: "作ることを、もっと楽しく。",
    introduction:
      "日常の面倒を一つずつ解消しながら、人とAI Agentが同じ環境で開発し、知見を共有できる仕組みを育てたい。",
    summary: "",
    // 予定は確定した納期ではなく、2027年に取り組みたいテーマ。本人の確認後に公開する。
    plans: [
      {
        period: "通年",
        title: "AI Agentと開発する環境を育てる",
        description:
          "開発ガイドを実例と検証手順で充実させ、TypeScript、Tauri、Go、Rustの環境を再現できるようにする。",
        href: "https://utakata-develop-guide.utakata.workers.dev/",
      },
      {
        period: "前半（目安）",
        title: "Utakata-UIをさらに育てる",
        description:
          "実装者とAgentの両方に扱いやすいUI仕様、アクセシビリティ、検証やドキュメントを磨く。",
        href: "https://github.com/UtakataKyosui/Utakata-UI",
      },
      {
        period: "通年",
        title: "暮らしの小さな課題をプロダクトにする",
        description: "日常の不便を見つけ、最小限の機能から作り、実際に使いながら改善する。",
        href: "/hobby",
      },
      {
        period: "通年",
        title: "作って得た知見を届ける",
        description: "開発の工夫や失敗から得た学びを技術記事や同人技術書として共有する。",
        href: "https://zenn.dev/ayaextech_fill",
      },
    ],
    achievements: [],
  },
];
