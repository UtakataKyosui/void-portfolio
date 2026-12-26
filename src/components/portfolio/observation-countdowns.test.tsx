import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ObservationCountdowns } from "./observation-countdowns";

describe("observation countdowns", () => {
  it("renders both timers on the server with exact dates and no birth year", () => {
    const html = renderToStaticMarkup(<ObservationCountdowns initialNow="2026-12-26T09:00:00Z" />);
    expect(html).toContain("次の誕生日まで");
    expect(html).toContain("2038年問題まで");
    expect(html).toContain("2038-01-19T03:14:08Z");
    expect(html).toContain("2027-01-18T15:00:00Z");
    expect(html.match(/role="timer"/g)).toHaveLength(2);
    expect(html).toContain('aria-live="off"');
  });

  it("renders the birthday and overflow states without negative numbers", () => {
    const html = renderToStaticMarkup(<ObservationCountdowns initialNow="2038-01-19T03:14:08Z" />);
    expect(html).toContain("今日は誕生日！");
    expect(html).toContain("対象時刻に到達しました。");
    expect(html).not.toContain('role="timer"');
  });
});
