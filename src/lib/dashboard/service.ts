import {
  configFor,
  digest,
  finishLogin,
  getSession,
  githubToken,
  json,
  loggedOut,
  randomToken,
  startLogin,
  validToken,
} from "./auth";
import type { Config, DashboardEnv } from "./auth";
import { articleOverview, linkArticle, notionRateLimit, unlinkArticle } from "./articles";
import { deleteWork, saveWork, worksOverview } from "./works";
import { ArticleLinkStore } from "../article-links";
import { calendarStore, calendarKey, previewSync, applySync } from "../calendar-store";
import { calendarConfigured, connectCalendar } from "./google-calendar";
import type { CalendarEnv } from "./google-calendar";
import { annualStore } from "../annual-store";
import { WorkStore } from "../works";
import type { ArticleConfig } from "../notion-article";
import { consult } from "./consult";
import type { Model } from "./consult";
import {
  checkFork,
  DashboardError,
  forkSource,
  requireActor,
  requireIssueOwner,
  writeGithub,
} from "./github";
import type { Fetch } from "./github";
import { parseAction, record } from "./shared";
import type { Action, JsonRecord, Review } from "./shared";
import { approvalMs, presentRun } from "./store";
import type { Session } from "./store";

const maxBody = 64 * 1024;
const apiPrefix = "/api/dashboard/";

async function jsonBody(request: Request) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "") ||
    !request.body
  ) {
    throw new DashboardError("invalid_json", 400);
  }
  if (Number(request.headers.get("content-length")) > maxBody) {
    throw new DashboardError("too_large", 413);
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let data = "";
  try {
    while (true) {
      const part: ReadableStreamReadResult<unknown> = await reader.read();
      if (part.done) {
        break;
      }
      const value = part.value;
      // Verify that the request stream contains the byte chunks that TextDecoder accepts.
      // oxlint-disable-next-line @nkzw/no-instanceof
      if (!(value instanceof Uint8Array)) {
        throw new DashboardError("invalid_json", 400);
      }
      size += value.byteLength;
      if (size > maxBody) {
        void reader.cancel().catch(() => {});
        throw new DashboardError("too_large", 413);
      }
      data += decoder.decode(value, { stream: true });
    }
    const input = record(JSON.parse(data + decoder.decode()));
    if (input) {
      return input;
    }
  } catch (error) {
    if (error instanceof DashboardError) {
      throw error;
    }
  } finally {
    reader.releaseLock();
  }
  throw new DashboardError("invalid_json", 400);
}

function validatedAction(input: unknown, session: Session) {
  const action = parseAction(input);
  if (!action) {
    throw new DashboardError("action_input", 400);
  }
  if (action.kind === "issue" && action.repository.split("/")[0] !== session.login.toLowerCase()) {
    throw new DashboardError("issue_destination", 403);
  }
  return action;
}

function targetFor(action: Action, login: string) {
  switch (action.kind) {
    case "repo":
      return `${login}/${action.name}`;
    case "issue":
      return action.repository;
    case "fork":
      return `${login}/${action.source.split("/")[1]}`;
  }
}

async function prepareReview(
  input: unknown,
  config: Config,
  session: Session,
  fetcher: Fetch,
  now: () => number,
) {
  const action = validatedAction(input, session);
  const target = targetFor(action, session.login);
  if (action.kind === "fork" && target.toLowerCase() === action.source) {
    throw new DashboardError("fork_source", 422);
  }
  const sourceId = action.kind === "fork" ? await forkSource(fetcher, action.source) : null;
  const time = now();
  const id = randomToken();
  const hash = await digest(JSON.stringify(action));
  const key = await digest(
    JSON.stringify([
      target.toLowerCase(),
      action.kind === "issue" ? action.title.toLowerCase() : null,
    ]),
  );
  await config.store.addReview(id, session, hash, key, action, target, sourceId, time);
  return json({ id, action, target, expiresAt: time + approvalMs } satisfies Review);
}

async function execute(
  request: Request,
  input: JsonRecord,
  config: Config,
  session: Session,
  fetcher: Fetch,
  now: () => number,
) {
  if (!validToken(input.id) || input.approved !== true) {
    throw new DashboardError("approval_required", 400);
  }
  const action = validatedAction(input.action, session);
  const hash = await digest(JSON.stringify(action));
  const review = await config.store.review(input.id, session, hash, now());
  if (!review || review.target !== targetFor(action, session.login)) {
    throw new DashboardError("review_invalid", 409);
  }
  const token = await githubToken(config, request, session.encrypted_token);
  await requireActor(fetcher, token, session);
  if (action.kind === "issue") {
    await requireIssueOwner(fetcher, token, action.repository, session.user_id);
  }
  if (action.kind === "fork" && (await forkSource(fetcher, action.source)) !== review.source_id) {
    throw new DashboardError("fork_source", 422);
  }
  await config.store.expireRuns(session.user_id, now());
  const run = await config.store.claim(input.id, session, hash, now());
  if (!run) {
    throw new DashboardError("review_conflict", 409);
  }
  const result = await writeGithub(fetcher, token, action, run, config.owner);
  const settled = await config.store.settle(run, result.status, now(), result.url, result.error);
  if (!settled) {
    throw new DashboardError("write_unconfirmed", 503);
  }
  return json(presentRun(settled));
}

