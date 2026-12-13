import type { Action, ActionStatus, Run } from "./shared";

type SqlValue = string | number | null;
type BoundStatement = {
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: Array<T> }>;
  run(): Promise<{ success: boolean }>;
};
export type DashboardDb = {
  prepare(sql: string): { bind(...values: Array<SqlValue>): BoundStatement };
};

export type Session = {
  id: string;
  user_id: number;
  login: string;
  csrf: string;
  encrypted_token: string;
};
export type ActionRow = {
  id: string;
  kind: Action["kind"];
  target: string;
  title: string | null;
  source_id: number | null;
  status: ActionStatus;
  started_at: number;
  url: string | null;
  error: string | null;
};

const MINUTE = 60_000;
export const approvalMs = 5 * MINUTE;
const duplicateMs = 10 * MINUTE;
const processingMs = MINUTE;
const pendingMs = 5 * MINUTE;

export class DashboardStore {
  constructor(private db: DashboardDb) {}

  async rate(key: string, now: number, limit: number): Promise<boolean> {
    const row = await this.db
      .prepare(`
      INSERT INTO dashboard_rate (key, window, count) VALUES (?, ?, 1)
      ON CONFLICT (key) DO UPDATE SET window = excluded.window,
        count = CASE WHEN dashboard_rate.window = excluded.window THEN count + 1 ELSE 1 END
      WHERE dashboard_rate.window != excluded.window OR count < ?
      RETURNING count
    `)
      .bind(key, Math.floor(now / MINUTE), limit)
      .first();
    return row !== null;
  }

  async addOauth(stateHash: string, verifier: string, expires: number) {
    await this.db
      .prepare(`INSERT INTO dashboard_oauth VALUES (?, ?, ?)`)
      .bind(stateHash, verifier, expires)
      .run();
  }

  async takeOauth(stateHash: string, now: number) {
    return this.db
      .prepare(
        `DELETE FROM dashboard_oauth WHERE state_hash = ? AND expires_at > ? RETURNING verifier`,
      )
      .bind(stateHash, now)
      .first<{ verifier: string }>();
  }

