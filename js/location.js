/*
 * Finding where the user is, for Dinner Dice (ADR 0004).
 *
 * - Only called after the user taps "Use my location".
 * - Reads the location once (never tracks it), at low accuracy.
 * - Rounds it to 3 decimal places (about 100 m) before anything else
 *   sees it.
 * - Never stores it. The caller keeps it in memory for this visit only.
 *
 * getLocation takes an optional `geo` argument so tests can pass a
 * fake. The app leaves it out and gets navigator.geolocation.
 */

const DECIMALS = 3;

// The reasons a location can't be found, in words the screen can show.
export const LOCATION_ERRORS = {
  denied: "Location is turned off for this site.",
  unavailable: "Your location couldn't be found.",
  timeout: "Finding your location took too long.",
  unsupported: "This browser can't share its location.",
};

// Browser error codes: 1 = permission denied, 2 = unavailable, 3 = timeout.
const ERROR_BY_CODE = { 1: "denied", 2: "unavailable", 3: "timeout" };

/* ---------- Pure functions (tested in tests/location.test.js) ---------- */

export function roundCoordinate(value) {
  const factor = 10 ** DECIMALS;
  return Math.round(value * factor) / factor;
}

export function roundLocation({ lat, lng }) {
  return { lat: roundCoordinate(lat), lng: roundCoordinate(lng) };
}

/* ---------- Asking the browser ---------- */

// Resolves to { lat, lng }, rounded. Rejects with an Error whose
// `reason` is one of the keys of LOCATION_ERRORS.
export function getLocation(geo = globalThis.navigator?.geolocation) {
  return new Promise((resolve, reject) => {
    const fail = (reason) => {
      const error = new Error(LOCATION_ERRORS[reason]);
      error.reason = reason;
      reject(error);
    };

    if (!geo) {
      fail("unsupported");
      return;
    }

    geo.getCurrentPosition(
      (position) => {
        resolve(roundLocation({ lat: position.coords.latitude, lng: position.coords.longitude }));
      },
      (error) => fail(ERROR_BY_CODE[error.code] ?? "unavailable"),
      {
        enableHighAccuracy: false, // a rough fix is enough to rank restaurants
        timeout: 10000,
        maximumAge: 5 * 60 * 1000, // the browser may reuse a fix up to 5 minutes old
      },
    );
  });
}
