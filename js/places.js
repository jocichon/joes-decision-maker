/*
 * The only file that talks to Google (ADR 0002).
 *
 * searchRestaurants(searchArea, filters) finds up to six restaurants
 * that are open now, closest first (ADR 0005), by calling Places API
 * (New) Text Search directly with fetch.
 *
 * Google is contacted only when Dinner Dice searches, so the rest of
 * the app contacts no one.
 *
 * The pure functions at the top have no network access, so they can
 * be tested in Node.
 */

import { GOOGLE_MAPS_API_KEY } from "./config.js";

const SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
export const MAX_PLACES = 6;
const SEARCH_RADIUS_METERS = 3000;

// Only these fields are requested. Rating, price and opening hours are
// left out on purpose: requesting them moves every search to Google's
// more expensive Enterprise tier (ADR 0005).
export const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.location",
  "places.primaryTypeDisplayName",
  "places.googleMapsUri",
].join(",");

// Our price choices, as Google price levels.
const PRICE_LEVELS = {
  $: ["PRICE_LEVEL_INEXPENSIVE"],
  $$: ["PRICE_LEVEL_MODERATE"],
  $$$: ["PRICE_LEVEL_EXPENSIVE", "PRICE_LEVEL_VERY_EXPENSIVE"],
};

/* ---------- Pure functions (tested in tests/places.test.js) ---------- */

// Builds the Text Search request body.
//   searchArea: { lat, lng } from the device, or { text } that was typed
//   filters:    { price, rating } from storage.js
export function buildSearchRequest(searchArea, filters) {
  const body = {
    includedType: "restaurant",
    strictTypeFiltering: true,
    openNow: true,
    maxResultCount: MAX_PLACES,
  };

  if ("text" in searchArea) {
    // A typed area: let Google find it, ranked by relevance.
    body.textQuery = `restaurants in ${searchArea.text}`;
    body.rankPreference = "RELEVANCE";
  } else {
    body.textQuery = "restaurants";
    body.locationBias = {
      circle: {
        center: { latitude: searchArea.lat, longitude: searchArea.lng },
        radius: SEARCH_RADIUS_METERS,
      },
    };
    body.rankPreference = "DISTANCE";
  }

  if (filters.price in PRICE_LEVELS) {
    body.priceLevels = PRICE_LEVELS[filters.price];
  }
  if (filters.rating !== "any") {
    body.minRating = Number(filters.rating);
  }

  return body;
}

// Straight-line distance in miles, rounded to 0.1.
export function distanceMiles(from, to) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusMiles = 3958.8;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  const miles = 2 * earthRadiusMiles * Math.asin(Math.sqrt(a));
  return Math.round(miles * 10) / 10;
}

// Turns one place from Google's response into the small object the
// screen uses. Distance is only known when the search used the
// device's location.
export function toPlace(googlePlace, searchArea) {
  const lat = googlePlace.location?.latitude;
  const lng = googlePlace.location?.longitude;
  const hasOrigin = "lat" in searchArea;
  return {
    id: googlePlace.id,
    name: googlePlace.displayName?.text ?? "Unnamed place",
    type: googlePlace.primaryTypeDisplayName?.text ?? "Restaurant",
    distance: hasOrigin && lat != null && lng != null ? distanceMiles(searchArea, { lat, lng }) : null,
    mapsUrl: googlePlace.googleMapsUri ?? null,
  };
}

// Plain-language messages for what can go wrong.
export const SEARCH_ERRORS = {
  limit: "Dinner Dice has reached today's limit. Try again tomorrow.",
  key: "Dinner Dice can't connect to Google right now (the site's key was refused).",
  network: "Couldn't reach Google. Check your connection and try again.",
};

// Sorts a failed response into one of the reasons above.
//   status: the HTTP status (0 if the request never got a response)
export function searchErrorReason(status) {
  if (status === 429) return "limit";
  if (status === 400 || status === 401 || status === 403) return "key";
  return "network";
}

/* ---------- Searching ---------- */

function fail(reason, detail) {
  const error = new Error(SEARCH_ERRORS[reason]);
  error.reason = reason;
  error.detail = detail;
  return error;
}

// Resolves to up to six places: { id, name, type, distance, mapsUrl }.
// Rejects with an Error whose `reason` is a key of SEARCH_ERRORS.
export async function searchRestaurants(searchArea, filters) {
  let response;
  try {
    response = await fetch(SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify(buildSearchRequest(searchArea, filters)),
      // Send the full page address, not just the domain, so the key's
      // website restriction (.../joes-decision-maker/*) can match it.
      referrerPolicy: "no-referrer-when-downgrade",
    });
  } catch (networkError) {
    throw fail("network", networkError.message);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    // Google's exact reason, for whoever opens the browser console.
    console.warn(`Places search failed (${response.status}):`, body);
    throw fail(searchErrorReason(response.status), body);
  }

  const data = await response.json();
  return (data.places ?? []).slice(0, MAX_PLACES).map((place) => toPlace(place, searchArea));
}
