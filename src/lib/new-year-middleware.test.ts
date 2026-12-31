import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CloudContextVariables } from "void";
import newYearMiddleware from "../../middleware/00.new-year-theme";
import { Temporal } from "./time";

function app() {
  const instance = new Hono<{ Variables: CloudContextVariables }>();
  // Same Hono middleware context used by Void; only public presentation metadata is tested.
  instance.use("*", newYearMiddleware);
  instance.get("*", (c) => c.json(c.get("shared")));
  return instance;
}

describe("SSR New Year data", () => {
  afterEach(() => vi.restoreAllMocks());

  it("sets the Japanese season for public pages and leaves operational pages normal", async () => {
    vi.spyOn(Temporal.Now, "instant").mockReturnValue(
      Temporal.Instant.from("2026-12-31T15:00:00Z"),
    );
    const instance = app();
    expect(await (await instance.request("/")).json()).toEqual({
      newYearSeason: 2027,
      seasonalPortfolio: true,
    });
    expect(await (await instance.request("/dashboard")).json()).toEqual({
      newYearSeason: null,
      seasonalPortfolio: false,
    });
    expect(await (await instance.request("/utils-tools/money-check")).json()).toEqual({
      newYearSeason: null,
      seasonalPortfolio: false,
    });
  });

  it("never serializes an active year outside the Japanese three days", async () => {
    vi.spyOn(Temporal.Now, "instant").mockReturnValue(
      Temporal.Instant.from("2027-01-03T15:00:00Z"),
    );
    expect(await (await app().request("/profile")).json()).toEqual({
      newYearSeason: null,
      seasonalPortfolio: true,
    });
  });
});
