import { describe, expect, test } from "vitest";
import { getPlayerMovementStep } from "./playerMovement";

describe("getPlayerMovementStep", () => {
  test.each([60, 144])("moves 15 units in one second at %i fps", (fps) => {
    let distance = 0;
    for (let frame = 0; frame < fps; frame += 1) {
      distance += getPlayerMovementStep(1 / fps);
    }
    expect(distance).toBeCloseTo(15);
  });

  test("caps a long frame at 0.75 units", () => {
    expect(getPlayerMovementStep(2)).toBeCloseTo(0.75);
  });

  test("does not move for zero or negative elapsed time", () => {
    expect(getPlayerMovementStep(0)).toBe(0);
    expect(getPlayerMovementStep(-1)).toBe(0);
  });
});
