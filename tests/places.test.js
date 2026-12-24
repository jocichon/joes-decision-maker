// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSearchRequest,
  distanceMiles,
  toPlace,
  searchErrorReason,
  FIELD_MASK,
  MAX_PLACES,
} from "../js/places.js";

const NO_FILTERS = { price: "any", rating: "any" };
const HERE = { lat: 47.606, lng: -122.332 };

test("searches near the device: open restaurants, closest first, six at most", () => {
  const body = buildSearchRequest(HERE, NO_FILTERS);
  assert.equal(body.textQuery, "restaurants");
  assert.equal(body.includedType, "restaurant");
  assert.equal(body.strictTypeFiltering, true);
  assert.equal(body.openNow, true);
  assert.equal(body.rankPreference, "DISTANCE");
  assert.equal(body.maxResultCount, MAX_PLACES);
  assert.deepEqual(body.locationBias.circle.center, { latitude: 47.606, longitude: -122.332 });
  assert.ok(body.locationBias.circle.radius > 0);
});

test("searches a typed area by text, ranked by relevance", () => {
  const body = buildSearchRequest({ text: "98102" }, NO_FILTERS);
  assert.equal(body.textQuery, "restaurants in 98102");
  assert.equal(body.rankPreference, "RELEVANCE");
  assert.equal(body.locationBias, undefined);
  assert.equal(body.openNow, true);
});

test("no filters means no price or rating limits", () => {
  const body = buildSearchRequest(HERE, NO_FILTERS);
  assert.equal(body.priceLevels, undefined);
  assert.equal(body.minRating, undefined);
});

test("maps price choices to Google price levels", () => {
  const levels = (price) => buildSearchRequest(HERE, { price, rating: "any" }).priceLevels;
  assert.deepEqual(levels("$"), ["PRICE_LEVEL_INEXPENSIVE"]);
  assert.deepEqual(levels("$$"), ["PRICE_LEVEL_MODERATE"]);
  assert.deepEqual(levels("$$$"), ["PRICE_LEVEL_EXPENSIVE", "PRICE_LEVEL_VERY_EXPENSIVE"]);
});

test("maps rating choices to a minimum rating", () => {
  assert.equal(buildSearchRequest(HERE, { price: "any", rating: "4" }).minRating, 4);
  assert.equal(buildSearchRequest(HERE, { price: "any", rating: "4.5" }).minRating, 4.5);
});

test("never requests rating, price or hours fields (they cost more)", () => {
  const fields = FIELD_MASK.split(",");
  for (const field of ["places.rating", "places.priceLevel", "places.regularOpeningHours", "places.currentOpeningHours", "*"]) {
    assert.ok(!fields.includes(field), `${field} should not be requested`);
  }
});

test("works out straight-line distance in miles", () => {
  assert.equal(distanceMiles(HERE, HERE), 0);
  // About 0.7 miles north.
  assert.equal(distanceMiles(HERE, { lat: 47.616, lng: -122.332 }), 0.7);
});

test("turns a place from Google's response into what the screen shows", () => {
  const googlePlace = {
    id: "abc",
    displayName: { text: "Ramen Bar", languageCode: "en" },
    primaryTypeDisplayName: { text: "Ramen Restaurant", languageCode: "en" },
    googleMapsUri: "https://maps.google.com/?cid=1",
    location: { latitude: 47.616, longitude: -122.332 },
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
  const place = toPlace({ id: "x", location: { latitude: 1, longitude: 2 } }, { text: "98102" });
  assert.equal(place.distance, null);
  assert.equal(place.name, "Unnamed place");
  assert.equal(place.type, "Restaurant");
  assert.equal(place.mapsUrl, null);
});

test("sorts failed responses into plain-language reasons", () => {
  assert.equal(searchErrorReason(429), "limit");
  assert.equal(searchErrorReason(403), "key");
  assert.equal(searchErrorReason(400), "key");
  assert.equal(searchErrorReason(500), "network");
  assert.equal(searchErrorReason(0), "network");
});
