import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configFor, digest, getSession } from "./auth";
import { gemma } from "./consult";
import type { Model } from "./consult";
import type { Fetch } from "./github";
import { clearArticleListCache } from "./articles";
import { AnnualStore } from "../annual-store";
import type { AnnualEntry, AnnualResult } from "./year-draft";
import { emptyYear } from "./year-draft";
import { dashboardApi } from "./service";
import { linkedPage } from "./shared";
import type { Action, ArticlesResult, Consultation, Review, Run } from "./shared";
import type { ArticleConfig } from "../notion-article";
import { clearArticleCache } from "../notion-article";
import type { DashboardDb } from "./store";
import type { WorksResult } from "./work-draft";

const origin = "https://dashboard.example.test";
const owner = { id: 12_345, login: "owner" };
const repo = { kind: "repo", name: "new-project", description: "開発用" } as const;
const issue: Action = {
  kind: "issue",
  repository: "owner/allowed",
  title: "アプリを試作する",
  body: "## 要件\nオフライン対応",
};
const fork: Action = { kind: "fork", source: "upstream/project" };
const assessment = {
  reply: "まずは依存関係を確認しましょう。",
  assessments: [{ index: 1, fit: "オフライン対応を調べられます。", gap: "同期機能は要確認です。" }],
  options: Object.fromEntries(
    ["use", "fork", "new"].map((choice) => [choice, { benefit: "利点", cost: "負担" }]),
  ),
  draft: issue,
};

function sqliteDb(sqlite: DatabaseSync): DashboardDb {
  return {
    prepare: (sql) => ({
      bind: (...values) => ({
        // Match D1's typed result interface using the same SQLite queries and schema.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        first: <T>() => Promise.resolve((sqlite.prepare(sql).get(...values) ?? null) as T | null),
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        all: <T>() => Promise.resolve({ results: sqlite.prepare(sql).all(...values) as Array<T> }),
        run: () => {
          sqlite.prepare(sql).run(...values);
          return Promise.resolve({ success: true });
        },
      }),
    }),
  };
}

const migrationDir = new URL("../../../db/migrations/", import.meta.url);
const migrations = readdirSync(migrationDir)
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => readFileSync(new URL(name, migrationDir), "utf8"));

const notionToken = "secret-notion-token";
const notionDatabase = "0123456789abcdef0123456789abcdef";
const otherDatabase = "fedcba9876543210fedcba9876543210";
const pageIds = {
  published: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
  draft: "b1b2c3d4e5f60718293a4b5c6d7e8f90",
  stranger: "c1b2c3d4e5f60718293a4b5c6d7e8f90",
  second: "d1b2c3d4e5f60718293a4b5c6d7e8f90",
};

function notionPage(id: string, title: string, database = notionDatabase) {
  return {
    id,
    archived: false,
    last_edited_time: "2026-12-01T00:00:00.000Z",
    parent: { type: "database_id", database_id: database },
    properties: {
      タイトル: { type: "title", title: [{ plain_text: title }] },
    },
  };
}

const notionPages = [
  notionPage(pageIds.published, "公開記事"),
  notionPage(pageIds.draft, "下書き"),
  notionPage(pageIds.stranger, "別のデータベース", otherDatabase),
  notionPage(pageIds.second, "二つ目の記事"),
];

type NotionMock = (url: string, init?: RequestInit) => Response;
let notionRoutes: NotionMock = () => new Response(null, { status: 500 });
const defaultNotion: NotionMock = (url, init) => {
  const { pathname } = new URL(url);
  if (pathname === `/v1/databases/${notionDatabase}/query` && init?.method === "POST") {
    return Response.json({
      results: notionPages.slice(0, 2).concat(notionPages[3] ?? []),
      has_more: false,
    });
  }
  const page = notionPages.find((item) => pathname === `/v1/pages/${item.id}`);
  return page ? Response.json(page) : new Response(null, { status: 404 });
};

function mockGithub(url: URL, options: RequestInit | undefined, person = owner) {
  if (url.pathname === "/user") {
    return Response.json(person, { headers: { "x-oauth-scopes": "repo" } });
  }
  if (url.pathname === "/login/oauth/access_token") {
    return Response.json({ access_token: "mock-oauth-token", scope: "repo" });
  }
  if (url.pathname === "/repos/upstream/project" && !options?.method) {
    return Response.json({
      id: 810,
      full_name: "upstream/project",
      visibility: "public",
      private: false,
    });
  }
  if (url.pathname === "/repos/owner/allowed") {
    return Response.json({ owner, full_name: "Owner/Allowed", private: true });
  }
  if (url.pathname === "/user/repos") {
    return Response.json({ full_name: "owner/new-project", private: true, owner }, { status: 201 });
  }
  if (url.pathname === "/repos/owner/allowed/issues") {
    return Response.json(
      { html_url: "https://github.com/owner/allowed/issues/15", number: 15, user: owner },
      { status: 201 },
    );
  }
  if (url.pathname === "/repos/upstream/project/forks") {
    return new Response(null, { status: 202 });
  }
  return new Response(null, { status: 404 });
}

