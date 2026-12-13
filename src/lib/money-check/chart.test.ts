import { describe, expect, it } from "vitest";

import { barPercent, layoutBalanceChart } from "./chart";

describe("layoutBalanceChart", () => {
  it("1点だけでも中央に描き、残高が同じでも崩れない", () => {
    const l = layoutBalanceChart([{ date: "2025-01-01", balance: 100 }]);
    expect(l.dots).toHaveLength(1);
    expect(l.dots[0]?.x).toBeCloseTo((l.plot.left + l.plot.right) / 2);
    expect(l.path.startsWith("M")).toBe(true);
    expect(Number.isFinite(l.dots[0]?.y)).toBe(true);
  });

  it("日付が後ほど右、残高が高いほど上に描く", () => {
    const l = layoutBalanceChart([
      { date: "2025-01-01", balance: 100 },
      { date: "2025-01-11", balance: 300 },
    ]);
    const [a, b] = l.dots;
    expect(a?.x).toBeLessThan(b?.x ?? 0);
    expect(a?.y).toBeGreaterThan(b?.y ?? 0);
    expect(l.ticks).toHaveLength(5);
    expect(l.path).toMatch(/^M[\d.]+,[\d.]+ L[\d.]+,[\d.]+$/);
  });
});

describe("barPercent", () => {
  it("割合を返し、負値は0、max が0なら 1 で割る", () => {
    expect(barPercent(50, 200)).toBe(25);
    expect(barPercent(-5, 200)).toBe(0);
    expect(barPercent(0, 0)).toBe(0);
  });
});
