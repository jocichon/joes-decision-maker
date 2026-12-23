// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadOptions,
  saveOptions,
  loadDinnerFilters,
  saveDinnerFilters,
  MAX_OPTIONS,
  MAX_OPTION_LENGTH,
} from "../js/storage.js";

// A stand-in for localStorage that keeps values in memory.
class FakeStore {
  constructor(initial = {}) {
    this.data = new Map(Object.entries(initial));
  }
  getItem(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }
  setItem(key, value) {
    this.data.set(key, String(value));
  }
}

// A store that fails every call, like blocked or full storage.
const brokenStore = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("quota exceeded");
  },
};

const DEFAULTS = ["Pizza", "Tacos"];

/* ---------- Wheel options ---------- */

test("options: saves and loads a list", () => {
  const store = new FakeStore();
  assert.equal(saveOptions(["Movie night", "Board games"], store), true);
  assert.deepEqual(loadOptions(DEFAULTS, store), ["Movie night", "Board games"]);
});

test("options: returns defaults when nothing is saved", () => {
  assert.deepEqual(loadOptions(DEFAULTS, new FakeStore()), DEFAULTS);
});

test("options: returns a copy of the defaults, not the same array", () => {
  const loaded = loadOptions(DEFAULTS, new FakeStore());
  loaded.push("Sushi");
  assert.deepEqual(DEFAULTS, ["Pizza", "Tacos"]);
});

test("options: keeps an empty list the user cleared", () => {
  const store = new FakeStore();
  saveOptions([], store);
  assert.deepEqual(loadOptions(DEFAULTS, store), []);
});

test("options: returns defaults for corrupt or wrong-type data", () => {
  for (const raw of ["{not json", '"a string"', "42", "null", '{"a":1}']) {
    const store = new FakeStore({ "jdm-options": raw });
    assert.deepEqual(loadOptions(DEFAULTS, store), DEFAULTS, `raw: ${raw}`);
  }
});

test("options: drops non-strings and blanks, and trims", () => {
  const store = new FakeStore({ "jdm-options": JSON.stringify(["  Pizza ", 3, "", "   ", null, "Tacos"]) });
  assert.deepEqual(loadOptions(DEFAULTS, store), ["Pizza", "Tacos"]);
});

test(`options: keeps at most ${MAX_OPTIONS}, each at most ${MAX_OPTION_LENGTH} characters`, () => {
  const store = new FakeStore();
  const many = Array.from({ length: 20 }, (_, i) => `Option ${i}`);
  saveOptions([...many, "x".repeat(100)], store);
  const loaded = loadOptions(DEFAULTS, store);
  assert.equal(loaded.length, MAX_OPTIONS);

  saveOptions(["x".repeat(100)], store);
  assert.equal(loadOptions(DEFAULTS, store)[0].length, MAX_OPTION_LENGTH);
});

test("options: never throws when storage fails", () => {
  assert.deepEqual(loadOptions(DEFAULTS, brokenStore), DEFAULTS);
  assert.equal(saveOptions(["Pizza"], brokenStore), false);
});

test("options: works with no storage at all", () => {
  assert.deepEqual(loadOptions(DEFAULTS, null), DEFAULTS);
  assert.equal(saveOptions(["Pizza"], null), false);
});

/* ---------- Dinner Dice filters ---------- */

test("filters: saves and loads price and rating", () => {
  const store = new FakeStore();
  assert.equal(saveDinnerFilters({ price: "$$", rating: "4.5" }, store), true);
  assert.deepEqual(loadDinnerFilters(store), { price: "$$", rating: "4.5" });
});

test("filters: default to any when nothing is saved", () => {
  assert.deepEqual(loadDinnerFilters(new FakeStore()), { price: "any", rating: "any" });
});

test("filters: replace each invalid value with any", () => {
  const store = new FakeStore({
    "jdm-dinner-filters": JSON.stringify({ price: "$$$$", rating: "4" }),
  });
  assert.deepEqual(loadDinnerFilters(store), { price: "any", rating: "4" });
});

test("filters: return defaults for corrupt data", () => {
  for (const raw of ["{not json", "[]", "null", '"cheap"']) {
    const store = new FakeStore({ "jdm-dinner-filters": raw });
    assert.deepEqual(loadDinnerFilters(store), { price: "any", rating: "any" }, `raw: ${raw}`);
  }
});

test("filters: refuse to save values that aren't allowed", () => {
  const store = new FakeStore();
  assert.equal(saveDinnerFilters({ price: "cheap", rating: "4" }, store), false);
  assert.equal(store.getItem("jdm-dinner-filters"), null);
});

test("filters: never throw when storage fails", () => {
  assert.deepEqual(loadDinnerFilters(brokenStore), { price: "any", rating: "any" });
  assert.equal(saveDinnerFilters({ price: "$", rating: "any" }, brokenStore), false);
});

/* ---------- Privacy ---------- */

test("only the two documented keys are ever written", () => {
  const store = new FakeStore();
  saveOptions(["Pizza"], store);
  saveDinnerFilters({ price: "$", rating: "4" }, store);
  assert.deepEqual([...store.data.keys()].sort(), ["jdm-dinner-filters", "jdm-options"]);
});
