import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Temporal } from "@/lib/time";
import { SiteFooter } from "./site-footer";

describe("site footer", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["2026-12-31T14:59:59Z", "© 2026 UtakataKyosui"],
    ["2026-12-31T15:00:00Z", "© 2027 UtakataKyosui"],
  ])("shows the current year in Japan at %s", (now, copyright) => {
    vi.spyOn(Temporal.Now, "instant").mockReturnValue(Temporal.Instant.from(now));
    expect(renderToStaticMarkup(<SiteFooter />)).toContain(copyright);
  });
});
