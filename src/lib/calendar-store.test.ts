import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  calendarConfigured,
  GoogleCalendar,
  readRemote,
  connectCalendar,
} from "./dashboard/google-calendar";
import type { Fetch } from "./dashboard/github";
import type { DashboardDb } from "./dashboard/store";
import { applySync, calendarKey, CalendarStore, previewSync } from "./calendar-store";
import {
  formMilestone,
  eventLabel,
  milestoneYear,
  validateMilestone,
  syncDirection,
} from "./calendar-milestone";
import type { Milestone, SyncChange } from "./calendar-milestone";
import { exportPKCS8, generateKeyPair, jwtVerify } from "jose";

type Remote = {
  id: string;
  etag: string;
  summary?: string;
  description?: string;
  start?: object;
  end?: object;
  status?: string;
  eventType?: string;
  recurrence?: Array<string>;
  attendees?: Array<object>;
  visibility?: string;
};
const calendar = "dedicated@group.calendar.google.com";
const event: Milestone = {
  title: "技術書公開",
  description: "原稿レビュー",
  allDay: true,
  start: "2027-01-19",
  end: "2027-01-20",
};

function toRemote(id: string, milestone: Milestone, etag = '"1"'): Remote {
  return {
    id,
    etag,
    summary: milestone.title,
    description: milestone.description,
    start: milestone.allDay ? { date: milestone.start } : { dateTime: milestone.start },
    end: milestone.allDay ? { date: milestone.end } : { dateTime: milestone.end },
  };
}
function sqliteDb(sqlite: DatabaseSync): DashboardDb {
  return {
    prepare: (sql) => ({
      bind: (...values) => ({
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
let sqlite: DatabaseSync;
let store: CalendarStore;
let google: GoogleCalendar;
let key: string;
let remote: Map<string, Remote>;
let fetcher: ReturnType<typeof vi.fn<Fetch>>;
let version: number;

beforeEach(async () => {
  sqlite = new DatabaseSync(":memory:");
  const dir = new URL("../../db/migrations/", import.meta.url);
  for (const name of readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b))) {
    sqlite.exec(readFileSync(new URL(name, dir), "utf8"));
  }
  store = new CalendarStore(sqliteDb(sqlite));
  key = await calendarKey(calendar);
  remote = new Map();
  version = 2;
  fetcher = vi.fn<Fetch>((url, init) => {
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://www.googleapis.com");
    expect(decodeURIComponent(parsed.pathname)).toContain(calendar);
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer mock-token");
    const method = init?.method ?? "GET";
    const suffix = parsed.pathname.split("/events")[1] ?? "";
    const id = decodeURIComponent(suffix.slice(1));
    const current = remote.get(id);
    if (method === "GET" && !suffix) {
      return Promise.resolve(Response.json({ items: [...remote.values()] }));
    }
    if (method === "GET") {
      return Promise.resolve(
        current ? Response.json(current) : new Response(null, { status: 404 }),
      );
    }
    if (method === "POST") {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const content = JSON.parse(String(init?.body)) as Remote;
      if (remote.has(content.id)) {
        return Promise.resolve(new Response(null, { status: 409 }));
      }
      const created = { ...content, etag: `"${version++}"` };
      remote.set(created.id, created);
      return Promise.resolve(Response.json(created));
    }
    if (!current || new Headers(init?.headers).get("if-match") !== current.etag) {
      return Promise.resolve(new Response(null, { status: 412 }));
    }
    if (method === "DELETE") {
      remote.set(id, { id, etag: `"${version++}"`, status: "cancelled" });
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const content = JSON.parse(String(init?.body)) as Partial<Remote>;
    const updated = { ...current, ...content, etag: `"${version++}"` };
    remote.set(id, updated);
    return Promise.resolve(Response.json(updated));
  });
  google = new GoogleCalendar(calendar, "mock-token", fetcher);
});
afterEach(() => sqlite.close());

async function onlyChange(): Promise<SyncChange> {
  const preview = await previewSync(store, google, key);
  expect(preview.changes).toHaveLength(1);
  const change = preview.changes[0];
  if (!change) {
    throw new Error("expected change");
  }
  return change;
}
async function sync(change: SyncChange, direction: "pull" | "push") {
  return applySync(store, google, key, { ...change, direction });
}
async function add(milestone: Milestone = event) {
  return store.save({ action: "draft", id: null, revision: null, milestone });
}
describe("Temporal calendar values", () => {
  it("keeps all-day dates unshifted and uses inclusive display", () => {
    expect(validateMilestone(event)).toEqual(event);
    expect(eventLabel(event)).toBe("2027-01-19（終日）");
    expect(validateMilestone({ ...event, end: event.start })).toBeNull();
    expect(validateMilestone({ ...event, start: "2027-02-30" })).toBeNull();
  });
  it("converts Japanese civil time and determines the year in JST", () => {
    const value = formMilestone("年初", "", false, "2027-01-01T00:00", "2027-01-01T00:30");
    expect(value).toMatchObject({ start: "2026-12-31T15:00:00Z", end: "2026-12-31T15:30:00Z" });
    if (!value) {
      throw new Error("invalid");
    }
    expect(milestoneYear(value)).toBe(2027);
    expect(eventLabel(value)).toContain("2027-01-01 00:00");
  });
  it("uses three-way comparison and never resolves conflicting edits implicitly", () => {
    const left = { ...event, title: "local" };
    const right = { ...event, title: "remote" };
    expect(syncDirection(event, event, event)).toBeNull();
    expect(syncDirection(left, event, event)).toBe("push");
    expect(syncDirection(event, right, event)).toBe("pull");
    expect(syncDirection(left, right, event)).toBe("conflict");
    expect(syncDirection(null, event, event)).toBe("push");
    expect(syncDirection(event, null, event)).toBe("pull");
  });
});
describe("Calendar synchronization and publication boundary", () => {
  it("creates and edits a remote event, preserves the public snapshot, and imports remote edits", async () => {
    const local = await add();
    expect(await store.published(2027)).toEqual([]);
    expect((await onlyChange()).direction).toBe("push");
    const linked = await sync(await onlyChange(), "push");
    expect(linked.connected).toBe(true);
    expect(linked.id).toBe(local.id);
    expect(remote.size).toBe(1);
    expect((await previewSync(store, google, key)).changes).toEqual([]);
    const published = await store.save({
      action: "publish",
      id: linked.id,
      revision: linked.revision,
    });
    expect(await store.published(2027)).toEqual([event]);
    const edited = { ...event, title: "変更済みローカル" };
    await store.save({
      action: "draft",
      id: published.id,
      revision: published.revision,
      milestone: edited,
    });
    const change = await onlyChange();
    expect(change.direction).toBe("push");
    await sync(change, "push");
    expect(remote.get(change.googleId)?.summary).toBe(edited.title);
    expect(await store.published(2027)).toEqual([event]);
    remote.set(
      change.googleId,
      toRemote(change.googleId, { ...edited, title: "Googleで編集" }, '"external"'),
    );
    const incoming = await onlyChange();
    expect(incoming.direction).toBe("pull");
    const updated = await sync(incoming, "pull");
    expect(updated.draft?.title).toBe("Googleで編集");
    expect(await store.published(2027)).toEqual([event]);
  });
  it("imports only supported dedicated-calendar events once, including time conversion", async () => {
    remote.set("a", toRemote("a", event));
    remote.set("private", { ...toRemote("private", event), visibility: "private" });
    remote.set("repeat", { ...toRemote("repeat", event), recurrence: ["RRULE:FREQ=WEEKLY"] });
    remote.set("guests", { ...toRemote("guests", event), attendees: [{}] });
    const preview = await previewSync(store, google, key);
    expect(preview.skipped).toBe(3);
    const change = await onlyChange();
    expect(change.id).toBeNull();
    expect(change.direction).toBe("pull");
    const imported = await sync(change, "pull");
    expect(imported.draft).toEqual(event);
    expect(imported.published).toBeNull();
    expect((await previewSync(store, google, key)).changes).toEqual([]);
    await expect(sync(change, "pull")).rejects.toMatchObject({ status: 409 });
  });
  it("requires a fresh preview on stale revisions or Google etags; resolves two-sided conflicts explicitly", async () => {
    await add();
    const linked = await sync(await onlyChange(), "push");
    const [id] = [...remote.keys()];
    const left = { ...event, title: "left" };
    const right = { ...event, title: "right" };
    await store.save({
      action: "draft",
      id: linked.id,
      revision: linked.revision,
      milestone: left,
    });
    const stale = await onlyChange();
    remote.set(id, toRemote(id, right, '"remote-edit"'));
    await expect(sync(stale, "push")).rejects.toMatchObject({ status: 409 });
    const conflict = await onlyChange();
    expect(conflict.direction).toBe("conflict");
    expect(remote.get(id)?.summary).toBe("right");
    const resolved = await sync(conflict, "pull");
    expect(resolved.draft).toEqual(right);
    expect((await previewSync(store, google, key)).changes).toEqual([]);
  });
  it("propagates deletion in either direction only after confirmation and leaves public state unchanged", async () => {
    await add();
    let linked = await sync(await onlyChange(), "push");
    linked = await store.save({ action: "publish", id: linked.id, revision: linked.revision });
    await store.save({ action: "remove", id: linked.id, revision: linked.revision });
    const deletion = await onlyChange();
    expect(deletion.direction).toBe("push");
    await sync(deletion, "push");
    expect(remote.get(deletion.googleId)?.status).toBe("cancelled");
    expect(await store.published(2027)).toEqual([event]);
    remote.set("another", toRemote("another", event));
    const imported = await sync(await onlyChange(), "pull");
    remote.set("another", { id: "another", etag: '"deleted"', status: "cancelled" });
    const deleted = await sync(await onlyChange(), "pull");
    expect(deleted.id).toBe(imported.id);
    expect(deleted.draft).toBeNull();
    expect((await previewSync(store, google, key)).changes).toEqual([]);
  });
  it("reconciles a successful Google create after failed local write without duplicate creation", async () => {
    await add();
    const change = await onlyChange();
    remote.set(change.googleId, toRemote(change.googleId, event));
    expect((await onlyChange()).direction).toBe("pull");
    const result = await sync(await onlyChange(), "pull");
    expect(result.connected).toBe(true);
    expect(remote.size).toBe(1);
    expect((await previewSync(store, google, key)).changes).toEqual([]);
  });
  it("keeps creation id stable even when the draft changes after an ambiguous create", async () => {
    const local = await add();
    const change = await onlyChange();
    remote.set(change.googleId, toRemote(change.googleId, event));
    await store.save({
      action: "draft",
      id: local.id,
      revision: local.revision,
      milestone: { ...event, title: "changed after create" },
    });
    const conflict = await onlyChange();
    expect(conflict.googleId).toBe(change.googleId);
    expect(conflict.direction).toBe("conflict");
    await sync(conflict, "push");
    expect(remote.size).toBe(1);
    expect(remote.get(change.googleId)?.summary).toBe("changed after create");
  });
  it("refuses to sync linked events to a different calendar", async () => {
    await add();
    await sync(await onlyChange(), "push");
    const other = await calendarKey("another@group.calendar.google.com");
    remote.clear();
    expect(await previewSync(store, google, other)).toMatchObject({ changes: [], skipped: 1 });
  });
  it("doesn't overwrite or delete remote changes when If-Match fails", async () => {
    await add();
    const linked = await sync(await onlyChange(), "push");
    await store.save({
      action: "draft",
      id: linked.id,
      revision: linked.revision,
      milestone: { ...event, title: "new" },
    });
    const change = await onlyChange();
    fetcher.mockImplementationOnce(() =>
      Promise.resolve(Response.json({ items: [...remote.values()] })),
    );
    fetcher.mockImplementationOnce(() => Promise.resolve(new Response(null, { status: 412 })));
    await expect(sync(change, "push")).rejects.toMatchObject({ status: 409 });
    expect(remote.get(change.googleId)?.summary).toBe(event.title);
    expect((await onlyChange()).direction).toBe("push");
  });
});
describe("Google API credentials and parsing", () => {
  it("only accepts a dedicated secondary calendar and constructs a scoped, nondelegated JWT", async () => {
    const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
    const pem = await exportPKCS8(privateKey);
    const env = {
      CALENDAR_ID: calendar,
      CALENDAR_SERVICE_ACCOUNT_EMAIL: "worker@project.iam.gserviceaccount.com",
      CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY: pem,
    };
    expect(calendarConfigured({ ...env, CALENDAR_ID: "primary" })).toBe(false);
    expect(calendarConfigured(env)).toBe(true);
    const authFetch: Fetch = async (url, init) => {
      expect(url).toBe("https://oauth2.googleapis.com/token");
      const params = new URLSearchParams(String(init?.body));
      expect(params.get("grant_type")).toBe("urn:ietf:params:oauth:grant-type:jwt-bearer");
      const { payload } = await jwtVerify(params.get("assertion") ?? "", publicKey, {
        audience: String(url),
        issuer: env.CALENDAR_SERVICE_ACCOUNT_EMAIL,
      });
      expect(payload.scope).toBe("https://www.googleapis.com/auth/calendar.events");
      expect(payload.sub).toBeUndefined();
      return Response.json({ access_token: "mock-token" });
    };
    expect(await connectCalendar(env, authFetch)).toBeInstanceOf(GoogleCalendar);
  });
  it("ignores unsupported timed data and excludes private metadata from milestone", () => {
    const parsed = readRemote({
      ...toRemote("x", event),
      location: "secret",
      organizer: { email: "secret" },
    });
    expect(parsed?.milestone).toEqual(event);
    expect(readRemote({ ...toRemote("x", event), eventType: "birthday" })?.supported).toBe(false);
  });
});
