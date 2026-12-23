/*
 * Saves and loads the app's settings on this device (ADR 0009).
 *
 * Only two things are ever stored:
 *   jdm-options         the wheel's options: up to 12 short strings
 *   jdm-dinner-filters  Dinner Dice price and rating choices
 *
 * Storage can be missing, full or blocked (for example in private
 * browsing), so nothing here ever throws. Loads fall back to defaults,
 * and saves return false if they didn't work.
 *
 * Every function takes an optional last argument, `store`, so tests can
 * pass in a fake. The app leaves it out and gets localStorage.
 */

export const MAX_OPTIONS = 12;
export const MAX_OPTION_LENGTH = 40;

export const PRICE_CHOICES = ["any", "$", "$$", "$$$"];
export const RATING_CHOICES = ["any", "4", "4.5"];
export const DEFAULT_FILTERS = Object.freeze({ price: "any", rating: "any" });

const OPTIONS_KEY = "jdm-options";
const FILTERS_KEY = "jdm-dinner-filters";

// localStorage, or null if the browser won't allow it.
function defaultStore() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// Reads and parses a stored value. Returns undefined if it's missing
// or can't be read.
function read(key, store) {
  if (!store) return undefined;
  try {
    const raw = store.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// Writes a value. Returns true if it was saved.
function write(key, value, store) {
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Keeps only usable options: non-empty strings, trimmed, at most
// MAX_OPTION_LENGTH characters, and at most MAX_OPTIONS of them.
function cleanOptions(list) {
  return list
    .filter((item) => typeof item === "string")
    .map((item) => item.trim().slice(0, MAX_OPTION_LENGTH))
    .filter((item) => item.length > 0)
    .slice(0, MAX_OPTIONS);
}

/* ---------- Wheel options ---------- */

// Returns the saved options, or `defaults` if none are saved or the
// saved value isn't a list. An empty saved list stays empty: the user
// cleared it on purpose.
export function loadOptions(defaults = [], store = defaultStore()) {
  const saved = read(OPTIONS_KEY, store);
  return Array.isArray(saved) ? cleanOptions(saved) : [...defaults];
}

export function saveOptions(options, store = defaultStore()) {
  return write(OPTIONS_KEY, cleanOptions(options), store);
}

/* ---------- Dinner Dice filters ---------- */

// Returns the saved filters. Any value that's missing or not one of
// the allowed choices falls back to "any".
export function loadDinnerFilters(store = defaultStore()) {
  const saved = read(FILTERS_KEY, store);
  const filters = saved && typeof saved === "object" ? saved : {};
  return {
    price: PRICE_CHOICES.includes(filters.price) ? filters.price : DEFAULT_FILTERS.price,
    rating: RATING_CHOICES.includes(filters.rating) ? filters.rating : DEFAULT_FILTERS.rating,
  };
}

export function saveDinnerFilters({ price, rating }, store = defaultStore()) {
  if (!PRICE_CHOICES.includes(price) || !RATING_CHOICES.includes(rating)) return false;
  return write(FILTERS_KEY, { price, rating }, store);
}