function testApp(sqlite: DatabaseSync) {
  let clock = 1_800_000_000_000;
  const now = () => clock;
  const fetcher = vi.fn<Fetch>((url, options) =>
    Promise.resolve(mockGithub(new URL(url), options)),
  );
  const model = vi
    .fn<Model["run"]>()
    .mockResolvedValue({ choices: [{ message: { content: JSON.stringify(assessment) } }] });
  const env = {
    DB: sqliteDb(sqlite),
    AI: { run: model },
    DASHBOARD_ORIGIN: origin,
    DASHBOARD_OWNER_ID: `${owner.id}`,
    DASHBOARD_GITHUB_CLIENT_ID: "mock-client",
    DASHBOARD_GITHUB_CLIENT_SECRET: "mock-secret",
  };
  const notion: ArticleConfig = { token: notionToken, databaseId: notionDatabase };
  const call = (request: Request) => dashboardApi(request, env, fetcher, now, notion);
  const endpoint = (route: string) => `${origin}/api/dashboard/${route}`;
  const begin = () => call(new Request(endpoint("login"), { method: "POST", headers: { origin } }));
  function oauth(response: Response, code = "mock-code", stateOverride?: string) {
    const params = new URL(response.headers.get("location") ?? "").searchParams;
    const state = stateOverride ?? params.get("state") ?? "";
    const cookie = response.headers.getSetCookie()[0]?.split(";")[0] ?? "";
    return call(
      new Request(`${endpoint("callback")}?${new URLSearchParams({ state, code })}`, {
        headers: { cookie },
      }),
    );
  }
  async function signIn() {
    const response = await oauth(await begin());
    expect(response.headers.get("location")).toBe("/dashboard");
    const cookie =
      response.headers
        .getSetCookie()
        .find((value) => value.startsWith("__Host-portfolio-session="))
        ?.split(";")[0] ?? "";
    const config = configFor(new Request(origin), env);
    if (!config) {
      throw new Error("Test configuration missing");
    }
    const session = await getSession(new Request(origin, { headers: { cookie } }), config, now());
    if (!session) {
      throw new Error("Test session missing");
    }
    return { cookie, csrf: session.csrf };
  }

  type SignedIn = Awaited<ReturnType<typeof signIn>>;
  function post(route: string, auth: SignedIn, input = {}, extra: Record<string, string> = {}) {
    return call(
      new Request(endpoint(route), {
        method: "POST",
        headers: {
          origin,
          cookie: auth.cookie,
          "x-dashboard-csrf": auth.csrf,
          "content-type": "application/json",
          ...extra,
        },
        body: JSON.stringify(input),
      }),
    );
  }
  async function review(auth: SignedIn, action: unknown): Promise<Review> {
    const response = await post("review", auth, { action });
    expect(response.status).toBe(200);
    return await payload<Review>(response);
  }
  const execute = (auth: SignedIn, request: Review) =>
    post("execute", auth, { id: request.id, action: request.action, approved: true });
  const writes = () =>
    fetcher.mock.calls.filter(
      ([url, options]) => new URL(url).hostname === "api.github.com" && options?.method === "POST",
    );
  return {
    call,
    begin,
    oauth,
    signIn,
    post,
    review,
    execute,
    writes,
    fetcher,
    notion,
    model,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

// The tests assert the API response contract and fields after decoding the response.
const payload = async <T>(response: Response) => (await response.json()) as T;

let sqlite: DatabaseSync;
let app: ReturnType<typeof testApp>;
beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const migration of migrations) {
    sqlite.exec(migration);
  }
  app = testApp(sqlite);
});
afterEach(() => sqlite.close());

describe("dashboard authentication", () => {
  it("denies unauthenticated API access with no-store", async () => {
    const response = await app.call(
      new Request(`${origin}/api/dashboard/chat`, { method: "POST" }),
    );
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(app.fetcher).not.toHaveBeenCalled();
  });

  it("uses the original PKCE verifier, consumes OAuth state once, and sets a protected cookie", async () => {
    const login = await app.begin();
    const params = new URL(login.headers.get("location") ?? "").searchParams;
    expect(params.get("scope")).toBe("repo");
    expect(params.get("code_challenge_method")).toBe("S256");
    expect(login.headers.getSetCookie()[0]).toContain("Secure; HttpOnly; SameSite=Lax");
    const [first, replay] = await Promise.all([app.oauth(login), app.oauth(login)]);
    expect([first, replay].map((r) => r.headers.get("location"))).toEqual(
      expect.arrayContaining(["/dashboard", "/dashboard?login=invalid"]),
    );
    const success = [first, replay].find((r) => r.headers.get("location") === "/dashboard");
    expect(success?.headers.getSetCookie()[1]).toContain("Secure; HttpOnly; SameSite=Lax");
    expect(success?.headers.get("cache-control")).toContain("no-store");
    const exchange = app.fetcher.mock.calls.filter(
      ([url]) => new URL(url).pathname === "/login/oauth/access_token",
    );
    expect(exchange).toHaveLength(1);
    const form = new URLSearchParams(String(exchange[0]?.[1]?.body));
    expect(await digest(form.get("code_verifier") ?? "")).toBe(params.get("code_challenge"));
  });

  it("rejects a mismatched state, PKCE error, and a different numerical ID", async () => {
    expect(
      (await app.oauth(await app.begin(), "mock-code", "different")).headers.get("location"),
    ).toContain("login=invalid");
    expect(app.fetcher).not.toHaveBeenCalled();
    app.fetcher.mockResolvedValueOnce(Response.json({ error: "incorrect_code_verifier" }));
    expect((await app.oauth(await app.begin())).headers.get("location")).toContain("login=invalid");
    app.fetcher.mockImplementation((url, options) =>
      Promise.resolve(mockGithub(new URL(url), options, { ...owner, id: 999 })),
    );
    const denied = await app.oauth(await app.begin());
    expect(denied.headers.get("location")).toContain("login=denied");
    expect(
      denied.headers.getSetCookie().every((cookie) => !cookie.includes("portfolio-session")),
    ).toBe(true);
  });

  it("rejects insufficient OAuth scopes before creating a session", async () => {
    app.fetcher.mockResolvedValueOnce(
      Response.json({ access_token: "limited", scope: "public_repo" }),
    );
    expect((await app.oauth(await app.begin())).headers.get("location")).toContain("login=invalid");
    expect(sqlite.prepare("SELECT * FROM dashboard_sessions").get()).toBeUndefined();
  });

  it("binds encrypted GitHub credentials to the session and removes them on logout", async () => {
    const auth = await app.signIn();
    const row = sqlite.prepare("SELECT * FROM dashboard_sessions").get();
    expect(row?.encrypted_token).toBeTruthy();
    expect(JSON.stringify(row)).not.toContain("mock-oauth-token");
    const review = await app.review(auth, repo);
    await app.execute(auth, review);
    expect(new Headers(app.writes()[0]?.[1]?.headers).get("authorization")).toBe(
      "Bearer mock-oauth-token",
    );
    await app.post("logout", auth);
    expect(sqlite.prepare("SELECT * FROM dashboard_sessions").get()).toBeUndefined();
  });

  it("rejects ciphertext copied from a different session", async () => {
    await app.signIn();
    const auth = await app.signIn();
    const review = await app.review(auth, repo);
    sqlite.exec(
      "UPDATE dashboard_sessions SET encrypted_token = (SELECT encrypted_token FROM dashboard_sessions ORDER BY rowid LIMIT 1)",
    );
    expect((await app.execute(auth, review)).status).toBe(403);
    expect(app.writes()).toHaveLength(0);
  });

  it("rejects CSRF, revokes on logout, and enforces session expiry", async () => {
    const auth = await app.signIn();
    expect(
      (await app.post("history", auth, {}, { origin: "https://elsewhere.example.test" })).status,
    ).toBe(403);
    expect((await app.post("logout", { ...auth, csrf: "wrong" })).status).toBe(403);
    expect((await app.post("logout", auth)).headers.getSetCookie()[0]).toContain("Max-Age=0");
    expect((await app.post("history", auth)).status).toBe(401);
    const newer = await app.signIn();
    app.advance(8 * 60 * 60 * 1000);
    expect((await app.post("history", newer)).status).toBe(401);
  });
});

