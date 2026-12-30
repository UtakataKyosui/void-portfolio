// oxlint-disable no-console
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAchievements, REFRESH_INTERVAL_MS, toAchievement } from "./notion";
import { NOTION_FAILURE_RETRY_MS } from "./notion-cache-scope";

const config = { token: "dummy-token", databaseId: "dummy-database" };
const page = (published = true, archived = false, inTrash = false) => ({
  id: "example",
  archived,
  in_trash: inTrash,
  properties: {
    タイトル: { title: [{ plain_text: "Public achievement" }] },
    公開: { checkbox: published },
  },
});

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-30T12:00:00Z"));
  await getAchievements({});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Notion publication cache", () => {
  it("includes only explicitly public, non-archived records", () => {
    expect(toAchievement(page())?.title).toBe("Public achievement");
    expect(toAchievement(page(false))).toBeNull();
    expect(toAchievement(page(true, true))).toBeNull();
    expect(toAchievement(page(true, false, true))).toBeNull();
    expect(toAchievement({ id: "unknown", properties: { タイトル: { title: [{ plain_text: "unknown" }] } } })).toBeNull();
  });

  it("hides expired publications even when upstream remains unavailable", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json({ results: [page()] }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockRejectedValueOnce(new Error("dummy-token"))
      .mockResolvedValueOnce(Response.json({ results: [] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getAchievements(config)).toHaveLength(1);
    vi.advanceTimersByTime(REFRESH_INTERVAL_MS);
    expect(await getAchievements(config)).toEqual([]);
    expect(await getAchievements(config)).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(NOTION_FAILURE_RETRY_MS);
    expect(await getAchievements(config)).toEqual([]);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("dummy-token");
    vi.advanceTimersByTime(NOTION_FAILURE_RETRY_MS);
    expect(await getAchievements(config)).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("does not reuse entries for changed credential or database", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json({ results: [page()] }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(Response.json({ results: [] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getAchievements(config)).toHaveLength(1);
    expect(await getAchievements({ ...config, token: "changed-token" })).toEqual([]);
    expect(await getAchievements({ ...config, databaseId: "changed-database" })).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
