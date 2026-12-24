/*
 * The only file that talks to Google (ADR 0002).
 *
 * searchRestaurants(searchArea, filters) finds up to six restaurants
 * that are open now, closest first (ADR 0005), using Text Search from
 * the Maps JavaScript API.
 *
 * Google's script is loaded the first time Dinner Dice searches, never
 * before, so the rest of the app contacts no one.
 *
 * The pure functions at the top have no DOM or network access, so they
 * can be tested in Node.
 */

import { GOOGLE_MAPS_API_KEY } from "./config.js";

export const MAX_PLACES = 6;
const SEARCH_RADIUS_METERS = 3000;

// Only these fields are requested. Rating, price and opening hours are
// left out on purpose: requesting them moves every search to Google's
// more expensive Enterprise tier (ADR 0005).
export const FIELDS = ["id", "displayName", "location", "primaryTypeDisplayName", "googleMapsURI"];

// Our price choices, as Google price levels.
const PRICE_LEVELS = {
  $: ["INEXPENSIVE"],
  $$: ["MODERATE"],
  $$$: ["EXPENSIVE", "VERY_EXPENSIVE"],
};

/* ---------- Pure functions (tested in tests/places.test.js) ---------- */

// Builds the Text Search request.
//   searchArea: { lat, lng } from the device, or { text } that was typed
//   filters:    { price, rating } from storage.js
//   enums:      google.maps.places, or a stand-in in tests
export function buildSearchRequest(searchArea, filters, enums) {
  const request = {
    fields: FIELDS,
    includedType: "restaurant",
    useStrictTypeFiltering: true,
    isOpenNow: true,
    maxResultCount: MAX_PLACES,
  };

  if ("text" in searchArea) {
    // A typed area: let Google find it, ranked by relevance.
    request.textQuery = `restaurants in ${searchArea.text}`;
    request.rankPreference = enums.SearchByTextRankPreference.RELEVANCE;
  } else {
    request.textQuery = "restaurants";
    request.locationBias = {
      center: { lat: searchArea.lat, lng: searchArea.lng },
      radius: SEARCH_RADIUS_METERS,
    };
    request.rankPreference = enums.SearchByTextRankPreference.DISTANCE;
  }

  if (filters.price in PRICE_LEVELS) {
    request.priceLevels = PRICE_LEVELS[filters.price].map((level) => enums.PriceLevel[level]);
  }
  if (filters.rating !== "any") {
    request.minRating = Number(filters.rating);
  }

  return request;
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

// Turns a Google Place into the small object the screen uses.
// Distance is only known when the search used the device's location.
export function toPlace(googlePlace, searchArea) {
  const location = googlePlace.location;
  const lat = typeof location?.lat === "function" ? location.lat() : location?.lat;
  const lng = typeof location?.lng === "function" ? location.lng() : location?.lng;
  const hasOrigin = "lat" in searchArea;
  return {
    id: googlePlace.id,
    name: googlePlace.displayName ?? "Unnamed place",
    type: googlePlace.primaryTypeDisplayName ?? "Restaurant",
    distance: hasOrigin && lat != null && lng != null ? distanceMiles(searchArea, { lat, lng }) : null,
    mapsUrl: googlePlace.googleMapsURI ?? null,
  };
}

// Plain-language messages for what can go wrong.
export const SEARCH_ERRORS = {
  limit: "Dinner Dice has reached today's limit. Try again tomorrow.",
  key: "Dinner Dice can't connect to Google right now (the site's key was refused).",
  network: "Couldn't reach Google. Check your connection and try again.",
};

export function searchErrorReason(error) {
  const text = String(error?.message ?? error).toUpperCase();
  if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QUOTA|429/.test(text)) return "limit";
  if (/REFERER|REFERRER|API_KEY|APINOTACTIVATED|NOT AUTHORIZED|PERMISSION_DENIED|403/.test(text)) return "key";
  return "network";
}

/* ---------- Loading Google's script ---------- */

let placesLibrary = null;

function loadPlacesLibrary() {
  if (placesLibrary) return placesLibrary;

  placesLibrary = new Promise((resolve, reject) => {
    const callback = "__jdmMapsReady";
    const fail = (message) => {
      placesLibrary = null; // allow a retry
      reject(new Error(message));
    };

    window[callback] = () => {
      google.maps.importLibrary("places").then(resolve, (error) => fail(error.message));
    };
    // Google calls this if the key is refused (wrong site, API not enabled).
    window.gm_authFailure = () => fail("API_KEY refused");

    const script = document.createElement("script");
    const params = new URLSearchParams({
      key: GOOGLE_MAPS_API_KEY,
      loading: "async",
      callback,
      v: "weekly",
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = () => fail("Network error loading Google Maps");
    document.head.append(script);
  });

  return placesLibrary;
}

/* ---------- Searching ---------- */

// Resolves to up to six places: { id, name, type, distance, mapsUrl }.
// Rejects with an Error whose `reason` is a key of SEARCH_ERRORS.
export async function searchRestaurants(searchArea, filters) {
  try {
    const { Place, SearchByTextRankPreference, PriceLevel } = await loadPlacesLibrary();
    const request = buildSearchRequest(searchArea, filters, { SearchByTextRankPreference, PriceLevel });
    const { places } = await Place.searchByText(request);
    return places.slice(0, MAX_PLACES).map((place) => toPlace(place, searchArea));
  } catch (error) {
    const reason = searchErrorReason(error);
    const friendly = new Error(SEARCH_ERRORS[reason]);
    friendly.reason = reason;
    friendly.cause = error;
    throw friendly;
  }
}