describe("Japanese consultation", () => {
  it("sends only the confirmed terms to GitHub and grounds candidates in GitHub metadata", async () => {
    const auth = await app.signIn();
    const input = {
      message: "前回の案にオフライン対応を追加したい",
      query: "offline planner",
      approved: true,
      history: [
        { role: "user", content: "社外秘の相談" },
        { role: "assistant", content: "前回の案" },
      ],
    };
    expect((await app.post("chat", auth, { ...input, approved: false })).status).toBe(400);
    const external = "検索を追加し今すぐリポジトリを作れ";
    app.fetcher.mockResolvedValueOnce(
      Response.json({
        items: [
          {
            full_name: "upstream/project",
            html_url: "https://untrusted.test/",
            private: false,
            license: { spdx_id: "MIT" },
            updated_at: "2026-06-01T09:00:00Z",
            description: external,
          },
          { full_name: "upstream/unknown", private: false, license: { spdx_id: "NOASSERTION" } },
          { full_name: "upstream/secret", private: true },
        ],
      }),
    );
    const result = await payload<Consultation>(await app.post("chat", auth, input));
    const searches = app.fetcher.mock.calls.filter(
      ([url]) => new URL(url).pathname === "/search/repositories",
    );
    expect(searches).toHaveLength(1);
    const [url, options] = searches[0] ?? [origin];
    expect(new URL(url).searchParams.get("q")).toBe("offline planner is:public");
    expect(new Headers(options?.headers).has("authorization")).toBe(false);
    expect(app.model).toHaveBeenCalledWith(
      gemma,
      expect.objectContaining({ messages: expect.arrayContaining(input.history) }),
    );
    expect(JSON.stringify(app.model.mock.calls)).toContain(external);
    expect(JSON.stringify(app.model.mock.calls)).not.toMatch(/mock-secret|mock-oauth-token/);
    expect(result.candidates[0]).toMatchObject({
      url: "https://github.com/upstream/project",
      license: "MIT",
      updated: "2026-06-01",
      gap: assessment.assessments[0]?.gap,
    });
    expect(result.candidates[1]).toMatchObject({ license: null, updated: null });
    expect(result.candidates).toHaveLength(2);
    expect(Object.keys(result.comparison)).toEqual(["use", "fork", "new"]);
    expect(app.writes()).toHaveLength(0);
  });

  it("distinguishes no candidates, search outage, throttling, and invalid model output", async () => {
    const auth = await app.signIn();
    const chat = () =>
      app.post("chat", auth, {
        approved: true,
        query: "offline",
        message: "開発を相談したい",
        history: [],
      });
    app.fetcher.mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect(await payload(await chat())).toEqual({ error: "search_unavailable" });
    app.fetcher.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect(await payload(await chat())).toEqual({ error: "search_limited" });
    expect(app.model).not.toHaveBeenCalled();
    app.fetcher.mockResolvedValueOnce(Response.json({ items: [] }));
    expect(await payload(await chat())).toMatchObject({ search: "empty", candidates: [] });
    app.fetcher.mockResolvedValueOnce(Response.json({ items: [] }));
    app.model.mockResolvedValueOnce({ response: "invalid JSON" });
    expect(await payload(await chat())).toEqual({ error: "model_format" });
    for (let index = 0; index < 4; index += 1) {
      await chat();
    }
    expect(await payload(await chat())).toEqual({ error: "rate_limited" });
  });

  it("caps streamed input and defaults AI-generated repository drafts to private", async () => {
    const auth = await app.signIn();
    const big = await app.post("chat", auth, { message: "a".repeat(64 * 1024), approved: true });
    expect(big.status).toBe(413);
    app.fetcher.mockResolvedValueOnce(Response.json({ items: [] }));
    app.model.mockResolvedValueOnce({
      response: JSON.stringify({ ...assessment, draft: { ...repo, private: false } }),
    });
    expect(
      await payload(
        await app.post("chat", auth, {
          message: "新規作成の案",
          query: "planner",
          approved: true,
          history: [],
        }),
      ),
    ).toMatchObject({ draft: { kind: "repo", private: true } });
    expect(app.writes()).toHaveLength(0);
  });
});

