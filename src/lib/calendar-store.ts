import {
  milestoneYear,
  validateMilestone,
  sameMilestone,
  syncDirection,
} from "./calendar-milestone";
import type { Milestone, MilestoneEntry, SyncChange, SyncPreview } from "./calendar-milestone";
import type { DashboardDb } from "./dashboard/store";
import { DashboardError } from "./dashboard/github";
import type { JsonRecord } from "./dashboard/shared";
import type { GoogleCalendar, RemoteEvent } from "./dashboard/google-calendar";

type Row = {
  id: string;
  draft: string | null;
  published: string | null;
  calendar_key: string | null;
  google_id: string | null;
  baseline: string | null;
  revision: number;
};
const localId = () => "p" + crypto.randomUUID().replaceAll("-", "");
const isId = (value: unknown): value is string =>
  typeof value === "string" && /^p[0-9a-f]{32}$/.test(value);
const validRevision = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 1;
const encode = (value: Milestone | null) => (value === null ? null : JSON.stringify(value));

function decode(raw: string | null): Milestone | null {
  if (raw === null) {
    return null;
  }
  const event = validateMilestone(JSON.parse(raw));
  if (!event) {
    throw new Error("Invalid milestone record");
  }
  return event;
}

function present(row: Row): MilestoneEntry {
  return {
    id: row.id,
    draft: decode(row.draft),
    published: decode(row.published),
    revision: row.revision,
    connected: row.google_id !== null,
  };
}

function needRow(row: Row | null) {
  if (!row) {
    throw new DashboardError("calendar_conflict", 409);
  }
  return present(row);
}

export async function calendarKey(id: string) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id)));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class CalendarStore {
  constructor(private db: DashboardDb) {}
  async rows() {
    const { results } = await this.db
      .prepare("SELECT * FROM calendar_milestones ORDER BY id")
      .bind()
      .all<Row>();
    return results;
  }
  async entries() {
    return (await this.rows())
      .filter((row) => row.draft !== null || row.published !== null || row.baseline !== null)
      .map(present);
  }
  /** 公開データだけを公開ルートに渡す。非公開原稿とGoogle IDは取得しない。 */
  async published(year: number): Promise<Array<Milestone>> {
    const { results } = await this.db
      .prepare("SELECT published FROM calendar_milestones WHERE published IS NOT NULL")
      .bind()
      .all<{ published: string }>();
    const events = results
      .map((row) => decode(row.published))
      .filter((event): event is Milestone => event !== null && milestoneYear(event) === year);
    return events.sort((a, b) => a.start.localeCompare(b.start));
  }
  async save(input: JsonRecord) {
    const action = input.action;
    if (
      action !== "draft" &&
      action !== "publish" &&
      action !== "remove" &&
      action !== "unpublish"
    ) {
      throw new DashboardError("calendar_input", 400);
    }
    if (action === "draft" && input.id === null && input.revision === null) {
      const event = validateMilestone(input.milestone);
      if (!event) {
        throw new DashboardError("calendar_input", 400);
      }
      const row = await this.db
        .prepare("INSERT INTO calendar_milestones (id,draft,revision) VALUES (?,?,1) RETURNING *")
        .bind(localId(), encode(event))
        .first<Row>();
      return needRow(row);
    }
    if (!isId(input.id) || !validRevision(input.revision)) {
      throw new DashboardError("calendar_input", 400);
    }
    let query: string;
    let values: Array<string | number | null>;
    if (action === "draft") {
      const event = validateMilestone(input.milestone);
      if (!event) {
        throw new DashboardError("calendar_input", 400);
      }
      query =
        "UPDATE calendar_milestones SET draft=?,revision=revision+1 WHERE id=? AND revision=? RETURNING *";
      values = [encode(event), input.id, input.revision];
    } else {
      // 削除は下書きのみ。公開解除を別の操作とする。
      query =
        action === "remove"
          ? "UPDATE calendar_milestones SET draft=NULL,revision=revision+1 WHERE id=? AND revision=? RETURNING *"
          : action === "publish"
            ? "UPDATE calendar_milestones SET published=draft,revision=revision+1 WHERE id=? AND revision=? AND draft IS NOT NULL RETURNING *"
            : "UPDATE calendar_milestones SET published=NULL,revision=revision+1 WHERE id=? AND revision=? RETURNING *";
      values = [input.id, input.revision];
    }
    return needRow(
      await this.db
        .prepare(query)
        .bind(...values)
        .first<Row>(),
    );
  }
  async reconcile(
    id: string | null,
    revision: number | null,
    key: string,
    googleId: string,
    draft: Milestone | null,
    baseline: Milestone | null,
  ) {
    if (id === null) {
      const row = await this.db
        .prepare(
          "INSERT INTO calendar_milestones (id,draft,calendar_key,google_id,baseline,revision) VALUES (?,?,?,?,?,1) ON CONFLICT(calendar_key,google_id) DO NOTHING RETURNING *",
        )
        .bind(localId(), encode(draft), key, googleId, encode(baseline))
        .first<Row>();
      return needRow(row);
    }
    const row = await this.db
      .prepare(
        "UPDATE calendar_milestones SET draft=?,calendar_key=?,google_id=?,baseline=?,revision=revision+1 WHERE id=? AND revision=? RETURNING *",
      )
      .bind(encode(draft), key, googleId, encode(baseline), id, revision)
      .first<Row>();
    return needRow(row);
  }
}

