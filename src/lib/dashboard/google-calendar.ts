import { importPKCS8, SignJWT } from "jose";
import { validateMilestone } from "@/lib/calendar-milestone";
import type { Milestone } from "@/lib/calendar-milestone";
import type { Fetch } from "./github";
import { DashboardError } from "./github";
import { record } from "./shared";

export type CalendarEnv = {
  CALENDAR_ID?: string;
  CALENDAR_SERVICE_ACCOUNT_EMAIL?: string;
  CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY?: string;
};
export type RemoteEvent = {
  id: string;
  etag: string | null;
  milestone: Milestone | null;
  supported: boolean;
};

export function calendarConfigured(env: CalendarEnv) {
  // 個人のprimaryなどを指定させない。Googleの専用セカンダリカレンダーIDに固定する。
  return Boolean(
    env.CALENDAR_ID?.endsWith("@group.calendar.google.com") &&
    env.CALENDAR_SERVICE_ACCOUNT_EMAIL &&
    env.CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY,
  );
}

export function readRemote(value: unknown): RemoteEvent | null {
  const event = record(value);
  if (!event || typeof event.id !== "string" || !event.id || event.id.length > 1024) {
    return null;
  }
  const etag = typeof event.etag === "string" ? event.etag : null;
  if (event.status === "cancelled") {
    return { id: event.id, etag, milestone: null, supported: true };
  }
  // 既存の招待者・繰り返し・非公開予定には一切手を加えない。
  const supported = Boolean(
    etag &&
    (!event.eventType || event.eventType === "default") &&
    !event.recurringEventId &&
    !event.recurrence &&
    !(Array.isArray(event.attendees) && event.attendees.length) &&
    event.visibility !== "private" &&
    event.visibility !== "confidential",
  );
  const start = record(event.start);
  const end = record(event.end);
  const allDay = typeof start?.date === "string" && typeof end?.date === "string";
  const milestone = supported
    ? validateMilestone({
        title: event.summary,
        description: event.description ?? "",
        allDay,
        start: allDay ? start?.date : start?.dateTime,
        end: allDay ? end?.date : end?.dateTime,
      })
    : null;
  return { id: event.id, etag, milestone, supported: Boolean(supported && milestone) };
}

function eventBody(event: Milestone) {
  return {
    summary: event.title,
    description: event.description,
    start: event.allDay ? { date: event.start } : { dateTime: event.start, timeZone: "Asia/Tokyo" },
    end: event.allDay ? { date: event.end } : { dateTime: event.end, timeZone: "Asia/Tokyo" },
  };
}

/** トークン・鍵・カレンダーIDはサーバー内のみ。共有された専用カレンダー以外にアクセスしない。 */
export class GoogleCalendar {
  constructor(
    private id: string,
    private token: string,
    private fetcher: Fetch = fetch,
  ) {}
  private async request(path: string, init: RequestInit = {}) {
    try {
      const headers = new Headers(init.headers);
      headers.set("authorization", `Bearer ${this.token}`);
      headers.set("content-type", "application/json");
      return await this.fetcher(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(this.id)}/events${path}`,
        {
          ...init,
          headers,
          signal: AbortSignal.timeout(10_000),
          redirect: "error",
        },
      );
    } catch {
      throw new DashboardError("calendar_unavailable", 503);
    }
  }
  private check(response: Response) {
    if (response.status === 409 || response.status === 412) {
      throw new DashboardError("calendar_conflict", 409);
    }
    if (!response.ok) {
      throw new DashboardError("calendar_unavailable", 503);
    }
  }
  async list(): Promise<Array<RemoteEvent>> {
    const events: Array<RemoteEvent> = [];
    let token = "";
    for (let page = 0; page < 10; page++) {
      const query = new URLSearchParams({
        maxResults: "250",
        showDeleted: "true",
        singleEvents: "false",
      });
      if (token) {
        query.set("pageToken", token);
      }
      const response = await this.request("?" + query);
      this.check(response);
      const data = record(await response.json());
      if (!Array.isArray(data?.items)) {
        throw new DashboardError("calendar_unavailable", 503);
      }
      for (const value of data.items) {
        const event = readRemote(value);
        if (!event) {
          throw new DashboardError("calendar_unavailable", 503);
        }
        events.push(event);
      }
      if (!data.nextPageToken) {
        return events;
      }
      if (typeof data.nextPageToken !== "string") {
        throw new DashboardError("calendar_unavailable", 503);
      }
      token = data.nextPageToken;
    }
    throw new DashboardError("calendar_too_many", 409);
  }
  async get(id: string): Promise<RemoteEvent | null> {
    const response = await this.request("/" + encodeURIComponent(id));
    if (response.status === 404 || response.status === 410) {
      return null;
    }
    this.check(response);
    const event = readRemote(await response.json());
    if (!event || event.id !== id) {
      throw new DashboardError("calendar_unavailable", 503);
    }
    return event;
  }
  async insert(id: string, milestone: Milestone) {
    const response = await this.request("?sendUpdates=none", {
      method: "POST",
      body: JSON.stringify({ id, ...eventBody(milestone) }),
    });
    this.check(response);
    const event = readRemote(await response.json());
    if (!event?.supported || event.id !== id || !event.milestone) {
      throw new DashboardError("calendar_unavailable", 503);
    }
    return event;
  }
  async update(id: string, etag: string, milestone: Milestone) {
    const response = await this.request("/" + encodeURIComponent(id) + "?sendUpdates=none", {
      method: "PATCH",
      headers: { "If-Match": etag },
      body: JSON.stringify(eventBody(milestone)),
    });
    this.check(response);
    const event = readRemote(await response.json());
    if (!event?.supported || event.id !== id || !event.milestone) {
      throw new DashboardError("calendar_unavailable", 503);
    }
    return event;
  }
  async remove(id: string, etag: string) {
    const response = await this.request("/" + encodeURIComponent(id) + "?sendUpdates=none", {
      method: "DELETE",
      headers: { "If-Match": etag },
    });
    this.check(response);
  }
}

export async function connectCalendar(env: CalendarEnv, fetcher: Fetch = fetch) {
  const {
    CALENDAR_ID: id,
    CALENDAR_SERVICE_ACCOUNT_EMAIL: email,
    CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY: pem,
  } = env;
  if (!id || !email || !pem || !calendarConfigured(env)) {
    throw new DashboardError("calendar_not_configured", 503);
  }
  try {
    const tokenURL = "https://oauth2.googleapis.com/token";
    const key = await importPKCS8(pem.replaceAll(String.raw`\n`, "\n"), "RS256");
    const assertion = await new SignJWT({
      scope: "https://www.googleapis.com/auth/calendar.events",
    })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(email)
      .setAudience(tokenURL)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);
    const response = await fetcher(tokenURL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    const data = record(await response.json());
    if (!response.ok || typeof data?.access_token !== "string") {
      throw new Error("calendar credentials invalid");
    }
    return new GoogleCalendar(id, data.access_token, fetcher);
  } catch {
    throw new DashboardError("calendar_unavailable", 503);
  }
}