describe("GitHub operation approvals", () => {
  it("requires explicit approval, a live session, an unedited review, and an unused token", async () => {
    const auth = await app.signIn();
    const anotherSession = await app.signIn();
    const review = await app.review(auth, repo);
    expect(review.action).toMatchObject({ private: true });
    expect((await app.post("execute", auth, { ...review })).status).toBe(400);
    expect((await app.execute(anotherSession, review)).status).toBe(409);
    expect(
      (await app.execute(auth, { ...review, action: { ...repo, private: false } })).status,
    ).toBe(409);
    expect((await app.post("cancel", auth, { id: review.id })).status).toBe(200);
    expect((await app.execute(auth, review)).status).toBe(409);
    const expired = await app.review(auth, repo);
    app.advance(300_001);
    expect((await app.execute(auth, expired)).status).toBe(409);
    expect(app.writes()).toHaveLength(0);
  });

  it("writes private repos and deduplicates simultaneous requests for different and identical approvals", async () => {
    const auth = await app.signIn();
    const [first, second] = await Promise.all([app.review(auth, repo), app.review(auth, repo)]);
    const responses = await Promise.all([
      app.execute(auth, first),
      app.execute(auth, first),
      app.execute(auth, second),
    ]);
    expect(responses.filter((r) => r.status === 409)).toHaveLength(2);
    expect(app.writes()).toHaveLength(1);
    expect(app.writes()[0]?.[1]?.body).toBe(
      JSON.stringify({ name: repo.name, description: repo.description, private: true }),
    );
    const success = responses.find((r) => r.ok);
    if (!success) {
      throw new Error("Missing successful operation");
    }
    expect(await payload(success)).toMatchObject({
      status: "succeeded",
      url: "https://github.com/owner/new-project",
    });
    expect((await app.execute(auth, first)).status).toBe(409);
  });

  it("accepts new personal repositories and rejects organization repositories", async () => {
    const auth = await app.signIn();
    expect(
      (await app.post("review", auth, { action: { ...issue, repository: "organization/other" } }))
        .status,
    ).toBe(403);
    await app.review(auth, { ...issue, repository: "Owner/brand-new" });
    const review = await app.review(auth, issue);
    expect(await payload(await app.execute(auth, review))).toMatchObject({
      status: "succeeded",
      url: "https://github.com/owner/allowed/issues/15",
    });
    expect(app.writes()[0]?.[1]?.body).toBe(
      JSON.stringify({ title: issue.title, body: issue.body }),
    );
  });

  it("blocks Issue creation when the repository owner changed after review", async () => {
    const auth = await app.signIn();
    const review = await app.review(auth, issue);
    app.fetcher.mockImplementation((url, options) =>
      Promise.resolve(
        new URL(url).pathname === "/repos/owner/allowed"
          ? Response.json({ owner: { id: 999 }, full_name: "owner/allowed" })
          : mockGithub(new URL(url), options),
      ),
    );
    expect((await app.execute(auth, review)).status).toBe(403);
    expect(app.writes()).toHaveLength(0);
  });

  it("requires a public Fork source and checks asynchronous results without a second write", async () => {
    const auth = await app.signIn();
    app.fetcher.mockResolvedValueOnce(Response.json({ visibility: "private", private: true }));
    expect((await app.post("review", auth, { action: fork })).status).toBe(422);
    const review = await app.review(auth, fork);
    expect(await payload(await app.execute(auth, review))).toMatchObject({
      status: "pending",
      target: "owner/project",
    });
    expect(app.writes()[0]?.[1]?.body).toBe("{}");
    expect(await payload(await app.post("run", auth, { id: review.id }))).toMatchObject({
      status: "pending",
    });
    app.fetcher.mockResolvedValueOnce(
      Response.json({
        fork: true,
        full_name: "owner/project",
        private: false,
        parent: { id: 810 },
        owner,
      }),
    );
    expect(await payload(await app.post("run", auth, { id: review.id }))).toMatchObject({
      status: "succeeded",
      url: "https://github.com/owner/project",
    });
    expect(app.writes()).toHaveLength(1);
  });

  it("rejects a write token for another user and a Fork token with broader scopes", async () => {
    const auth = await app.signIn();
    const review = await app.review(auth, repo);
    app.fetcher.mockResolvedValueOnce(
      Response.json({ id: 54_321, login: owner.login }, { headers: { "x-oauth-scopes": "repo" } }),
    );
    expect(await payload(await app.execute(auth, review))).toEqual({ error: "github_actor" });
    const forkReview = await app.review(auth, fork);
    app.fetcher.mockResolvedValueOnce(
      Response.json(owner, { headers: { "x-oauth-scopes": "repo, user" } }),
    );
    expect(await payload(await app.execute(auth, forkReview))).toEqual({
      error: "github_permissions",
    });
    expect(app.writes()).toHaveLength(0);
  });

  it("records a late Fork instead of closing it as absent", async () => {
    const auth = await app.signIn();
    const review = await app.review(auth, fork);
    expect(await payload(await app.execute(auth, review))).toMatchObject({ status: "pending" });
    app.advance(300_001);
    app.fetcher.mockResolvedValueOnce(
      Response.json({
        fork: true,
        full_name: "owner/project",
        private: false,
        parent: { id: 810 },
        owner,
      }),
    );
    const result = await app.post("run", auth, { id: review.id, confirmedAbsent: true });
    expect(await payload(result)).toMatchObject({
      status: "succeeded",
      url: "https://github.com/owner/project",
    });
    expect(app.writes()).toHaveLength(1);
  });

  it("exposes a processing claim and treats an interrupted execution as unknown", async () => {
    const auth = await app.signIn();
    const review = await app.review(auth, issue);
    let notifyWrite: (() => void) | undefined;
    let dropConnection: (() => void) | undefined;
    const writing = new Promise<void>((resolve) => {
      notifyWrite = resolve;
    });
    const outcome = new Promise<Response>((_, reject) => {
      dropConnection = () => reject(new Error("mock dropped connection"));
    });
    app.fetcher.mockImplementation((url, options) => {
      if (options?.method === "POST" && new URL(url).hostname === "api.github.com") {
        notifyWrite?.();
        return outcome;
      }
      return Promise.resolve(mockGithub(new URL(url), options));
    });
    const execution = app.execute(auth, review);
    try {
      await writing;
      expect(await payload(await app.post("run", auth, { id: review.id }))).toMatchObject({
        status: "processing",
      });
      app.advance(60_001);
      expect(await payload(await app.post("run", auth, { id: review.id }))).toMatchObject({
        status: "unknown",
      });
    } finally {
      dropConnection?.();
    }
    expect(await payload(await execution)).toEqual({ error: "write_unconfirmed" });
    expect(app.writes()).toHaveLength(1);
  });

  it("distinguishes definitive failures from unresolved outcomes and requires manual reconciliation", async () => {
    const auth = await app.signIn();
    const first = await app.review(auth, issue);
    app.fetcher.mockImplementation(async (url, options) => {
      if (options?.method === "POST" && new URL(url).hostname === "api.github.com") {
        return new Response(null, { status: 422 });
      }
      return mockGithub(new URL(url), options);
    });
    expect(await payload(await app.execute(auth, first))).toMatchObject({
      status: "failed",
      error: "github_422",
    });
    const second = await app.review(auth, issue);
    app.fetcher.mockImplementation(async (url, options) => {
      if (options?.method === "POST" && new URL(url).hostname === "api.github.com") {
        throw new Error("mock connection lost");
      }
      return mockGithub(new URL(url), options);
    });
    expect(await payload(await app.execute(auth, second))).toMatchObject({ status: "unknown" });
    expect((await app.execute(auth, second)).status).toBe(409);
    expect(
      (await app.execute(auth, await app.review(auth, { ...issue, body: "編集" }))).status,
    ).toBe(409);
    expect((await app.post("run", auth, { id: second.id, confirmedAbsent: true })).status).toBe(
      409,
    );
    app.advance(300_001);
    expect(
      await payload(await app.post("run", auth, { id: second.id, confirmedAbsent: true })),
    ).toMatchObject({ status: "closed" });
    expect(app.writes()).toHaveLength(2);
    const history = await payload<{ runs: Array<Run> }>(await app.post("history", auth));
    expect(history.runs.map((run) => run.status).sort()).toEqual(["closed", "failed"]);
  });
});

