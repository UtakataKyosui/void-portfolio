import { githubLogin, limits, record, repositoryName } from "./shared";
import type { Action, Candidate } from "./shared";
import type { ActionRow, Session } from "./store";

const githubApi = "https://api.github.com";
export const authorizeUrl = "https://github.com/login/oauth/authorize";
const tokenUrl = "https://github.com/login/oauth/access_token";
const timeoutMs = 8000;
export type Fetch = (url: string | URL, init?: RequestInit) => Promise<Response>;

export class DashboardError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

type GithubWriteBody =
  | { name: string; description: string; private: boolean }
  | { title: string; body: string }
  | Record<string, never>;

function api(fetcher: Fetch, path: string, token?: string, body?: GithubWriteBody) {
  const headers = new Headers({
    accept: "application/vnd.github+json",
    "x-github-api-version": "2026-03-10",
    "user-agent": "Portfolio-Development-Dashboard",
  });
  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }
  if (body) {
    headers.set("content-type", "application/json");
  }
  return fetcher(`${githubApi}${path}`, {
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
}

async function read(response: Response) {
  return record(await response.json());
}

async function readUser(response: Response) {
  if (!response.ok) {
    return null;
  }
  const data = await read(response);
  return typeof data?.id === "number" && Number.isSafeInteger(data.id) && githubLogin(data.login)
    ? { id: data.id, login: data.login }
    : null;
}

export async function githubUser(fetcher: Fetch, token: string) {
  return readUser(await api(fetcher, "/user", token));
}

export async function exchange(fetcher: Fetch, form: Record<string, string>) {
  const response = await fetcher(tokenUrl, {
    method: "POST",
    body: new URLSearchParams(form),
    redirect: "manual",
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    return null;
  }
  const data = await read(response);
  return typeof data?.access_token === "string" && data.scope === "repo" && !data.error
    ? data.access_token
    : null;
}

export async function searchRepositories(fetcher: Fetch, query: string): Promise<Array<Candidate>> {
  const params = new URLSearchParams({
    q: `${query} is:public`,
    per_page: String(limits.candidates),
  });
  try {
    const response = await api(fetcher, `/search/repositories?${params}`);
    if (response.status === 403 || response.status === 429) {
      throw new DashboardError("search_limited", 429);
    }
    if (response.status === 422) {
      throw new DashboardError("invalid_search", 422);
    }
    if (!response.ok) {
      throw new DashboardError("search_unavailable", 502);
    }
    const data = await read(response);
    if (!Array.isArray(data?.items) || data.incomplete_results === true) {
      throw new DashboardError("search_unavailable", 502);
    }
    return data.items.slice(0, limits.candidates).flatMap((value): Array<Candidate> => {
      const item = record(value);
      if (!repositoryName(item?.full_name) || item?.private !== false) {
        return [];
      }
      const license = record(item.license)?.spdx_id;
      const date = item.updated_at;
      return [
        {
          repository: item.full_name,
          url: `https://github.com/${item.full_name}`,
          license:
            typeof license === "string" &&
            /^[a-z\d.+-]{1,80}$/i.test(license) &&
            license !== "NOASSERTION"
              ? license
              : null,
          updated:
            typeof date === "string" &&
            /^\d{4}-\d{2}-\d{2}T/.test(date) &&
            Number.isFinite(Date.parse(date))
              ? date.slice(0, 10)
              : null,
          description: typeof item.description === "string" ? item.description.slice(0, 400) : "",
        },
      ];
    });
  } catch (error) {
    if (error instanceof DashboardError) {
      throw error;
    }
    throw new DashboardError(
      error instanceof Error && error.name === "TimeoutError"
        ? "search_timeout"
        : "search_unavailable",
      502,
    );
  }
}

export async function forkSource(fetcher: Fetch, name: string) {
  try {
    const response = await api(fetcher, `/repos/${name}`);
    if (response.status === 404 || response.status === 301) {
      throw new DashboardError("fork_source", 422);
    }
    if (!response.ok) {
      throw new DashboardError("github_unavailable", 502);
    }
    const source = await read(response);
    if (
      source?.visibility !== "public" ||
      source.private !== false ||
      typeof source.id !== "number" ||
      !Number.isSafeInteger(source.id) ||
      typeof source.full_name !== "string" ||
      source.full_name.toLowerCase() !== name
    ) {
      throw new DashboardError("fork_source", 422);
    }
    return source.id;
  } catch (error) {
    if (error instanceof DashboardError) {
      throw error;
    }
    throw new DashboardError("github_unavailable", 502);
  }
}

export async function requireIssueOwner(
  fetcher: Fetch,
  token: string,
  repository: string,
  owner: number,
) {
  const response = await api(fetcher, `/repos/${repository}`, token);
  if (response.status === 429 || response.status >= 500) {
    throw new DashboardError("github_unavailable", 502);
  }
  const data = response.ok ? await read(response) : null;
  if (
    record(data?.owner)?.id !== owner ||
    typeof data?.full_name !== "string" ||
    data.full_name.toLowerCase() !== repository
  ) {
    throw new DashboardError("issue_destination", 403);
  }
}

export async function requireActor(fetcher: Fetch, token: string, session: Session) {
  let actor;
  try {
    const response = await api(fetcher, "/user", token);
    if (!response.ok && response.status !== 401 && response.status !== 403) {
      throw new DashboardError("github_unavailable", 502);
    }
    if (response.ok && response.headers.get("x-oauth-scopes")?.trim() !== "repo") {
      throw new DashboardError("github_permissions", 503);
    }
    actor = await readUser(response);
  } catch (error) {
    if (error instanceof DashboardError) {
      throw error;
    }
    throw new DashboardError("github_unavailable", 502);
  }
  if (actor?.id !== session.user_id || actor.login.toLowerCase() !== session.login.toLowerCase()) {
    throw new DashboardError("github_actor", 503);
  }
}

type WriteResult = {
  status: "pending" | "succeeded" | "failed" | "unknown";
  url: string | null;
  error: string | null;
};
const unknown: WriteResult = { status: "unknown", url: null, error: "write_unconfirmed" };

export async function writeGithub(
  fetcher: Fetch,
  token: string,
  action: Action,
  run: ActionRow,
  owner: number,
): Promise<WriteResult> {
  try {
    let response: Response;
    switch (action.kind) {
      case "repo":
        response = await api(fetcher, "/user/repos", token, {
          name: action.name,
          description: action.description,
          private: action.private,
        });
        break;
      case "issue":
        response = await api(fetcher, `/repos/${action.repository}/issues`, token, {
          title: action.title,
          body: action.body,
        });
        break;
      case "fork":
        response = await api(fetcher, `/repos/${action.source}/forks`, token, {});
        break;
    }
    if (action.kind === "fork" && response.status === 202) {
      return { status: "pending", url: null, error: null };
    }
    if ([400, 401, 403, 404, 410, 422, 429, 451].includes(response.status)) {
      return { status: "failed", url: null, error: `github_${response.status}` };
    }
    if (response.status !== 201 || action.kind === "fork") {
      return unknown;
    }
    const data = await read(response);
    if (
      action.kind === "issue" &&
      record(data?.user)?.id === owner &&
      Number.isSafeInteger(data?.number) &&
      typeof data?.number === "number" &&
      data.number > 0
    ) {
      const url = `https://github.com/${run.target}/issues/${data.number}`;
      if (typeof data.html_url === "string" && data.html_url.toLowerCase() === url.toLowerCase()) {
        return { status: "succeeded", url, error: null };
      }
    }
    if (
      action.kind === "repo" &&
      record(data?.owner)?.id === owner &&
      data?.private === action.private &&
      typeof data?.full_name === "string" &&
      data.full_name.toLowerCase() === run.target.toLowerCase()
    ) {
      return { status: "succeeded", url: `https://github.com/${run.target}`, error: null };
    }
    return unknown;
  } catch {
    return unknown;
  }
}

export async function checkFork(
  fetcher: Fetch,
  run: ActionRow,
  owner: number,
): Promise<string | null> {
  try {
    const response = await api(fetcher, `/repos/${run.target}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new DashboardError("github_unavailable", 502);
    }
    const repo = await read(response);
    if (
      repo?.fork === true &&
      repo.private === false &&
      record(repo.owner)?.id === owner &&
      record(repo.parent)?.id === run.source_id &&
      typeof repo.full_name === "string" &&
      repo.full_name.toLowerCase() === run.target.toLowerCase()
    ) {
      return `https://github.com/${run.target}`;
    }
    return null;
  } catch {
    throw new DashboardError("github_unavailable", 502);
  }
}
