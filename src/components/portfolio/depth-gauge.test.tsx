import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DepthGauge, scrollDepth } from "./depth-gauge";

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

  it("renders an accessible return-to-surface anchor even without JavaScript", () => {
    const html = renderToStaticMarkup(<DepthGauge />);
    expect(html).toContain('href="#top"');
    expect(html).toContain('aria-label="水面へ戻る（ページの先頭）"');
  });
});