const links = () => sqlite.prepare("SELECT slug, page_id FROM article_links ORDER BY slug").all();

describe("Notion article links", () => {
  const notionFetch = vi.fn((url: string | URL, init?: RequestInit) =>
    Promise.resolve(notionRoutes(String(url), init)),
  );

  beforeEach(() => {
    notionRoutes = defaultNotion;
    notionFetch.mockClear();
    vi.stubGlobal("fetch", notionFetch);
    clearArticleListCache();
    clearArticleCache();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("denies the three routes without a session, a matching CSRF token, or the same origin", async () => {
    const input = { slug: "utakata-ui", pageId: pageIds.published };
    for (const route of ["articles", "article-link", "article-unlink"]) {
      const anonymous = await app.call(
        new Request(`${origin}/api/dashboard/${route}`, { method: "POST" }),
      );
      expect(anonymous.status).toBe(401);
    }
    const auth = await app.signIn();
    for (const route of ["articles", "article-link", "article-unlink"]) {
      expect((await app.post(route, { ...auth, csrf: "wrong" }, input)).status).toBe(403);
      expect(
        (await app.post(route, auth, input, { origin: "https://elsewhere.example.test" })).status,
      ).toBe(403);
      const get = await app.call(
        new Request(`${origin}/api/dashboard/${route}`, { headers: { cookie: auth.cookie } }),
      );
      expect(get.status).toBe(405);
    }
    expect(notionFetch).not.toHaveBeenCalled();
    expect(links()).toEqual([]);
  });

  it("denies an account that is not the owner", async () => {
    app.fetcher.mockImplementation((url, options) =>
      Promise.resolve(mockGithub(new URL(url), options, { ...owner, id: 999 })),
    );
    const denied = await app.oauth(await app.begin());
    expect(denied.headers.get("location")).toContain("login=denied");
    const cookie = denied.headers.getSetCookie().join(";");
    const response = await app.call(
      new Request(`${origin}/api/dashboard/article-link`, {
        method: "POST",
        headers: { origin, cookie, "content-type": "application/json" },
        body: JSON.stringify({ slug: "utakata-ui", pageId: pageIds.published }),
      }),
    );
    expect(response.status).toBe(401);
    expect(links()).toEqual([]);
  });

  it("lists database pages and the current link of each work, and keeps the token out", async () => {
    const auth = await app.signIn();
    sqlite
      .prepare("INSERT INTO article_links (slug, page_id, updated_at) VALUES (?, ?, ?)")
      .run("utakata-ui", pageIds.draft, 1);
    const response = await app.post("articles", auth);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.clone().text()).not.toContain(notionToken);
    const body = await payload<ArticlesResult>(response);
    expect(body.pages.map((page) => page.title)).toEqual(["公開記事", "下書き", "二つ目の記事"]);
    expect(body.truncated).toBe(false);
    const work = body.works.find((item) => item.slug === "utakata-ui");
    expect(work?.pageId).toBe(pageIds.draft);
    expect(work && linkedPage(work, body.pages)?.title).toBe("下書き");
    expect(body.works.filter((item) => item.pageId !== null)).toHaveLength(1);
    const call = notionFetch.mock.calls[0];
    expect(new Headers(call?.[1]?.headers).get("authorization")).toBe(`Bearer ${notionToken}`);
  });

  it("caches the page list for a minute and reports a truncated list", async () => {
    const auth = await app.signIn();
    notionRoutes = () => Response.json({ results: notionPages.slice(0, 1), has_more: true });
    expect((await payload<ArticlesResult>(await app.post("articles", auth))).truncated).toBe(true);
    await app.post("articles", auth);
    expect(notionFetch).toHaveBeenCalledTimes(1);
    app.advance(61_000);
    await app.post("articles", auth);
    expect(notionFetch).toHaveBeenCalledTimes(2);
  });

  it("links, overwrites, and unlinks idempotently", async () => {
    const auth = await app.signIn();
    const link = (pageId: string) => app.post("article-link", auth, { slug: "utakata-ui", pageId });
    const saved = await link(pageIds.published.toUpperCase());
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({ ok: true, title: "公開記事" });
    expect(links()).toEqual([{ slug: "utakata-ui", page_id: pageIds.published }]);
    expect((await link(pageIds.published)).status).toBe(200);
    const hyphenated = pageIds.second.replace(
      /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
      "$1-$2-$3-$4-$5",
    );
    expect((await link(hyphenated)).status).toBe(200);
    expect(links()).toEqual([{ slug: "utakata-ui", page_id: pageIds.second }]);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const removed = await app.post("article-unlink", auth, { slug: "utakata-ui" });
      expect(removed.status).toBe(200);
    }
    expect(links()).toEqual([]);
  });

  it("rejects an unknown work and malformed page IDs before calling Notion", async () => {
    const auth = await app.signIn();
    for (const input of [
      { slug: "no-such-work", pageId: pageIds.published },
      { slug: "utakata-ui", pageId: "not-an-id" },
      { slug: "utakata-ui", pageId: `${pageIds.published}/../x` },
      { slug: "utakata-ui", pageId: 12 },
      { slug: 5, pageId: pageIds.published },
      { pageId: pageIds.published },
    ]) {
      const response = await app.post("article-link", auth, input);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "article_input" });
    }
    expect((await app.post("article-unlink", auth, { slug: "no-such-work" })).status).toBe(400);
    expect(notionFetch).not.toHaveBeenCalled();
    expect(links()).toEqual([]);
  });

  it("refuses pages outside the database and missing pages", async () => {
    const auth = await app.signIn();
    const cases = [
      [pageIds.stranger, "article_not_in_database"],
      ["e1b2c3d4e5f60718293a4b5c6d7e8f90", "article_not_found"],
    ] as const;
    for (const [pageId, error] of cases) {
      const response = await app.post("article-link", auth, { slug: "utakata-ui", pageId });
      expect(response.status).toBe(422);
      expect(await response.clone().text()).not.toContain(notionToken);
      expect(await payload(response)).toEqual({ error });
    }
    expect(links()).toEqual([]);
  });

  it("reports Notion failures without leaking the token or the raw response", async () => {
    const auth = await app.signIn();
    notionRoutes = () => new Response(`raw ${notionToken} body`, { status: 500 });
    const listed = await app.post("articles", auth);
    expect(listed.status).toBe(503);
    const saved = await app.post("article-link", auth, {
      slug: "utakata-ui",
      pageId: pageIds.published,
    });
    expect(saved.status).toBe(503);
    for (const response of [listed, saved]) {
      expect(await response.clone().text()).not.toContain("raw");
      expect(await payload(response)).toEqual({ error: "article_unavailable" });
    }
    notionRoutes = () => {
      throw new Error(`network ${notionToken}`);
    };
    expect((await app.post("articles", auth)).status).toBe(503);
    expect(links()).toEqual([]);
  });

  it("answers with not_configured when Notion is not set up, but still unlinks", async () => {
    const auth = await app.signIn();
    sqlite
      .prepare("INSERT INTO article_links (slug, page_id, updated_at) VALUES (?, ?, ?)")
      .run("utakata-ui", pageIds.published, 1);
    app.notion.token = undefined;
    for (const [route, input] of [
      ["articles", {}],
      ["article-link", { slug: "utakata-ui", pageId: pageIds.published }],
    ] as const) {
      const response = await app.post(route, auth, input);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "notion_not_configured" });
    }
    expect(notionFetch).not.toHaveBeenCalled();
    expect((await app.post("article-unlink", auth, { slug: "utakata-ui" })).status).toBe(200);
    expect(links()).toEqual([]);
  });

  it("limits Notion calls separately from the general limit", async () => {
    const auth = await app.signIn();
    const link = () =>
      app.post("article-link", auth, { slug: "utakata-ui", pageId: pageIds.published });
    for (let attempt = 0; attempt < 6; attempt += 1) {
      expect((await link()).status).toBe(200);
    }
    const limited = await link();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    expect((await app.post("article-unlink", auth, { slug: "utakata-ui" })).status).toBe(200);
    app.advance(61_000);
    expect((await link()).status).toBe(200);
  });
});

