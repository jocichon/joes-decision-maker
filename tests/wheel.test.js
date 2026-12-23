// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { sliceColor, targetRotation, sliceAtPointer, labelIsFlipped, SLICE_COLORS } from "../js/wheel.js";

test("the winner's slice always stops under the pointer", () => {
  for (let n = 2; n <= 12; n++) {
    let rotation = 0;
    for (let winner = 0; winner < n; winner++) {
      for (const offset of [-0.35, -0.1, 0, 0.2, 0.35]) {
        rotation = targetRotation(rotation, winner, n, offset);
        assert.equal(sliceAtPointer(rotation, n), winner, `n=${n} winner=${winner} offset=${offset}`);
      }
    }
  }
});

test("every spin turns forwards at least 5 full turns", () => {
  let rotation = 123;
  for (let i = 0; i < 50; i++) {
    const next = targetRotation(rotation, i % 7, 7, 0);
    assert.ok(next - rotation >= 5 * 360, `only turned ${next - rotation}°`);
    assert.ok(next - rotation < 6 * 360);
    rotation = next;
  }
});

test("neighbouring slices never share a colour, including last and first", () => {
  for (let n = 2; n <= 12; n++) {
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      assert.notEqual(sliceColor(i, n), sliceColor(next, n), `n=${n}: slices ${i} and ${next}`);
    }
  }
});

test("label text has at least 4.5:1 contrast on every slice colour", () => {
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const label = luminance("#2b2f36");
  for (const color of SLICE_COLORS) {
    const ratio = (luminance(color) + 0.05) / (label + 0.05);
    assert.ok(ratio >= 4.5, `${color} is only ${ratio.toFixed(2)}:1`);
  }
});

test("labels on the left half of the screen are flipped to read upright", () => {
  assert.equal(labelIsFlipped(90, 0), false); // right side
  assert.equal(labelIsFlipped(270, 0), true); // left side
  assert.equal(labelIsFlipped(90, 180), true); // right slice, turned to the left
  assert.equal(labelIsFlipped(270, 180), false); // left slice, turned to the right
  assert.equal(labelIsFlipped(90, -360 * 5 + 180), true); // negative and multi-turn rotations
});
