// ポートフォリオに表示する内容。作品の紹介文は各リポジトリの README とコード、
// npm・crates.io の公開状況（2026年12月時点）をもとに書いている。
//
// 「TODO(#14)」の付いた箇所は、まだ決まっていない仮の値。公開前に見直す。

export const site = {
  brand: "UtakataKyosui",
  name: "泡沫 京水",
  role: "フロントエンドエンジニア",
  themeName: "Utakata’s Underwater Observatory",
  tagline: ["アイデアは、", "日常に転がっている。"],
  intro:
    "日常の面倒や不便をプログラムで解消し、ReactとTypeScriptを中心に使いやすい画面と仕組みを作っています。そこで得た知見や成果を共有しています。",
  copyright: "© 2026 UtakataKyosui",
} as const;

// 作品の詳細ページからも戻れるよう、トップページのパスを付けておく
export const navItems = [
  { label: "趣味の開発", href: "/hobby" },
  { label: "プロフィール", href: "/#profile" },
  { label: "お問い合わせ", href: "/#contact" },
] as const;

export const projectCategories = {
  app: "アプリ",
  library: "ライブラリ",
  tool: "開発・自動化ツール",
} as const;

export type Project = {
  /** 詳細ページの URL（/hobby/<slug>）と View Transition の名前に使う。リポジトリ名を小文字にしたもの */
  slug: string;
  title: string;
  category: keyof typeof projectCategories;
  description: string;
  role: string;
  /** 公開リポジトリの作成日を一覧の並び順に使う。 */
  startedOn: string;
  tags: ReadonlyArray<string>;
  href: string;
  /** このサイトで試せる道具（/utils-tools/<slug>）。公開済みのものだけ指定する */
  tool?: { slug: string; label: string };
  caseStudy?: {
    visual: "studio" | "dialog" | "gearmesh" | "plan";
    completed: string;
    challenge: string;
    implementation: string;
    outcome: string;
    resource: { label: string; href: string };
  };
};