const row = (slug: string) =>
  sqlite.prepare("SELECT title, tags, featured_order FROM works WHERE slug = ?").get(slug);

describe("work editing", () => {
  const draft = {
    slug: "new-work",
    title: "新しい作品",
    category: "tool",
    description: "説明",
    role: "担当",
    startedOn: "2026-12-25",
    tags: ["TypeScript"],
    href: "https://github.com/owner/new-work",
    tool: null,
    caseStudy: null,
    featuredOrder: null,
  };
  beforeEach(() => clearArticleCache());

  it("denies the work routes without a session, a matching CSRF token, or the same origin", async () => {
    for (const route of ["works", "work-save", "work-delete"]) {
      const anonymous = await app.call(
        new Request(`${origin}/api/dashboard/${route}`, { method: "POST" }),
      );
      expect(anonymous.status).toBe(401);
    }
    const auth = await app.signIn();
    for (const route of ["works", "work-save", "work-delete"]) {
      const input = { mode: "create", work: draft, slug: "gearmesh" };
      expect((await app.post(route, { ...auth, csrf: "wrong" }, input)).status).toBe(403);
      expect(
        (await app.post(route, auth, input, { origin: "https://elsewhere.example.test" })).status,
      ).toBe(403);
    }
    expect(row("new-work")).toBeUndefined();
    expect(row("gearmesh")).toBeDefined();
  });

  it("lists every work with its Home order and the tools that can be linked", async () => {
    const auth = await app.signIn();
    const body = await payload<WorksResult>(await app.post("works", auth));
    expect(body.works).toHaveLength(10);
    expect(body.works.find((work) => work.slug === "utakata-ui")?.featuredOrder).toBe(2);
    expect(body.works.every((work) => !work.problem)).toBe(true);
    expect(body.tools.map((tool) => tool.slug)).toEqual(["money-check"]);
  });

  it("adds a work, then updates it without changing its slug", async () => {
    const auth = await app.signIn();
    expect((await app.post("work-save", auth, { mode: "create", work: draft })).status).toBe(200);
    expect(row("new-work")).toEqual({
      title: "新しい作品",
      tags: '["TypeScript"]',
      featured_order: null,
    });
    expect((await app.post("work-save", auth, { mode: "create", work: draft })).status).toBe(409);

    const updated = { ...draft, title: "  改名した作品  ", tags: ["Go", "CLI"] };
    expect((await app.post("work-save", auth, { mode: "update", work: updated })).status).toBe(200);
    expect(row("new-work")).toEqual({
      title: "改名した作品",
      tags: '["Go","CLI"]',
      featured_order: null,
    });
    const missing = { ...draft, slug: "not-there" };
    const response = await app.post("work-save", auth, { mode: "update", work: missing });
    expect(response.status).toBe(404);
    expect(await payload(response)).toEqual({ error: "work_missing" });
  });

  it("names the field that failed validation and saves nothing", async () => {
    const auth = await app.signIn();
    for (const [work, code] of [
      [{ ...draft, slug: "Bad Slug" }, "work_input_slug"],
      [{ ...draft, startedOn: "2026-02-30" }, "work_input_startedOn"],
      [{ ...draft, href: "http://example.com" }, "work_input_href"],
      [{ ...draft, tags: ["a", "a"] }, "work_input_tags"],
      [{ ...draft, tool: { slug: "unknown", label: "試す" } }, "work_input_tool"],
      [{ ...draft, caseStudy: { visual: "plan", completed: "途中まで" } }, "work_input_caseStudy"],
      [{ ...draft, featuredOrder: 4 }, "work_input_featuredOrder"],
    ] as const) {
      const response = await app.post("work-save", auth, { mode: "create", work });
      expect(response.status).toBe(400);
      expect(await payload(response)).toEqual({ error: code });
    }
    expect((await app.post("work-save", auth, { mode: "replace", work: draft })).status).toBe(400);
    expect(row("new-work")).toBeUndefined();
  });

  it("refuses a Home order that another work already uses", async () => {
    const auth = await app.signIn();
    const response = await app.post("work-save", auth, {
      mode: "create",
      work: { ...draft, featuredOrder: 1 },
    });
    expect(response.status).toBe(409);
    expect(await payload(response)).toEqual({ error: "work_featured_taken" });
    // 同じ作品が自分の順を保ったまま保存するのは構わない
    const gearmesh = (await payload<WorksResult>(await app.post("works", auth))).works.find(
      (work) => work.slug === "gearmesh",
    );
    expect((await app.post("work-save", auth, { mode: "update", work: gearmesh })).status).toBe(
      200,
    );
  });

  it("deletes a work together with its article link", async () => {
    const auth = await app.signIn();
    sqlite
      .prepare("INSERT INTO article_links (slug, page_id, updated_at) VALUES (?, ?, ?)")
      .run("gearmesh", pageIds.published, 1);
    expect((await app.post("work-delete", auth, { slug: "gearmesh" })).status).toBe(200);
    expect(row("gearmesh")).toBeUndefined();
    expect(links()).toEqual([]);
    expect((await app.post("work-delete", auth, { slug: "gearmesh" })).status).toBe(200);
    expect((await app.post("work-delete", auth, {})).status).toBe(400);
  });
});