  async addSession(session: Session, expires: number) {
    await this.db
      .prepare(
        `INSERT INTO dashboard_sessions (id, user_id, login, csrf, encrypted_token, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        session.id,
        session.user_id,
        session.login,
        session.csrf,
        session.encrypted_token,
        expires,
      )
      .run();
  }

  async session(id: string, owner: number, now: number) {
    return this.db
      .prepare(
        `SELECT id, user_id, login, csrf, encrypted_token FROM dashboard_sessions WHERE encrypted_token IS NOT NULL AND id = ? AND user_id = ? AND expires_at > ?`,
      )
      .bind(id, owner, now)
      .first<Session>();
  }

  async logout(id: string) {
    await this.db.prepare(`DELETE FROM dashboard_sessions WHERE id = ?`).bind(id).run();
  }

  async prune(now: number) {
    await Promise.all([
      this.db.prepare(`DELETE FROM dashboard_oauth WHERE expires_at <= ?`).bind(now).run(),
      this.db.prepare(`DELETE FROM dashboard_sessions WHERE expires_at <= ?`).bind(now).run(),
      this.db
        .prepare(`DELETE FROM dashboard_rate WHERE window < ?`)
        .bind(Math.floor(now / MINUTE) - 60)
        .run(),
      this.db
        .prepare(`DELETE FROM dashboard_actions WHERE status = 'review' AND expires_at <= ?`)
        .bind(now)
        .run(),
      this.db
        .prepare(
          `DELETE FROM dashboard_actions WHERE status IN ('succeeded', 'failed', 'closed') AND updated_at < ?`,
        )
        .bind(now - 30 * 24 * 60 * MINUTE)
        .run(),
    ]);
  }

  async addReview(
    id: string,
    session: Session,
    hash: string,
    key: string,
    action: Action,
    target: string,
    sourceId: number | null,
    now: number,
  ) {
    await this.db
      .prepare(`
      INSERT INTO dashboard_actions (id, session_id, user_id, payload_hash, operation_key, kind, target, title, source_id, status, expires_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'review', ?, ?)
    `)
      .bind(
        id,
        session.id,
        session.user_id,
        hash,
        key,
        action.kind,
        target,
        action.kind === "issue" ? action.title : null,
        sourceId,
        now + approvalMs,
        now,
      )
      .run();
  }

  async cancelReview(id: string, session: Session) {
    return this.db
      .prepare(
        `DELETE FROM dashboard_actions WHERE id = ? AND session_id = ? AND status = 'review' RETURNING id`,
      )
      .bind(id, session.id)
      .first();
  }

  async review(id: string, session: Session, hash: string, now: number) {
    return this.db
      .prepare(`SELECT target, source_id FROM dashboard_actions WHERE id = ? AND session_id = ?
      AND payload_hash = ? AND status = 'review' AND expires_at > ?`)
      .bind(id, session.id, hash, now)
      .first<Pick<ActionRow, "target" | "source_id">>();
  }

  async claim(id: string, session: Session, hash: string, now: number) {
    // The write only starts after one committed conditional update, even across different Workers.
    return this.db
      .prepare(`
      UPDATE OR IGNORE dashboard_actions AS review SET status = 'processing', started_at = ?, updated_at = ?
      WHERE id = ? AND session_id = ? AND payload_hash = ? AND status = 'review' AND expires_at > ?
        AND EXISTS (SELECT 1 FROM dashboard_sessions WHERE id = ? AND user_id = ? AND expires_at > ?)
        AND NOT EXISTS (SELECT 1 FROM dashboard_actions AS run
          WHERE run.user_id = review.user_id AND run.operation_key = review.operation_key
            AND run.status = 'succeeded' AND run.updated_at > ?)
      RETURNING *
    `)
      .bind(
        now,
        now,
        id,
        session.id,
        hash,
        now,
        session.id,
        session.user_id,
        now,
        now - duplicateMs,
      )
      .first<ActionRow>();
  }

  async settle(
    row: ActionRow,
    status: ActionStatus,
    now: number,
    url: string | null,
    error: string | null,
  ) {
    return this.db
      .prepare(`UPDATE dashboard_actions SET status = ?, updated_at = ?, url = ?, error = ?
      WHERE id = ? AND status = ? RETURNING *`)
      .bind(status, now, url, error, row.id, row.status)
      .first<ActionRow>();
  }

  async expireRuns(userId: number, now: number) {
    await this.db
      .prepare(`UPDATE dashboard_actions SET status = 'unknown', updated_at = ?, error = 'write_unconfirmed'
      WHERE user_id = ? AND ((status = 'processing' AND started_at <= ?) OR (status = 'pending' AND started_at <= ?))`)
      .bind(now, userId, now - processingMs, now - pendingMs)
      .run();
  }

  async findRun(id: string, userId: number) {
    return this.db
      .prepare(
        `SELECT * FROM dashboard_actions WHERE id = ? AND user_id = ? AND started_at IS NOT NULL`,
      )
      .bind(id, userId)
      .first<ActionRow>();
  }

  async history(userId: number) {
    const { results } = await this.db
      .prepare(`SELECT * FROM dashboard_actions WHERE user_id = ? AND started_at IS NOT NULL
      ORDER BY status IN ('processing', 'pending', 'unknown') DESC, started_at DESC LIMIT 20`)
      .bind(userId)
      .all<ActionRow>();
    return results.map(presentRun);
  }
}

export function presentRun(row: ActionRow): Run {
  return {
    id: row.id,
    kind: row.kind,
    target: row.target,
    title: row.title,
    status: row.status,
    startedAt: row.started_at,
    url: row.url,
    error: row.error,
  };
}