type Candidate = SyncChange & { row: Row | null; event: RemoteEvent | null };

/** 失敗後の再試行時にも同じGoogleイベントIDを使う。 */
function newGoogleId(row: Row) {
  const prefix = row.id + "a";
  const previous = row.google_id?.startsWith(prefix) ? row.google_id.slice(prefix.length) : "";
  const generation = /^[0-9a-f]+$/.test(previous) ? Number.parseInt(previous, 16) : 0;
  return prefix + (generation + 1).toString(16);
}

function candidates(rows: Array<Row>, remote: Array<RemoteEvent>, key: string) {
  const byId = new Map(remote.map((event) => [event.id, event]));
  const processed = new Set<string>();
  const changes: Array<Candidate> = [];
  let skipped = 0;
  for (const row of rows) {
    if (row.calendar_key !== null && row.calendar_key !== key) {
      skipped++;
      continue;
    }
    const replacement = newGoogleId(row);
    const existing = row.google_id ? byId.get(row.google_id) : null;
    const event = existing?.milestone ? existing : (byId.get(replacement) ?? existing ?? null);
    const googleId = event?.id ?? row.google_id ?? replacement;
    processed.add(googleId);
    if (row.google_id) {
      processed.add(row.google_id);
    }
    if (event && !event.supported) {
      skipped++;
      continue;
    }
    const local = decode(row.draft);
    const remoteMilestone = event?.milestone ?? null;
    const base = decode(row.baseline);
    // 送信後にD1の保存に失敗しても、同じ内容なら新規作成せずに対応関係だけ記録する。
    const direction = syncDirection(local, remoteMilestone, base);
    if (direction) {
      changes.push({
        row,
        event,
        id: row.id,
        revision: row.revision,
        googleId,
        etag: event?.etag ?? null,
        local,
        remote: remoteMilestone,
        direction,
      });
    }
  }
  for (const event of remote) {
    if (processed.has(event.id)) {
      continue;
    }
    if (!event.supported) {
      skipped++;
      continue;
    }
    if (event.milestone) {
      changes.push({
        row: null,
        event,
        id: null,
        revision: null,
        googleId: event.id,
        etag: event.etag,
        local: null,
        remote: event.milestone,
        direction: "pull",
      });
    }
  }
  return { changes, skipped };
}

export async function previewSync(
  store: CalendarStore,
  google: GoogleCalendar,
  key: string,
): Promise<SyncPreview> {
  const [rows, remote] = await Promise.all([store.rows(), google.list()]);
  const { changes, skipped } = candidates(rows, remote, key);
  return {
    changes: changes.map(
      ({ id, revision, googleId, etag, local, remote: remoteMilestone, direction }) => ({
        id,
        revision,
        googleId,
        etag,
        local,
        remote: remoteMilestone,
        direction,
      }),
    ),
    skipped,
  };
}

export async function applySync(
  store: CalendarStore,
  google: GoogleCalendar,
  key: string,
  input: JsonRecord,
) {
  if (
    (input.direction !== "pull" && input.direction !== "push") ||
    (input.id !== null && !isId(input.id)) ||
    (input.revision !== null && !validRevision(input.revision)) ||
    typeof input.googleId !== "string" ||
    (input.etag !== null && typeof input.etag !== "string")
  ) {
    throw new DashboardError("calendar_input", 400);
  }
  const [rows, remote] = await Promise.all([store.rows(), google.list()]);
  const { changes } = candidates(rows, remote, key);
  const change = changes.find(
    (item) =>
      item.id === input.id &&
      item.googleId === input.googleId &&
      item.revision === input.revision &&
      item.etag === input.etag,
  );
  if (!change || (change.direction !== "conflict" && change.direction !== input.direction)) {
    throw new DashboardError("calendar_conflict", 409);
  }
  if (input.direction === "pull") {
    return store.reconcile(
      change.id,
      change.revision,
      key,
      change.googleId,
      change.remote,
      change.remote,
    );
  }
  if (!change.row) {
    throw new DashboardError("calendar_conflict", 409);
  }
  let googleId = change.googleId;
  let result = change.local;
  // If-Matchで差分確認後のGoogle上の変更を上書きしない。
  if (change.local && change.remote) {
    if (!change.etag) {
      throw new DashboardError("calendar_conflict", 409);
    }
    result = (await google.update(googleId, change.etag, change.local)).milestone;
  } else if (change.local) {
    googleId = newGoogleId(change.row);
    result = (await google.insert(googleId, change.local)).milestone;
  } else if (change.remote) {
    if (!change.etag) {
      throw new DashboardError("calendar_conflict", 409);
    }
    await google.remove(googleId, change.etag);
  }
  if (!sameMilestone(result, change.local)) {
    throw new DashboardError("calendar_conflict", 409);
  }
  return store.reconcile(change.id, change.revision, key, googleId, change.local, result);
}

export function calendarStore(env: { DB?: DashboardDb }) {
  if (!env.DB) {
    throw new DashboardError("not_configured", 503);
  }
  return new CalendarStore(env.DB);
}
