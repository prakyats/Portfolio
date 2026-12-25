import { journeyProgress, Stop, stopOpacity } from "./progress";

const VIEWPORT = 1000;
const stops: Stop[] = [
  { top: 0, height: 2300 },
  { top: 2300, height: 2300 },
  { top: 4600, height: 1000 },
];

describe("journeyProgress", () => {
  it("lands on each stop when its section reaches the top", () => {
    expect(stops.map((stop) => journeyProgress(stop.top, stops))).toEqual([0, 1, 2]);
  });

  it("never moves backwards or jumps while scrolling down", () => {
    let previous = 0;
    for (let y = 0; y <= 5000; y += 10) {
      const now = journeyProgress(y, stops);
      expect(now).toBeGreaterThanOrEqual(previous);
      expect(now - previous).toBeLessThan(0.05);
      previous = now;
    }
    expect(previous).toBe(2);
  });

  it("snaps to the nearest stop when asked", () => {
    expect(journeyProgress(1000, stops, true)).toBe(0);
    expect(journeyProgress(1300, stops, true)).toBe(1);
  });

  it("stays at the start when the page is pulled above the top", () => {
    expect(journeyProgress(-80, stops)).toBe(0);
  });

  it("copes with a page that has not been laid out", () => {
    expect(journeyProgress(0, [])).toBe(0);
    expect(journeyProgress(0, [{ top: 0, height: 0 }, { top: 0, height: 0 }])).toBe(1);
  });
});

describe("stopOpacity", () => {
  it("shows a stop in full on arrival and hides it before the next one", () => {
    expect(stopOpacity(2300, VIEWPORT, stops[1], false)).toBe(1);
    expect(stopOpacity(4600, VIEWPORT, stops[1], false)).toBe(0);
  });

  it("never shows two stops at once at full strength", () => {
    for (let y = 0; y <= 4600; y += 20) {
      const full = stops.filter((stop, i) => stopOpacity(y, VIEWPORT, stop, i === 2) === 1);
      expect(full.length).toBeLessThanOrEqual(1);
    }
  });

  it("keeps the last stop on screen", () => {
    expect(stopOpacity(4600, VIEWPORT, stops[2], true)).toBe(1);
  });
});
