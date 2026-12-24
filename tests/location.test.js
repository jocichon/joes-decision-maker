// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { roundCoordinate, roundLocation, getLocation, LOCATION_ERRORS } from "../js/location.js";

// A stand-in for navigator.geolocation.
function fakeGeo({ coords, errorCode }) {
  const calls = [];
  return {
    calls,
    getCurrentPosition(success, failure, options) {
      calls.push(options);
      if (errorCode) failure({ code: errorCode });
      else success({ coords });
    },
  };
}

test("rounds coordinates to 3 decimal places", () => {
  assert.equal(roundCoordinate(47.6062095), 47.606);
  assert.equal(roundCoordinate(-122.3320708), -122.332);
  assert.equal(roundCoordinate(47.6065), 47.607);
  assert.deepEqual(roundLocation({ lat: 47.6062095, lng: -122.3320708 }), { lat: 47.606, lng: -122.332 });
});

test("returns the rounded location, never the precise one", async () => {
  const geo = fakeGeo({ coords: { latitude: 47.6062095, longitude: -122.3320708, accuracy: 5 } });
  assert.deepEqual(await getLocation(geo), { lat: 47.606, lng: -122.332 });
});

test("asks for a single, low-accuracy reading", async () => {
  const geo = fakeGeo({ coords: { latitude: 1, longitude: 2 } });
  await getLocation(geo);
  assert.equal(geo.calls.length, 1);
  assert.equal(geo.calls[0].enableHighAccuracy, false);
  assert.ok(geo.calls[0].timeout > 0);
});

test("explains each browser error in plain words", async () => {
  for (const [code, reason] of [[1, "denied"], [2, "unavailable"], [3, "timeout"], [99, "unavailable"]]) {
    await assert.rejects(getLocation(fakeGeo({ errorCode: code })), (error) => {
      assert.equal(error.reason, reason);
      assert.equal(error.message, LOCATION_ERRORS[reason]);
      return true;
    });
  }
});

test("reports when the browser can't share a location at all", async () => {
  await assert.rejects(getLocation(null), (error) => error.reason === "unsupported");
});
