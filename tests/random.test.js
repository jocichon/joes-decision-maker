// Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomIndex } from "../js/random.js";

// A fake random source that returns the given numbers in order.
function fakeSource(values) {
  let i = 0;
  return (array) => {
    array[0] = values[i++];
    return array;
  };
}

test("always returns a whole number from 0 to n - 1", () => {
  for (const n of [1, 2, 3, 6, 7, 12]) {
    for (let draw = 0; draw < 1000; draw++) {
      const index = randomIndex(n);
      assert.ok(Number.isInteger(index));
      assert.ok(index >= 0 && index < n, `got ${index} for n = ${n}`);
    }
  }
});

test("returns 0 when there is only one option", () => {
  assert.equal(randomIndex(1), 0);
});

test("rejects invalid counts", () => {
  for (const bad of [0, -1, 2.5, NaN, Infinity, "6", undefined, 2 ** 32 + 1]) {
    assert.throws(() => randomIndex(bad), RangeError, `should reject ${bad}`);
  }
});

test("draws again when the number is in the biased top range", () => {
  // For n = 3, the limit is floor(2^32 / 3) * 3 = 4294967295.
  // 4294967295 is at the limit, so it must be rejected; 7 is accepted.
  const index = randomIndex(3, fakeSource([4294967295, 7]));
  assert.equal(index, 7 % 3);
});

test("accepts the number just below the limit", () => {
  const index = randomIndex(3, fakeSource([4294967294]));
  assert.equal(index, 4294967294 % 3);
});

test("picks each option about equally often", () => {
  // 60,000 draws over 6 options: each should come up about 10,000 times.
  // The chi-square test below fails by chance only about 1 run in 1,000.
  const n = 6;
  const draws = 60000;
  const counts = new Array(n).fill(0);
  for (let i = 0; i < draws; i++) counts[randomIndex(n)]++;

  const expected = draws / n;
  const chiSquare = counts.reduce((sum, c) => sum + (c - expected) ** 2 / expected, 0);

  // Critical value for 5 degrees of freedom at p = 0.001.
  assert.ok(chiSquare < 20.52, `counts look uneven: ${counts.join(", ")}`);
});
