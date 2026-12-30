/** 公開済みの作品・本人が述べた方向性・調査を区別する。調査は実装成果と見なさない。 */
export const explorationStatus = {
  professional: "実務の軸",
  built: "個人開発・公開",
  next: "これから",
  research: "調査中",
  published: "知見の共有",
} as const;

export type ExplorationLeaf = {
  title: string;
  status: keyof typeof explorationStatus;
  description: string;
  technologies: ReadonlyArray<string>;
  links: ReadonlyArray<{ label: string; href: string }>;
};

export type ExplorationRoute = {
  id: string;
  number: string;
  domain: string;
  problem: string;
  intent: string;
  leaves: ReadonlyArray<ExplorationLeaf>;
};

export const explorationIntro =
  "フロントエンドを起点に、日常や開発の課題を解消する仕組みを作っています。これからはGoでバックエンド開発を深め、RustでCLIを作りながら、新しい言語やツールにも触れていきます。";

export const explorationRoutes: ReadonlyArray<ExplorationRoute> = [
  {
    id: "interface",
    number: "01",
    domain: "FRONTEND",
    problem: "人にもAIにも、迷わず使える画面にしたい",
    intent: "操作の分かりやすさと、実装する側が迷わない共通仕様を両立する。",
    leaves: [
      {
        title: "フロントエンド開発",
        status: "professional",
        description:
          "現職の軸はフロントエンド。ReactとTypeScriptを中心に、使いやすい画面と再利用できるUIの設計に取り組む。",
        technologies: ["React", "TypeScript", "UI/UX"],
        links: [],
      },
      {
        title: "Utakata-UI",
        status: "built",
        description:
          "人とAI Agentが同じコンポーネント仕様を参照できるよう、API・アクセシビリティ要件・検証方法を整備する。",
        technologies: ["Base UI", "アクセシビリティ", "テスト"],
        links: [{ label: "設計と実装を見る", href: "/hobby/utakata-ui" }],
      },
    ],
  },
  {
    id: "backend",
    number: "02",
    domain: "BACKEND",
    problem: "日々の手間や複雑なルールを仕組みで解消したい",
    intent: "画面だけでなく、データと業務ルールを担うサーバー側にも領域を広げる。",
    leaves: [
      {
        title: "生活タスク管理アプリ",
        status: "built",
        description:
          "持ち物や前提タスクが整うまで完了できない条件をRustで実装する。個人開発でデータモデルやWebアプリの全体を扱っている。",
        technologies: ["Rust", "PostgreSQL", "React", "MCP"],
        links: [{ label: "作品を見る", href: "/hobby/vercel-container-rust-backend-server" }],
      },
      {
        title: "Goによるバックエンド開発",
        status: "next",
        description:
          "GoでAPI設計、データの永続化、認証、テスト、運用まで扱えるよう深めていきたい。",
        technologies: ["Go", "HTTP API", "データベース", "運用"],
        links: [
          { label: "開発ガイドを見る", href: "https://utakata-develop-guide.utakata.workers.dev/" },
        ],
      },
    ],
  },
  {
    id: "tools",
    number: "03",
    domain: "DEVELOPER TOOLS",
    problem: "何度も繰り返す開発作業を自動化したい",
    intent: "人やAI Agentが本来の設計・実装に集中できるよう、開発の手順を道具にする。",
    leaves: [
      {
        title: "GoのGitHub CLI拡張",
        status: "built",
        description:
          "Issueの一括同期やProjectsへの追加を自動化する。gh-sync-issuesでは既存実装のGo移行、階層化、実装順の整理に取り組んでいる。",
        technologies: ["Go", "GitHub CLI", "YAML", "AEL"],
        links: [
          { label: "gh-sync-issues", href: "/hobby/gh-sync-issues" },
          { label: "gh-pj-synker", href: "/hobby/gh-pj-synker" },
        ],
      },
      {
        title: "RustのCLI・コード生成",
        status: "built",
        description:
          "ryoikiではJujutsuのworkspace管理を、GearMeshではRustの定義からTypeScriptの型や検証コードを生成する仕組みを作る。今後もRustでCLIを開発していきたい。",
        technologies: ["Rust", "CLI", "コード生成"],
        links: [
          { label: "ryoikiのリポジトリ", href: "https://github.com/UtakataKyosui/ryoiki" },
          { label: "GearMesh", href: "/hobby/gearmesh" },
        ],
      },
    ],
  },
  {
    id: "research",
    number: "04",
    domain: "RESEARCH & KNOWLEDGE",
    problem: "新しい技術を見極め、得た知見を共有したい",
    intent: "言語やツールを調べ、どの課題に使えるかを考え、調査と実装から得た情報を公開する。",
    leaves: [
      {
        title: "Bloodなど、新しい言語・ランタイム",
        status: "research",
        description:
          "新しいシステム言語Bloodの検査・テスト・所有権やWebAssemblyへの対応に関心がある。まだ調査段階で、実務での利用や習得済みの技術とは区別する。",
        technologies: ["Blood", "WebAssembly", "WebGPU", "形式検証"],
        links: [{ label: "Bloodの公式リポジトリ", href: "https://github.com/anomalyco/blood" }],
      },
      {
        title: "調査から開発ガイド・執筆へ",
        status: "published",
        description:
          "AI Agentが実装と検証を進められる開発環境を整理し、ガイドとして共有する。執筆環境もZenn Book Studioとして個人開発している。",
        technologies: ["AI Agent", "Agent Skills", "品質保証", "技術文書"],
        links: [
          {
            label: "Utakata Develop Guide",
            href: "https://utakata-develop-guide.utakata.workers.dev/",
          },
          { label: "Zenn Book Studio", href: "/hobby/zenn-book-studio" },
        ],
      },
    ],
  },
];
