import { expect, test } from "vitest";
import { influenceCap, nextInfluence } from "./influence";

test("closing half the gap gives mirrored growth and decline", () => {
  let growing = 0;
  let fading = 5;
  for (const expected of [2.5, 3.8, 4.4, 4.7, 4.9, 5, 5]) {
    growing = nextInfluence({ current: growing, power: 5 });
    fading = nextInfluence({ current: fading, power: 0 });
    expect(growing).toBe(expected);
    expect(growing + fading).toBeCloseTo(5);
  }
});

test("each step moves toward the cap without overshoot or stalling", () => {
  for (let power = 0; power <= 6; power++) {
    const cap = influenceCap(power);
    for (let tenths = 0; tenths <= 60; tenths++) {
      const current = tenths / 10;
      const next = nextInfluence({ current, power });
      if (current === cap) expect(next).toBe(cap);
      else expect(Math.abs(cap - next)).toBeLessThan(Math.abs(cap - current));
      expect(next).toBeGreaterThanOrEqual(Math.min(current, cap));
      expect(next).toBeLessThanOrEqual(Math.max(current, cap));
    }
  }
});
