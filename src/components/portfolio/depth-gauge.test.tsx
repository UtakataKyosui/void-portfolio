import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DepthGauge, observationStop, scrollDepth } from "./depth-gauge";

describe("Home depth gauge", () => {
  it("tracks the scrollable range including the footer", () => {
    expect(scrollDepth(0, 3000, 1000)).toBe(0);
    expect(scrollDepth(1000, 3000, 1000)).toBe(0.5);
    expect(scrollDepth(2000, 3000, 1000)).toBe(1);
  });

  it("clamps overscroll and handles a page that does not scroll", () => {
    expect(scrollDepth(-25, 3000, 1000)).toBe(0);
    expect(scrollDepth(2050, 3000, 1000)).toBe(1);
    expect(scrollDepth(0, 900, 1000)).toBe(0);
  });

  it("aligns measured section boundaries with the sticky header and clamps contact at the bottom", () => {
    expect(observationStop(69, 69, 3100, 900)).toBe(0);
    expect(observationStop(963, 69, 3100, 900)).toBe(894);
    expect(observationStop(2500, 69, 3100, 900)).toBe(2200);
    expect(scrollDepth(observationStop(963, 69, 3100, 900), 3100, 900)).toBe(894 / 2200);
    expect(observationStop(61, 61, 900, 900)).toBe(0);
  });

  it("renders an accessible return-to-surface anchor even without JavaScript", () => {
    const html = renderToStaticMarkup(<DepthGauge />);
    expect(html).toContain('href="#top"');
    expect(html.match(/data-stop=/g)).toHaveLength(6);
    expect(html.match(/data-stop="[^"]+"/g)).toEqual([
      'data-stop="surface"',
      'data-stop="year"',
      'data-stop="profile"',
      'data-stop="hobby"',
      'data-stop="contact"',
      'data-stop="seabed"',
    ]);
    expect(html).toContain('aria-label="水面へ戻る（ページの先頭）"');
  });
});
