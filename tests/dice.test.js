// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { FACES, faceRotation, nextRotation, faceShown } from "../js/dice.js";

test("each face's rotation shows that face", () => {
  for (const face of FACES) {
    assert.equal(faceShown(faceRotation(face)), face);
  }
});

test("every roll lands on the chosen face, from any starting position", () => {
  let current = { x: 0, y: 0 };
  for (let roll = 0; roll < 60; roll++) {
    const face = FACES[roll % FACES.length];
    const next = nextRotation(current, face);
    assert.equal(faceShown(next), face, `roll ${roll} should show ${face}`);
    current = next;
  }
});

test("every roll tumbles at least two full turns on each axis", () => {
  let current = { x: 37, y: -110 };
  for (let roll = 0; roll < 30; roll++) {
    const next = nextRotation(current, FACES[(roll * 5) % 6]);
    assert.ok(next.x - current.x >= 720, `x only turned ${next.x - current.x}°`);
    assert.ok(next.y - current.y >= 720, `y only turned ${next.y - current.y}°`);
    assert.ok(next.x - current.x < 720 + 360);
    assert.ok(next.y - current.y < 720 + 360);
    current = next;
  }
});

test("there are six distinct faces, and unknown faces are rejected", () => {
  assert.equal(new Set(FACES).size, 6);
  assert.throws(() => faceRotation("side"), RangeError);
});

test("a rotation between faces shows no face", () => {
  assert.equal(faceShown({ x: 45, y: 0 }), null);
});
