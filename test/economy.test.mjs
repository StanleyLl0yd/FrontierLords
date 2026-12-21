import test from "node:test";
import assert from "node:assert/strict";
import { resolveProduction } from "../src/economy.mjs";

test("production and upkeep resolve without mutating input", () => {
  const resources = Object.freeze({ food: 10, wood: 5, gold: 2 });
  assert.deepEqual(resolveProduction(resources, { food: 3, wood: 2, gold: 1 }, { food: 2, wood: 0, gold: 0 }), { food: 11, wood: 7, gold: 3 });
});

test("shortages cannot create negative resources", () => {
  assert.deepEqual(resolveProduction({ food: 0, wood: 0, gold: 0 }, { food: 0, wood: 0, gold: 0 }, { food: 2, wood: 0, gold: 0 }), { food: 0, wood: 0, gold: 0 });
});

test("invalid quantities are rejected", () => {
  assert.throws(() => resolveProduction({ food: -1, wood: 0, gold: 0 }, { food: 0, wood: 0, gold: 0 }, { food: 0, wood: 0, gold: 0 }), RangeError);
});
