export const limits = {
  message: 2000,
  history: 12,
  historyChars: 12_000,
  query: 160,
  candidates: 5,
  repoName: 100,
  description: 350,
  title: 256,
  issueBody: 8000,
} as const;

export type Action =
  | { kind: "repo"; name: string; description: string; private: boolean }
  | { kind: "issue"; repository: string; title: string; body: string }
  | { kind: "fork"; source: string };

export type Review = { id: string; action: Action; target: string; expiresAt: number };
export type ActionStatus = "processing" | "pending" | "succeeded" | "failed" | "unknown" | "closed";
export type Run = {
  id: string;
  kind: Action["kind"];
  target: string;
  title: string | null;
  status: ActionStatus;
  startedAt: number;
  url: string | null;
  error: string | null;
};

export type Message = { role: "user" | "assistant"; content: string };
export type Candidate = {
  repository: string;
  url: string;
  license: string | null;
  updated: string | null;
  description: string;
};
export type Choice = "use" | "fork" | "new";
export type Consultation = {
  reply: string;
  search: "found" | "empty";
  candidates: Array<Omit<Candidate, "description"> & { fit: string; gap: string }>;
  comparison: Record<Choice, { benefit: string; cost: string }>;
  draft: Action | null;
};

/** Notion データベースのページ。id はハイフンなし小文字 32 桁 */
export type ArticleOption = { id: string; title: string; published: boolean };
export type ArticlesResult = {
  pages: Array<ArticleOption>;
  /** 一覧が先頭 100 件までで、残りがあるとき true */
  truncated: boolean;
  works: Array<{ slug: string; title: string; pageId: string | null }>;
};

export type ArticleWork = ArticlesResult["works"][number];

/** 作品に紐づいているページを一覧から探す。一覧にない（先頭 100 件の外など）ときは null */
export function linkedPage(work: ArticleWork, pages: ReadonlyArray<ArticleOption>) {
  return pages.find((page) => page.id === work.pageId) ?? null;
}

// External JSON fields remain unknown until each consumer checks the fields it uses.
// oxlint-disable-next-line quality/no-unsafe-dictionary-type
export type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function record(value: unknown): JsonRecord | null {
  return isRecord(value) ? value : null;
}

export function githubLogin(value: unknown): value is string {
  return typeof value === "string" && /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(value);
}

function repoName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-z\d_.-]{1,100}$/i.test(value) &&
    value !== "." &&
    value !== ".." &&
    !value.toLowerCase().endsWith(".git")
  );
}

export function repositoryName(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  const [owner, name, extra] = value.split("/");
  return extra === undefined && githubLogin(owner) && repoName(name);
}

export function parseAction(value: unknown): Action | null {
  const input = record(value);
  if (
    input?.kind === "repo" &&
    repoName(input.name) &&
    (input.private === undefined || typeof input.private === "boolean") &&
    typeof input.description === "string" &&
    input.description.length <= limits.description
  ) {
    return {
      kind: "repo",
      name: input.name,
      description: input.description.trim(),
      private: input.private ?? true,
    };
  }
  if (
    input?.kind === "issue" &&
    repositoryName(input.repository) &&
    typeof input.title === "string" &&
    input.title.trim() &&
    input.title.length <= limits.title &&
    typeof input.body === "string" &&
    input.body.length <= limits.issueBody
  ) {
    return {
      kind: "issue",
      repository: input.repository.toLowerCase(),
      title: input.title.trim(),
      body: input.body,
    };
  }
  if (input?.kind === "fork" && repositoryName(input.source)) {
    return { kind: "fork", source: input.source.toLowerCase() };
  }
  return null;
}
