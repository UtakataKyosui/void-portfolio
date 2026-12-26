import { describe, expect, it } from "vitest";
import { observationSnapOffset } from "./home-scroll";

describe("Home ScrollTrigger snap destinations", () => {
  // Hero = 700px、Works = 1200px、Profile = 700px、Contact と海底が重なる。
  const stops = [0, 700, 1900, 2600, 2600];
  it("snaps in the scroll direction between short sections", () => {
    expect(observationSnapOffset(stops, 100, 700, 1)).toBe(700);
    expect(observationSnapOffset(stops, 600, 700, -1)).toBe(0);
    expect(observationSnapOffset(stops, 2300, 700, -1)).toBe(1900);
  });

  it("allows free reading inside tall sections", () => {
    expect(observationSnapOffset(stops, 900, 700, 1)).toBe(900);
    expect(observationSnapOffset(stops, 1199, 700, -1)).toBe(1199);
    expect(observationSnapOffset(stops, 1350, 700, 1)).toBe(1900);
    expect(observationSnapOffset(stops, 1750, 700, -1)).toBe(1200);
  });

  it("keeps existing landings, handles duplicate stops and does not overshoot", () => {
    expect(observationSnapOffset(stops, 0, 700, -1)).toBe(0);
    expect(observationSnapOffset(stops, 700, 700, 1)).toBe(700);
    expect(observationSnapOffset(stops, 1900, 700, -1)).toBe(1900);
    expect(observationSnapOffset(stops, 2600, 700, 1)).toBe(2600);
    expect(observationSnapOffset([0, 0], 0, 700, 1)).toBe(0);
  });
});