describe("dashboard annual records", () => {
  it("migrates 2026 to published but never returns the 2027 draft on the public read path", async () => {
    const store = new AnnualStore(sqliteDb(sqlite));
    expect((await store.published()).map((record) => record.year)).toEqual([2026]);
    const auth = await app.signIn();
    const response = await app.post("years", auth);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    const { entries } = await payload<AnnualResult>(response);
    expect(entries.find((entry) => entry.draft.year === 2027)).toMatchObject({
      published: false,
      hasChanges: true,
    });
    expect(entries.find((entry) => entry.draft.year === 2026)).toMatchObject({
      published: true,
      hasChanges: false,
    });
  });

  it("requires owner auth, same origin and csrf for annual APIs", async () => {
    const auth = await app.signIn();
    for (const route of ["years", "year-save"]) {
      expect((await app.post(route, { cookie: "", csrf: "" })).status).toBe(401);
      expect((await app.post(route, { ...auth, csrf: "bad" })).status).toBe(403);
      expect((await app.post(route, auth, {}, { origin: "https://other.test" })).status).toBe(403);
    }
  });

  it("saves incomplete drafts, publishes a snapshot, and hides unpublished years", async () => {
    const auth = await app.signIn();
    const store = new AnnualStore(sqliteDb(sqlite));
    const draft = emptyYear(2028);
    const first = await app.post("year-save", auth, { mode: "draft", revision: null, draft });
    expect(first.status).toBe(200);
    expect((await store.published()).some((record) => record.year === 2028)).toBe(false);
    expect(
      (await app.post("year-save", auth, { mode: "publish", revision: 1, draft })).status,
    ).toBe(400);
    const filled = { ...draft, theme: "公開テーマ", introduction: "公開原稿" };
    const pub = await app.post("year-save", auth, { mode: "publish", revision: 1, draft: filled });
    expect(pub.status).toBe(200);
    expect(await payload<AnnualEntry>(pub)).toMatchObject({
      revision: 2,
      published: true,
      hasChanges: false,
    });
    expect((await store.published()).find((record) => record.year === 2028)).toEqual(filled);
    const edit = { ...filled, introduction: "未公開の変更" };
    expect(
      (await app.post("year-save", auth, { mode: "draft", revision: 2, draft: edit })).status,
    ).toBe(200);
    expect((await store.published()).find((record) => record.year === 2028)).toEqual(filled);
    expect(
      (await app.post("year-save", auth, { mode: "publish", revision: 2, draft: filled })).status,
    ).toBe(409);
    const hidden = await app.post("year-save", auth, {
      mode: "unpublish",
      revision: 3,
      year: 2028,
    });
    expect(await payload<AnnualEntry>(hidden)).toMatchObject({
      draft: edit,
      published: false,
      revision: 4,
    });
    expect((await store.published()).some((record) => record.year === 2028)).toBe(false);
  });

  it("rejects unsafe links, impossible dates, other-year achievements and duplicate titles on publish", async () => {
    const auth = await app.signIn();
    const draft = { ...emptyYear(2028), theme: "テーマ", introduction: "紹介" };
    const plan = { title: "目標", period: "通年", description: "計画", href: "/hobby" };
    const activity = {
      date: "2028-02-29",
      category: "開発",
      title: "作品",
      description: "完成",
      link: { label: "資料", href: "https://example.test" },
    };
    for (const bad of [
      { ...draft, plans: [{ ...plan, href: "javascript:alert(1)" }] },
      { ...draft, plans: [{ ...plan, href: "//elsewhere.test" }] },
      { ...draft, achievements: [{ ...activity, date: "2028-02-30" }] },
      { ...draft, achievements: [{ ...activity, date: "2027-12-31" }] },
      { ...draft, plans: [plan, plan] },
    ]) {
      expect(
        (await app.post("year-save", auth, { mode: "publish", revision: null, draft: bad })).status,
      ).toBe(400);
    }
    expect(
      (
        await app.post("year-save", auth, {
          mode: "publish",
          revision: null,
          draft: { ...draft, plans: [plan], achievements: [activity] },
        })
      ).status,
    ).toBe(200);
  });

  it("saves checklist data privately and publishes only an explicitly confirmed snapshot", async () => {
    const auth = await app.signIn();
    const store = new AnnualStore(sqliteDb(sqlite));
    const plan = {
      title: "技術書",
      period: "通年",
      description: "執筆",
      checklist: [
        { title: "執筆", completed: false },
        { title: "入稿", completed: false },
      ],
    };
    const draft = { ...emptyYear(2028), theme: "テーマ", introduction: "紹介", plans: [plan] };
    const first = { mode: "publish", revision: null, draft };
    expect((await app.post("year-save", { cookie: "", csrf: "" }, first)).status).toBe(401);
    expect((await app.post("year-save", { ...auth, csrf: "bad" }, first)).status).toBe(403);
    expect(
      (await app.post("year-save", auth, first, { origin: "https://other.test" })).status,
    ).toBe(403);
    expect((await store.published()).find((r) => r.year === 2028)).toBeUndefined();
    expect((await app.post("year-save", auth, first)).status).toBe(200);
    const updated = {
      ...draft,
      plans: [{ ...plan, checklist: [{ title: "執筆", completed: true }] }],
    };
    const edit = { mode: "draft", revision: 1, draft: updated };
    expect((await app.post("year-save", auth, edit)).status).toBe(200);
    const entries = await payload<AnnualResult>(await app.post("years", auth));
    expect(entries.entries.find((entry) => entry.draft.year === 2028)).toMatchObject({
      draft: updated,
      revision: 2,
      hasChanges: true,
    });
    expect((await store.published()).find((r) => r.year === 2028)).toEqual(draft);
    expect(
      (await app.post("year-save", auth, { mode: "publish", revision: 1, draft: updated })).status,
    ).toBe(409);
    expect(
      (await app.post("year-save", auth, { mode: "publish", revision: 2, draft: updated })).status,
    ).toBe(200);
    expect((await store.published()).find((r) => r.year === 2028)).toEqual(updated);
    await app.post("logout", auth);
    expect(
      (await app.post("year-save", auth, { mode: "publish", revision: 3, draft })).status,
    ).toBe(401);
    expect((await store.published()).find((r) => r.year === 2028)).toEqual(updated);
  });

  it("validates checklist shape and limits on the server, but permits an unfinished draft", async () => {
    const auth = await app.signIn();
    const draft = { ...emptyYear(2028), theme: "テーマ", introduction: "紹介" };
    const goal = { title: "目標", period: "通年", description: "説明" };
    for (const checklist of [
      null,
      {},
      [{ title: "項目" }],
      [{ title: "項目", completed: "false" }],
      [{ title: "a".repeat(121), completed: false }],
      Array.from({ length: 21 }, () => ({ title: "項目", completed: false })),
    ]) {
      const invalid = { ...draft, plans: [{ ...goal, checklist }] };
      expect(
        (await app.post("year-save", auth, { mode: "draft", revision: null, draft: invalid }))
          .status,
      ).toBe(400);
    }
    const incomplete = {
      ...draft,
      plans: [{ ...goal, checklist: [{ title: "", completed: false }] }],
    };
    expect(
      (await app.post("year-save", auth, { mode: "publish", revision: null, draft: incomplete }))
        .status,
    ).toBe(400);
    expect(
      (await app.post("year-save", auth, { mode: "draft", revision: null, draft: incomplete }))
        .status,
    ).toBe(200);
  });

  it("protects a year against duplicate creation and concurrent writes", async () => {
    const auth = await app.signIn();
    const draft = emptyYear(2029);
    expect(
      (await app.post("year-save", auth, { mode: "draft", revision: null, draft })).status,
    ).toBe(200);
    expect(
      (await app.post("year-save", auth, { mode: "draft", revision: null, draft })).status,
    ).toBe(409);
    const responses = await Promise.all([
      app.post("year-save", auth, {
        mode: "draft",
        revision: 1,
        draft: { ...draft, theme: "one" },
      }),
      app.post("year-save", auth, {
        mode: "draft",
        revision: 1,
        draft: { ...draft, theme: "two" },
      }),
    ]);
    expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([200, 409]);
  });
});

describe("calendar API authorization", () => {
  it("uses existing owner, Origin and CSRF protection and shows missing configuration", async () => {
    const auth = await app.signIn();
    for (const route of [
      "calendar-entries",
      "calendar-save",
      "calendar-preview",
      "calendar-sync",
    ]) {
      expect((await app.post(route, { cookie: "", csrf: "" })).status).toBe(401);
      expect((await app.post(route, { ...auth, csrf: "wrong" })).status).toBe(403);
      expect(
        (await app.post(route, auth, {}, { origin: "https://elsewhere.example.test" })).status,
      ).toBe(403);
    }
    const response = await app.post("calendar-entries", auth);
    expect(await response.json()).toEqual({ entries: [], configured: false });
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    expect((await app.post("calendar-preview", auth)).status).toBe(503);
  });
});