export const projects: ReadonlyArray<Project> = [
  {
    slug: "zenn-book-studio",
    title: "Zenn Book Studio",
    category: "app",
    description:
      "Zennの記事と本を執筆し、同じMarkdownからWebの表示と技術書典向けの本文PDFを確認できるCMS。",
    role: "編集画面、原稿変換、プレビューの設計・実装",
    startedOn: "2026-11-28",
    tags: ["TypeScript", "React", "Typst", "Cloudflare Workers", "MCP"],
    href: "https://github.com/UtakataKyosui/zenn-book-studio",
    caseStudy: {
      visual: "studio",
      completed:
        "記事や本の章をWYSIWYGとMarkdownの両方で編集できます。編集画面からZennでの表示を確認し、本の本文は技術書典向けPDFとして確認できます。",
      challenge:
        "Zenn独自の記法を含む原稿をWYSIWYGで編集するときも、保存後に元の記法で表示できる必要があります。また、紙面にはZennとは異なる組版設定が必要です。",
      implementation:
        "原稿ライブラリでYAMLヘッダーを分離し、Zennの独自記法を編集時に保護して保存時に復元します。Web向けにはZennのエディターパッケージ、紙面向けにはTypstを使用し、原稿の変換処理をCMSの画面から切り出しました。",
      outcome:
        "サンプルの章を開くと、Zennのメッセージ記法を含む原稿を編集しながら、Zenn表示と本文PDFの両方へ同じ画面から進めます。公開ドキュメントにローカルでの利用手順があります。",
      resource: {
        label: "使い方を読む",
        href: "https://utakatakyosui.github.io/zenn-book-studio/",
      },
    },
  },
  {
    slug: "utakata-ui",
    title: "Utakata-UI",
    category: "library",
    description:
      "人とAIが同じコンポーネント仕様を参照してReactの画面を実装するためのUIフレームワーク。",
    role: "コンポーネントAPI、公開仕様、検証方法の設計・実装",
    startedOn: "2026-10-31",
    tags: ["React", "TypeScript", "Base UI", "Accessibility"],
    href: "https://github.com/UtakataKyosui/Utakata-UI",
    caseStudy: {
      visual: "dialog",
      completed:
        "Button、Field、DialogなどのReactコンポーネントと、その構成・Props・アクセシビリティ要件を記述した公開仕様を用意しました。",
      challenge:
        "UIを組み立てる人やAIが、見た目に加えてラベルの関連付けやキーボード操作を把握できる仕様が必要でした。",
      implementation:
        "Base UIで操作と状態を扱い、Lism CSSで余白や色などを調整できる構成にしました。Dialogでは名前を与える条件や閉じたときに起点へフォーカスを戻す動作も扱い、実装と公開仕様をテストで確認する形にしています。",
      outcome:
        "公開manifestからコンポーネントの構成や要件を確認でき、ドキュメントの実例から操作を試せます。テーマ変更後のコントラストなどは利用側で確認する範囲として案内しています。",
      resource: {
        label: "公開仕様のコードを見る",
        href: "https://github.com/UtakataKyosui/Utakata-UI/blob/main/packages/react/src/metadata/manifest.ts",
      },
    },
  },
  {
    slug: "entities-models",
    title: "entities-models",
    category: "library",
    description:
      "持ち物・服・定期タスク・支出予定を扱うTypeScriptのドメインモデル集。純粋関数とResultで業務ルールをアプリから切り離し、6パッケージをnpmで公開しています。",
    tags: ["TypeScript", "Zod", "Effect"],
    role: "ドメインモデルとパッケージの設計・実装",
    startedOn: "2026-12-01",
    href: "https://github.com/UtakataKyosui/entities-models",
  },
  {
    slug: "gearmesh",
    title: "GearMesh",
    category: "tool",
    description:
      "Rustの型にderiveを付けるだけで、TypeScriptの型定義とバリデーション、Zodスキーマを生成するクレート。crates.ioで公開しています。",
    role: "deriveマクロとTypeScript生成処理の設計・実装",
    startedOn: "2025-12-13",
    tags: ["Rust", "TypeScript", "proc-macro", "Zod"],
    href: "https://github.com/UtakataKyosui/GearMesh",
    caseStudy: {
      visual: "gearmesh",
      completed:
        "Rustで定義した構造体をもとにTypeScriptの型を出力します。設定に応じて実行時のバリデーション関数やZodスキーマも生成できます。",
      challenge:
        "RustのバックエンドとTypeScriptのUIで型を別々に管理すると、片方の変更をもう片方にも反映する必要があります。同じ数値型を使うID同士の区別や、実行時に値を確かめるルールも共有したいと考えました。",
      implementation:
        "対象の型をderiveで指定し、RustのnewtypeをTypeScriptのBranded Typeとして出力できるようにしました。Rust側で指定した型や検証ルールを生成に使い、ドキュメントコメントもJSDocへ引き継ぎます。",
      outcome:
        "公開READMEでは、RustのUserIdとUserから、IDの型を区別するTypeScriptの型定義を生成する例を確認できます。クレートはcrates.ioから入手できます。",
      resource: {
        label: "crates.ioで見る",
        href: "https://crates.io/crates/gear-mesh",
      },
    },
  },
  {
    slug: "gh-sync-issues",
    title: "gh-sync-issues",
    category: "tool",
    description:
      "GitHubのIssueをYAMLファイルと同期するGitHub CLI拡張。Sub-issueの親子関係とStacked PRの実装順もYAMLに書いてまとめて作成できます。",
    role: "Fork元のPython実装のGo移行と、Sub-issue・Stacked PR順・Projects連携の実装、AELによる契約検証の導入",
    startedOn: "2026-12-13",
    tags: ["Go", "GitHub CLI", "YAML", "AEL"],
    href: "https://github.com/UtakataKyosui/gh-sync-issues",
    caseStudy: {
      visual: "plan",
      completed:
        "YAMLに書いたIssueをpushすると、GitHubへまとめて作成・更新されます。idとparentでSub-issueの親子関係を張り、親Issueにstacked_prsを書くと、子Issueの実装順がStacked PR向けのリンク一覧として本文に入ります。マイルストーンやProjects v2の項目も同じファイルで扱えます。",
      challenge:
        "AIエージェントにIssueを作らせると、Sub-issueやStacked PRのように関係を持つIssueが増えます。1件ずつ作成すると親子や実装順の整合を保ちにくく、作る前に全体を見直す手段もありませんでした。",
      implementation:
        "Issueの一括同期を持つjrs65/gh-sync-issuesをForkし、Python 1ファイルの実装をGoへ移しました。そのうえで、YAMLの検証、Sub-issue、マイルストーン、Stacked PR順、Projects v2を機能ごとに追加しています。コマンドの仕様、YAMLの互換性、dry-runが書き込みをしないことはAELで契約として記述し、関数のシグネチャが変わると検出する構成にしました。テストはGitHubの代わりに偽のバックエンドを使い、オフラインで動かします。",
      outcome:
        "pushの前に-nで作成内容と順序を確認できます。シグネチャを変えるとコンパイルは通りますが、AELがdrift/signature-changedとして報告することを手順つきで確認しました。一方で、AELは関数の中身までは見ないため、テストの省略判断にはGoのテストキャッシュを使っています。Agent Skillも用意し、エージェントから使い方を読めるようにしています。",
      resource: {
        label: "AELの検証手順を読む",
        href: "https://github.com/UtakataKyosui/gh-sync-issues/blob/main/docs/ael.md",
      },
    },
  },
  {
    slug: "vercel-container-rust-backend-server",
    title: "生活タスク管理アプリ",
    category: "app",
    description:
      "タスクごとに必要な持ち物と前提タスクを登録し、準備が整うまで完了できないようにしたRust製のWebアプリ。Google連携とMCPエンドポイントを備え、Vercelのコンテナで動かしています。",
    tags: ["Rust", "Inertia", "React", "PostgreSQL", "MCP"],
    role: "タスクの完了条件とWebアプリの実装",
    startedOn: "2026-12-04",
    href: "https://github.com/UtakataKyosui/vercel-container-rust-backend-server",
  },
  {
    slug: "utakata-cc-mod",
    title: "utakata-cc-mod",
    category: "tool",
    description:
      "Claude Codeの動作をカスタマイズする28個のプラグイン集。タスク分解とSubAgentへの委譲、別エージェントによる差分レビューなどを組み合わせて使えます。",
    tags: ["Claude Code", "TypeScript", "Bun"],
    role: "Claude Code向けプラグインの実装",
    startedOn: "2026-10-03",
    href: "https://github.com/UtakataKyosui/utakata-cc-mod",
  },
  {
    slug: "gh-pj-synker",
    title: "gh-pj-synker",
    category: "tool",
    description:
      "条件を満たしたIssueとPull RequestだけをGitHub Projectsに追加するGitHub CLIの拡張機能。ローカルでもGitHub Actionsでも同じ設定で動きます。",
    tags: ["Go", "GitHub CLI", "GitHub Actions"],
    role: "GitHub CLI拡張と条件判定の実装",
    startedOn: "2026-11-08",
    href: "https://github.com/UtakataKyosui/gh-pj-synker",
  },
  {
    slug: "utakata-my-gas-ts",
    title: "utakata-my-gas-ts",
    category: "tool",
    description:
      "GmailとGoogleカレンダーの定型作業を、TypeScriptで書いたGoogle Apps Scriptで自動化。ビルド・テスト・CIは1つのリポジトリで共通にしています。",
    tags: ["TypeScript", "Google Apps Script", "Vitest"],
    role: "自動化スクリプトと開発環境の実装",
    startedOn: "2026-12-02",
    href: "https://github.com/UtakataKyosui/utakata-my-gas-ts",
  },
  {
    slug: "my-money-check-app",
    title: "my-money-check-app",
    category: "app",
    description:
      "生活の資金繰りを確認するためのWebアプリ。三井住友銀行の口座明細と楽天カードの利用明細のCSVを、月別・摘要別に整理して表示します。",
    tags: ["React", "TypeScript", "Vite", "Vitest"],
    role: "CSVの解析・集計ロジックと画面の実装",
    startedOn: "2026-11-25",
    href: "https://github.com/UtakataKyosui/my-money-check-app",
    tool: { slug: "money-check", label: "ブラウザーで試す（Money Check）" },
  },
];

