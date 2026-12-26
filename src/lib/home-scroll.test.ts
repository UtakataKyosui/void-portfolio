import { describe, expect, it } from "vitest";
import { nextObservationOffset } from "./home-scroll";

describe("Home observation wheel stepping", () => {
  // Hero = 700px、Works = 1200px、Profile = 700px、Contact と海底が重なる。
  const stops = [0, 700, 1900, 2600, 2600];
  it("moves a short section by one station in either direction", () => {
    expect(nextObservationOffset(stops, 0, 700, 1)).toBe(700);
    expect(nextObservationOffset(stops, 2600, 700, -1)).toBe(1900);
    expect(nextObservationOffset(stops, 700, 700, -1)).toBe(0);
  });

  it("preserves free scrolling within a tall section and steps only at its edges", () => {
    expect(nextObservationOffset(stops, 700, 700, 1)).toBeNull();
    expect(nextObservationOffset(stops, 900, 700, 1)).toBeNull();
    expect(nextObservationOffset(stops, 1200, 700, 1)).toBe(1900);
    expect(nextObservationOffset(stops, 1900, 700, -1)).toBe(1200);
  });

  it("does not step beyond the first or last station", () => {
    expect(nextObservationOffset(stops, 0, 700, -1)).toBeNull();
    expect(nextObservationOffset(stops, 2600, 700, 1)).toBeNull();
  });
});
