import { keyframes, roadAt, TOWER, VAULT } from "./keyframes";
import { boatX, riverX } from "./math";
import { chartFootprint, COLUMN_RADIUS, PIER_RADIUS, PIERS } from "./monuments";

const HALF_LENGTH = 2.9;
/** From the middle of the boat to its side, and to the tip of the oar. */
const HULL = 0.85;
const OAR = 2.1;
const SPARE = 0.3;

const start = keyframes[0].boat + 1.2;
const end = keyframes[keyframes.length - 1].boat - 1.2;

/** Boat positions a hand's width apart, from the first stop to the last. */
const course = Array.from({ length: Math.ceil((start - end) / 0.1) }, (_, i) => start - i * 0.1);

/** Whether something round, standing in the water, is clear of the boat all the way. */
const isClear = (x: number, z: number, radius: number) =>
  course.every((at) => {
    if (Math.abs(at - z) > HALF_LENGTH + radius) return true;
    const side = x - boatX(at);
    return side > 0 ? side > OAR + radius + SPARE : -side > HULL + radius + SPARE;
  });

describe("the boat's course", () => {
  it("keeps clear of Money Mentor's columns", () => {
    for (const { x, z } of chartFootprint()) expect(isClear(x, z, COLUMN_RADIUS)).toBe(true);
  });

  it("keeps clear of the viaduct's piers and the tower", () => {
    for (const x of PIERS) expect(isClear(x, roadAt(x).z, PIER_RADIUS)).toBe(true);
    expect(isClear(TOWER.x, TOWER.z, 13.5)).toBe(true);
  });

  it("passes through the middle of the ring and every gate", () => {
    expect(boatX(VAULT.z)).toBeCloseTo(VAULT.x);
    for (let gate = 0; gate < 8; gate++) expect(boatX(-172 - gate * 8.5)).toBeCloseTo(riverX(-172 - gate * 8.5));
  });

  it("never turns sharply", () => {
    for (const z of course) expect(Math.abs(boatX(z + 0.5) - boatX(z - 0.5))).toBeLessThan(0.7);
  });
});