async function updateRun(
  input: JsonRecord,
  config: Config,
  session: Session,
  fetcher: Fetch,
  now: () => number,
) {
  if (!validToken(input.id)) {
    throw new DashboardError("action_input", 400);
  }
  await config.store.expireRuns(session.user_id, now());
  const run = await config.store.findRun(input.id, session.user_id);
  if (!run) {
    throw new DashboardError("run_missing", 404);
  }
  const confirmedAbsent = input.confirmedAbsent === true;
  if (confirmedAbsent && (run.status !== "unknown" || run.started_at > now() - approvalMs)) {
    throw new DashboardError("reconcile_wait", 409);
  }
  if (run.kind === "fork" && (run.status === "pending" || run.status === "unknown")) {
    const url = await checkFork(fetcher, run, config.owner);
    if (url) {
      const settled = await config.store.settle(run, "succeeded", now(), url, null);
      return json(
        presentRun(settled ?? (await config.store.findRun(input.id, session.user_id)) ?? run),
      );
    }
  }
  if (confirmedAbsent) {
    const settled = await config.store.settle(run, "closed", now(), null, null);
    return json(
      presentRun(settled ?? (await config.store.findRun(input.id, session.user_id)) ?? run),
    );
  }
  return json(presentRun(run));
}

function d1Stores(env: DashboardEnv) {
  if (!env.DB) {
    throw new DashboardError("not_configured", 503);
  }
  return { works: new WorkStore(env.DB), links: new ArticleLinkStore(env.DB) };
}

export async function dashboardApi(
  request: Request,
  env: DashboardEnv & CalendarEnv & { AI?: Model },
  fetcher: Fetch = fetch,
  now = Date.now,
  notion: ArticleConfig = {},
) {
  try {
    const route = new URL(request.url).pathname.slice(apiPrefix.length);
    const config = configFor(request, env);
    if (!config) {
      throw new DashboardError("not_configured", 503);
    }
    if (route === "login" && request.method === "POST") {
      return await startLogin(request, config, now());
    }
    if (route === "callback" && request.method === "GET") {
      return await finishLogin(request, config, fetcher, now);
    }
    const session = await getSession(request, config, now());
    if (!session) {
      throw new DashboardError("unauthenticated", 401);
    }
    if (request.method !== "POST") {
      throw new DashboardError("method_not_allowed", 405);
    }
    if (
      request.headers.get("origin") !== config.origin ||
      request.headers.get("x-dashboard-csrf") !== session.csrf
    ) {
      throw new DashboardError("csrf", 403);
    }
    if (route === "logout") {
      await config.store.logout(session.id);
      return loggedOut();
    }
    const key = route === "chat" ? "chat" : "actions";
    if (!(await config.store.rate(`${key}:${session.user_id}`, now(), key === "chat" ? 8 : 30))) {
      throw new DashboardError("rate_limited", 429);
    }
    // Notion を呼ぶ操作は、通常の上限とは別の枠で制限する
    const allowNotion = () =>
      config.store.rate(`notion:${session.user_id}`, now(), notionRateLimit);
    const input = await jsonBody(request);
    switch (route) {
      case "chat":
        return json(await consult(input, fetcher, env.AI));
      case "review":
        return await prepareReview(input.action, config, session, fetcher, now);
      case "cancel": {
        if (!validToken(input.id) || !(await config.store.cancelReview(input.id, session))) {
          throw new DashboardError("review_invalid", 409);
        }
        return json({ ok: true });
      }
      case "execute":
        return await execute(request, input, config, session, fetcher, now);
      case "run":
        return await updateRun(input, config, session, fetcher, now);
      case "articles": {
        const { works, links } = d1Stores(env);
        return json(await articleOverview(notion, works, links, now(), allowNotion));
      }
      case "article-link": {
        const { works, links } = d1Stores(env);
        return json(await linkArticle(input, notion, works, links, now(), allowNotion));
      }
      case "article-unlink": {
        const { works, links } = d1Stores(env);
        return json(await unlinkArticle(input, works, links));
      }
      case "calendar-entries":
        return json({
          entries: await calendarStore(env).entries(),
          configured: calendarConfigured(env),
        });
      case "calendar-save":
        return json(await calendarStore(env).save(input));
      case "calendar-preview":
      case "calendar-sync": {
        const id = env.CALENDAR_ID;
        if (!id) {
          throw new DashboardError("calendar_not_configured", 503);
        }
        const google = await connectCalendar(env, fetcher);
        const store = calendarStore(env);
        const key = await calendarKey(id);
        return json(
          route === "calendar-preview"
            ? await previewSync(store, google, key)
            : await applySync(store, google, key, input),
        );
      }
      case "years":
        return json({ entries: await annualStore(env).entries() });
      case "year-save":
        return json(await annualStore(env).save(input));
      case "works":
        return json(await worksOverview(d1Stores(env).works));
      case "work-save":
        return json(await saveWork(input, d1Stores(env).works));
      case "work-delete": {
        const { works, links } = d1Stores(env);
        return json(await deleteWork(input, works, links));
      }
      case "history": {
        await config.store.expireRuns(session.user_id, now());
        return json({ runs: await config.store.history(session.user_id) });
      }
      default:
        throw new DashboardError("not_found", 404);
    }
  } catch (error) {
    if (error instanceof DashboardError) {
      return json({ error: error.code }, error.status);
    }
    return json({ error: "dashboard_unavailable" }, 503);
  }
}
