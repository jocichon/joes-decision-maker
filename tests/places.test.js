// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSearchRequest,
  distanceMiles,
  toPlace,
  searchErrorReason,
  FIELDS,
  MAX_PLACES,
} from "../js/places.js";

// Stand-ins for google.maps.places enums.
const enums = {
  SearchByTextRankPreference: { DISTANCE: "DISTANCE", RELEVANCE: "RELEVANCE" },
  PriceLevel: { INEXPENSIVE: "INEXPENSIVE", MODERATE: "MODERATE", EXPENSIVE: "EXPENSIVE", VERY_EXPENSIVE: "VERY_EXPENSIVE" },
};
const NO_FILTERS = { price: "any", rating: "any" };
const HERE = { lat: 47.606, lng: -122.332 };

test("searches near the device: open restaurants, closest first, six at most", () => {
  const request = buildSearchRequest(HERE, NO_FILTERS, enums);
  assert.equal(request.textQuery, "restaurants");
  assert.equal(request.includedType, "restaurant");
  assert.equal(request.isOpenNow, true);
  assert.equal(request.rankPreference, "DISTANCE");
  assert.equal(request.maxResultCount, MAX_PLACES);
  assert.deepEqual(request.locationBias.center, HERE);
  assert.ok(request.locationBias.radius > 0);
});

test("searches a typed area by text, ranked by relevance", () => {
  const request = buildSearchRequest({ text: "98102" }, NO_FILTERS, enums);
  assert.equal(request.textQuery, "restaurants in 98102");
  assert.equal(request.rankPreference, "RELEVANCE");
  assert.equal(request.locationBias, undefined);
  assert.equal(request.isOpenNow, true);
});

test("no filters means no price or rating limits", () => {
  const request = buildSearchRequest(HERE, NO_FILTERS, enums);
  assert.equal(request.priceLevels, undefined);
  assert.equal(request.minRating, undefined);
});

test("maps price choices to Google price levels", () => {
  const levels = (price) => buildSearchRequest(HERE, { price, rating: "any" }, enums).priceLevels;
  assert.deepEqual(levels("$"), ["INEXPENSIVE"]);
  assert.deepEqual(levels("$$"), ["MODERATE"]);
  assert.deepEqual(levels("$$$"), ["EXPENSIVE", "VERY_EXPENSIVE"]);
});

test("maps rating choices to a minimum rating", () => {
  assert.equal(buildSearchRequest(HERE, { price: "any", rating: "4" }, enums).minRating, 4);
  assert.equal(buildSearchRequest(HERE, { price: "any", rating: "4.5" }, enums).minRating, 4.5);
});

test("never requests rating, price or hours fields (they cost more)", () => {
  for (const field of ["rating", "priceLevel", "regularOpeningHours", "currentOpeningHours", "*"]) {
    assert.ok(!FIELDS.includes(field), `${field} should not be requested`);
  }
});

test("works out straight-line distance in miles", () => {
  assert.equal(distanceMiles(HERE, HERE), 0);
  // About 0.7 miles north.
  assert.equal(distanceMiles(HERE, { lat: 47.616, lng: -122.332 }), 0.7);
});

test("turns a Google place into what the screen shows", () => {
  const googlePlace = {
    id: "abc",
    displayName: "Ramen Bar",
    primaryTypeDisplayName: "Ramen Restaurant",
    googleMapsURI: "https://maps.google.com/?cid=1",
    location: { lat: () => 47.616, lng: () => -122.332 },
  };
  assert.deepEqual(toPlace(googlePlace, HERE), {
    id: "abc",
    name: "Ramen Bar",
    type: "Ramen Restaurant",
    distance: 0.7,
    mapsUrl: "https://maps.google.com/?cid=1",
  });
});

test("has no distance for a typed area, and fills in missing details", () => {
  const place = toPlace({ id: "x", location: { lat: 1, lng: 2 } }, { text: "98102" });
  assert.equal(place.distance, null);
  assert.equal(place.name, "Unnamed place");
  assert.equal(place.type, "Restaurant");
  assert.equal(place.mapsUrl, null);
});

test("sorts errors into plain-language reasons", () => {
  assert.equal(searchErrorReason(new Error("RESOURCE_EXHAUSTED: quota")), "limit");
  assert.equal(searchErrorReason(new Error("PERMISSION_DENIED: referer blocked")), "key");
  assert.equal(searchErrorReason(new Error("API_KEY refused")), "key");
  assert.equal(searchErrorReason(new Error("Failed to fetch")), "network");
});
