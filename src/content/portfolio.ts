// ポートフォリオに表示する内容。作品の紹介文は各リポジトリの README とコード、
// npm・crates.io の公開状況（2026年12月時点）をもとに書いている。
//
// 「TODO(#14)」の付いた箇所は、まだ決まっていない仮の値。公開前に見直す。

export const site = {
  brand: "UtakataKyosui",
  name: "泡沫 京水",
  // TODO(#14): 肩書きは作品の傾向から書いた仮の文言
  role: "TypeScript と Rust でつくる開発者",
  intro:
    "UIフレームワーク、ドメインモデル、開発ツールを中心に作っています。作ったものの多くは npm と crates.io で公開しています。",
  // TODO(#14): 受け付けている相談の種類が決まったら書き換える
  availability: "個人開発の作品集",
  copyright: "© 2026 UtakataKyosui",
} as const;

// 作品の詳細ページからも戻れるよう、トップページのパスを付けておく
export const navItems = [
  { label: "Works", href: "/#works" },
  { label: "Profile", href: "/#profile" },
  { label: "Contact", href: "/#contact" },
] as const;

export type Project = {
  /** 詳細ページの URL（/works/<slug>）と View Transition の名前に使う。リポジトリ名を小文字にしたもの */
  slug: string;
  title: string;
  description: string;
  tags: ReadonlyArray<string>;
  href: string;
  linkLabel: string;
};

// TODO(#14): 載せる作品の数と並び順は未定。今は下書きの8件をすべて並べている。
export const projects: ReadonlyArray<Project> = [
  {
    slug: "zenn-book-studio",
    title: "Zenn Book Studio",
    description:
      "Zennの記事と本をWYSIWYGで編集し、同じMarkdownからZennの表示と技術書典向けの本文PDFを確認できるCMS。Cloudflare Workers版とMCPサーバーも用意し、4つのパッケージをnpmで公開しています。",
    tags: ["TypeScript", "React", "Typst", "Cloudflare Workers", "MCP"],
    href: "https://github.com/UtakataKyosui/zenn-book-studio",
    linkLabel: "リポジトリを見る",
  },
  {
    slug: "utakata-ui",
    title: "Utakata-UI",
    description:
      "Lism CSSとBase UIを基盤にした、ReactとTypeScript向けのUIフレームワーク。アクセシビリティを標準で組み込み、AIも仕様どおりに実装できるよう公開仕様をまとめています。",
    tags: ["React", "TypeScript", "Base UI", "Accessibility"],
    href: "https://github.com/UtakataKyosui/Utakata-UI",
    linkLabel: "リポジトリを見る",
  },
  {
    slug: "entities-models",
    title: "entities-models",
    description:
      "持ち物・服・定期タスク・支出予定を扱うTypeScriptのドメインモデル集。純粋関数とResultで業務ルールをアプリから切り離し、6パッケージをnpmで公開しています。",
    tags: ["TypeScript", "Zod", "Effect"],
    href: "https://github.com/UtakataKyosui/entities-models",
    linkLabel: "リポジトリを見る",
  },
  {
    slug: "gearmesh",
    title: "gear-mesh",
    description:
      "Rustの型にderiveを付けるだけで、TypeScriptの型定義とバリデーション、Zodスキーマを生成するクレート。crates.ioで公開しています。",
    tags: ["Rust", "TypeScript", "proc-macro", "Zod"],
    href: "https://github.com/UtakataKyosui/GearMesh",
    linkLabel: "リポジトリを見る",
  },
  {
    // TODO(#14): 表示名は未定（リポジトリ名は vercel-container-rust-backend-server）
    slug: "vercel-container-rust-backend-server",
    title: "生活タスク管理アプリ（仮称）",
    description:
      "タスクごとに必要な持ち物と前提タスクを登録し、準備が整うまで完了できないようにしたRust製のWebアプリ。Google連携とMCPエンドポイントを備え、Vercelのコンテナで動かしています。",
    tags: ["Rust", "Inertia", "React", "PostgreSQL", "MCP"],
    href: "https://github.com/UtakataKyosui/vercel-container-rust-backend-server",
    linkLabel: "リポジトリを見る",
  },
  {
    slug: "utakata-cc-mod",
    title: "utakata-cc-mod",
    description:
      "Claude Codeの動作をカスタマイズする28個のプラグイン集。タスク分解とSubAgentへの委譲、別エージェントによる差分レビューなどを組み合わせて使えます。",
    tags: ["Claude Code", "TypeScript", "Bun"],
    href: "https://github.com/UtakataKyosui/utakata-cc-mod",
    linkLabel: "リポジトリを見る",
  },
  {
    slug: "gh-pj-synker",
    title: "gh-pj-synker",
    description:
      "条件を満たしたIssueとPull RequestだけをGitHub Projectsに追加するGitHub CLIの拡張機能。ローカルでもGitHub Actionsでも同じ設定で動きます。",
    tags: ["Go", "GitHub CLI", "GitHub Actions"],
    href: "https://github.com/UtakataKyosui/gh-pj-synker",
    linkLabel: "リポジトリを見る",
  },
  {
    slug: "utakata-my-gas-ts",
    title: "utakata-my-gas-ts",
    description:
      "GmailとGoogleカレンダーの定型作業を、TypeScriptで書いたGoogle Apps Scriptで自動化。ビルド・テスト・CIは1つのリポジトリで共通にしています。",
    tags: ["TypeScript", "Google Apps Script", "Vitest"],
    href: "https://github.com/UtakataKyosui/utakata-my-gas-ts",
    linkLabel: "リポジトリを見る",
  },
];

/** slug に対応する作品。見つからなければ undefined */
export function findProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export const profile = {
  // TODO(#14): 自己紹介は作品の内容から書いた仮の文。経歴や所属は本人の言葉で書き直す
  bio: "TypeScript と Rust を中心に、使う人が迷わないUIと、アプリから切り離せるドメインモデル、日々の開発を楽にするツールを作っています。最近は Claude Code や MCP を使って、AIエージェントと一緒に開発する仕組みづくりにも取り組んでいます。",
  summary: "GitHub: UtakataKyosui",
  stack: ["TypeScript", "React", "Rust", "Cloudflare Workers", "Claude Code / MCP"],
} as const;

// TODO(#14): GitHub 以外のアカウントを載せるなら追加する
export const socials = [{ label: "GitHub", href: "https://github.com/UtakataKyosui" }] as const;
