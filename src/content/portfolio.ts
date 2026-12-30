// ポートフォリオに表示する内容。作品そのものは D1 の works テーブルにあり（src/lib/works.ts で読む）、
// ここには作品の型と、並べ替え・絞り込みの処理だけを置く。
//
// 「TODO(#14)」の付いた箇所は、まだ決まっていない仮の値。公開前に見直す。

export const site = {
  brand: "UtakataKyosui",
  name: "泡沫 京水",
  role: "フロントエンドエンジニア",
  themeName: "Utakata’s Underwater Observatory",
  tagline: ["アイデアは、", "日常に転がっている。"],
  intro:
    "日常や開発の面倒をプログラムで解消するフロントエンドエンジニア。ReactとTypeScriptを軸に、Goのバックエンド開発やRustのCLI開発へ領域を広げ、新しい言語・ツールを探究しています。",
  copyright: "© 2026 UtakataKyosui",
} as const;

// 作品の詳細ページからも戻れるよう、トップページのパスを付けておく
export const navItems = [
  { label: "趣味の開発", href: "/hobby" },
  { label: "プロフィール", href: "/profile" },
  { label: "目標・年次記録", href: "/year" },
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
  /** 公開リポジトリの作成日（YYYY-MM-DD）。一覧の並び順に使う */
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

/** 区分で絞り込む。"all" のときはすべて。渡された順（D1 から読んだ作成日の新しい順）を保つ */
export function filterProjectsByCategory(list: ReadonlyArray<Project>, category = "all") {
  return category === "all" ? list : list.filter((project) => project.category === category);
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
