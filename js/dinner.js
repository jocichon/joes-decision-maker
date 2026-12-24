/*
 * The Dinner Dice screen.
 *
 * Step 1, where to search (ADR 0004): the user taps "Use my location"
 * or types a neighborhood or ZIP code. Nothing is asked before that,
 * and the choice is kept in memory for this visit only.
 *
 * Step 2, the die (ADR 0005): up to six open restaurants from Google,
 * a fair roll, the result, Roll again and Not this one, with optional
 * price and rating filters.
 */

import { randomIndex } from "./random.js";
import { createDie } from "./dice.js";
import { getLocation } from "./location.js";
import { searchRestaurants } from "./places.js";
import { loadDinnerFilters, saveDinnerFilters, DEFAULT_FILTERS } from "./storage.js";

// Search again if the list is older than this: places open and close.
const STALE_AFTER_MS = 15 * 60 * 1000;

export function initDinner() {
  const el = {
    locationStep: document.getElementById("location-step"),
    useLocation: document.getElementById("use-location-btn"),
    locationError: document.getElementById("location-error"),
    areaForm: document.getElementById("area-form"),
    areaInput: document.getElementById("area-input"),
    main: document.getElementById("dinner-main"),
    searchAreaText: document.getElementById("search-area-text"),
    changeArea: document.getElementById("change-area-btn"),
    price: document.getElementById("price-filter"),
    rating: document.getElementById("rating-filter"),
    filterHint: document.getElementById("filter-hint"),
    tray: document.getElementById("die-tray"),
    status: document.getElementById("dinner-status"),
    statusText: document.getElementById("dinner-status-text"),
    statusAction: document.getElementById("dinner-status-action"),
    roll: document.getElementById("roll-btn"),
    result: document.getElementById("dinner-result"),
    resultName: document.getElementById("result-name"),
    resultDetail: document.getElementById("result-detail"),
    directions: document.getElementById("directions-link"),
    notThis: document.getElementById("not-this-btn"),
    placesSection: document.getElementById("places-section"),
    list: document.getElementById("place-list"),
    empty: document.getElementById("dinner-empty"),
    startOver: document.getElementById("start-over-btn"),
    announce: document.getElementById("dinner-announce"),
  };

  // Where to search: null until the user chooses, then either
  // { lat, lng } (rounded) or { text: "98102" }. Memory only, never saved.
  let searchArea = null;
  let filters = loadDinnerFilters();

  const die = createDie(el.tray);
  let results = []; // the last search's places
  let places = []; // the places on the die now (results minus "Not this one")
  let searchedAt = 0;
  let filtersChanged = false;
  let searching = false;
  let winner = null; // index into places, or null before a roll
  let rolling = false;
  let statusAction = null;

  /* ---------- Showing things ---------- */

  function describe(place) {
    return place.distance === null ? place.type : `${place.distance} mi · ${place.type}`;
  }

  function setStatus(text, action = null) {
    el.status.hidden = !text;
    el.statusText.textContent = text ?? "";
    statusAction = action?.run ?? null;
    el.statusAction.hidden = !action;
    el.statusAction.textContent = action?.label ?? "";
  }

  function renderPlaces() {
    die.setLabels(places.map((p) => p.name));

    el.list.replaceChildren();
    places.forEach((place, i) => {
      const item = document.createElement("li");
      item.textContent = place.distance === null ? place.name : `${place.name} · ${place.distance} mi`;
      if (i === winner && !rolling) item.classList.add("is-winner"); // not until it lands
      el.list.append(item);
    });

    const haveResults = results.length > 0;
    const allRemoved = haveResults && places.length === 0;
    el.placesSection.hidden = !haveResults || allRemoved;
    el.empty.hidden = !allRemoved;
    el.tray.hidden = allRemoved;
    el.roll.hidden = !haveResults || allRemoved;
    el.roll.disabled = rolling || searching;
    el.notThis.disabled = rolling || searching;
    el.filterHint.hidden = !(filtersChanged && haveResults);
  }

  function showResult() {
    const place = places[winner];
    el.resultName.textContent = place.name;
    el.resultDetail.textContent = describe(place);
    el.directions.hidden = !place.mapsUrl;
    if (place.mapsUrl) el.directions.href = place.mapsUrl;
    el.result.hidden = false;
    el.roll.textContent = "Roll again";
    el.announce.textContent = `Tonight you're having ${place.name}.`;
  }

  function hideResult() {
    el.result.hidden = true;
    el.announce.textContent = "";
  }

  function resetRoll() {
    winner = null;
    hideResult();
    el.roll.textContent = "Roll";
  }

  /* ---------- Searching ---------- */

  function filtersAreSet() {
    return filters.price !== DEFAULT_FILTERS.price || filters.rating !== DEFAULT_FILTERS.rating;
  }

  // Looks up places and puts them on the die. Returns true if there
  // are places to roll.
  async function search() {
    searching = true;
    results = [];
    places = [];
    resetRoll();
    setStatus("Finding open restaurants…");
    renderPlaces();

    try {
      results = await searchRestaurants(searchArea, filters);
      places = [...results];
      searchedAt = Date.now();
      filtersChanged = false;

      if (results.length === 0) {
        setStatus(
          "Nothing open matches nearby right now.",
          filtersAreSet() ? { label: "Loosen filters", run: loosenFilters } : { label: "Change location", run: changeArea },
        );
      } else {
        setStatus(null);
      }
    } catch (error) {
      setStatus(error.message, error.reason === "limit" ? null : { label: "Try again", run: search });
    } finally {
      searching = false;
      renderPlaces();
    }
    return places.length > 0;
  }

  function needsSearch() {
    return filtersChanged || Date.now() - searchedAt > STALE_AFTER_MS;
  }

  /* ---------- Rolling ---------- */

  async function roll() {
    if (rolling || searching) return;
    if (needsSearch()) {
      const ready = await search();
      if (!ready) return;
    }
    if (places.length === 0) return;

    rolling = true;
    winner = randomIndex(places.length); // picked before the die moves (ADR 0006)
    hideResult();
    renderPlaces();

    die.roll(winner, () => {
      rolling = false;
      if (navigator.vibrate) navigator.vibrate(40); // Android only
      renderPlaces();
      showResult();
    });
  }

  // Removes the current winner for this visit and rolls again.
  function notThisOne() {
    if (rolling || winner === null) return;
    places = places.filter((_, i) => i !== winner);
    resetRoll();
    renderPlaces();
    if (places.length > 0) roll();
  }

  // Puts back every place from the last search, with no new lookup.
  function startOver() {
    places = [...results];
    resetRoll();
    renderPlaces();
    el.roll.focus();
  }

  /* ---------- Filters ---------- */

  function onFilterChange() {
    filters = { price: el.price.value, rating: el.rating.value };
    saveDinnerFilters(filters);
    filtersChanged = true;
    // With places on the die, the new filters apply on the next roll,
    // so trying options doesn't use up searches. With nothing to roll,
    // search straight away.
    if (results.length === 0 && !searching) search();
    else renderPlaces();
  }

  function loosenFilters() {
    filters = { ...DEFAULT_FILTERS };
    el.price.value = filters.price;
    el.rating.value = filters.rating;
    saveDinnerFilters(filters);
    search();
  }

  /* ---------- Step 1: where to search ---------- */

  function showStep() {
    const choosing = searchArea === null;
    el.locationStep.hidden = !choosing;
    el.main.hidden = choosing;
    if (!choosing) {
      el.searchAreaText.textContent = "text" in searchArea ? `Near ${searchArea.text}` : "Near you";
    }
  }

  function showLocationError(message) {
    el.locationError.textContent = message;
    el.locationError.hidden = false;
  }

  function startSearching(area) {
    searchArea = area;
    el.locationError.hidden = true;
    showStep();
    search().then(() => el.roll.focus());
  }

  async function useMyLocation() {
    el.useLocation.disabled = true;
    el.useLocation.textContent = "Finding you…";
    el.locationError.hidden = true;
    try {
      startSearching(await getLocation());
    } catch (error) {
      const hint =
        error.reason === "denied"
          ? " You can turn it on in your browser's settings, or type a neighborhood or ZIP code below."
          : " You can try again, or type a neighborhood or ZIP code below.";
      showLocationError(error.message + hint);
    } finally {
      el.useLocation.disabled = false;
      el.useLocation.textContent = "Use my location";
    }
  }

  function useTypedArea(event) {
    event.preventDefault();
    const text = el.areaInput.value.trim().replace(/\s+/g, " ");
    if (!text) {
      showLocationError("Type a neighborhood or ZIP code first.");
      el.areaInput.focus();
      return;
    }
    startSearching({ text });
  }

  function changeArea() {
    searchArea = null;
    results = [];
    places = [];
    resetRoll();
    setStatus(null);
    el.areaInput.value = "";
    showStep();
    renderPlaces();
    el.useLocation.focus();
  }

  /* ---------- Wiring ---------- */

  el.price.value = filters.price;
  el.rating.value = filters.rating;

  el.useLocation.addEventListener("click", useMyLocation);
  el.areaForm.addEventListener("submit", useTypedArea);
  el.changeArea.addEventListener("click", changeArea);
  el.price.addEventListener("change", onFilterChange);
  el.rating.addEventListener("change", onFilterChange);
  el.statusAction.addEventListener("click", () => statusAction?.());
  el.roll.addEventListener("click", roll);
  el.notThis.addEventListener("click", notThisOne);
  el.startOver.addEventListener("click", startOver);

  renderPlaces();
  showStep();
}