// Home に載せる代表作。詳細ページを持つ作品が増えても最大3件を保つ
const selectedSlugs = ["zenn-book-studio", "utakata-ui", "gearmesh"];

export const selectedProjects = selectedSlugs.flatMap((slug) =>
  projects.filter((project) => project.slug === slug),
);

const projectsByDate = [...projects].sort((a, b) => b.startedOn.localeCompare(a.startedOn));

export function filterProjectsByCategory(category = "all") {
  return category === "all"
    ? projectsByDate
    : projectsByDate.filter((project) => project.category === category);
}

/** 区分ごとにまとめる。区分の順は projectCategories に従い、区分内は渡された順を保つ。空の区分は返さない */
export function groupProjectsByCategory(list: ReadonlyArray<Project>) {
  return Object.entries(projectCategories)
    .map(([key, label]) => ({
      key,
      label,
      projects: list.filter((project) => project.category === key),
    }))
    .filter((group) => group.projects.length > 0);
}

/** slug に対応する作品。見つからなければ undefined */
export function findProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export const profile = {
  quote:
    "「これ、めんどくさいし自動化したいな」「今どき、これって自分でやらなくてもいいよな」「プログラムでどうとでもなるよな」",
  philosophy: [
    "そんなことを思ったときが、私の個人開発の始まりです。日々の暮らしの中で、手間に感じた作業を一つずつプログラムに任せてみる。いわば、自分の生活の「局所最適化」を楽しんでいます。",
    "個人開発で使う技術は、自分で調べてみて、心から「これを使ってみたい」と思えたものを選んでいます。",
    "自分の暮らしに合わせて作ったものでも、そこで試した工夫や、うまくいかなかった理由は、誰かが別の課題を解くヒントになるかもしれません。そんな試行錯誤を持ち寄って、みんなで開発を楽しみながら、それぞれの課題を解決できるのが理想です。",
  ],
  currentActivity: "今は、個人開発で得た知見を共有するために、同人技術書を執筆しています。",
  stack: ["React", "TypeScript", "UIコンポーネント設計"],
} as const;

// 問い合わせ先。フォームは設けず、メールで受け付ける
export const contact = { email: "fill.ayaextech@gmail.com" } as const;

// GitHub プロフィールで公開しているリンクを共有する。
export const socials = [
  { label: "GitHub", href: "https://github.com/UtakataKyosui" },
  { label: "Zenn", href: "https://zenn.dev/ayaextech_fill" },
] as const;
