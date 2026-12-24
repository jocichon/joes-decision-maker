/*
 * The Dinner Dice screen.
 *
 * Step 1, where to search (ADR 0004): the user taps "Use my location"
 * or types a neighborhood or ZIP code. Nothing is asked before that,
 * and the choice is kept in memory for this visit only.
 *
 * Step 2, the die (ADR 0005): six places, a fair roll, the result,
 * Roll again and Not this one.
 *
 * For now the places are samples. A later PR replaces them with the
 * six closest open restaurants from Google Places, near `searchArea`.
 */

import { randomIndex } from "./random.js";
import { createDie } from "./dice.js";
import { getLocation } from "./location.js";

// Sample places, shown until the real lookup exists. Distances in miles.
const SAMPLE_PLACES = [
  { name: "Pho Shop", type: "Vietnamese", distance: 0.2 },
  { name: "Taqueria", type: "Mexican", distance: 0.3 },
  { name: "Ramen Bar", type: "Japanese", distance: 0.4 },
  { name: "Thai Kitchen", type: "Thai", distance: 0.5 },
  { name: "Pizzeria", type: "Pizza", distance: 0.6 },
  { name: "Burger Joint", type: "Burgers", distance: 0.7 },
];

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
    tray: document.getElementById("die-tray"),
    roll: document.getElementById("roll-btn"),
    result: document.getElementById("dinner-result"),
    resultName: document.getElementById("result-name"),
    resultDetail: document.getElementById("result-detail"),
    directions: document.getElementById("directions-link"),
    notThis: document.getElementById("not-this-btn"),
    list: document.getElementById("place-list"),
    empty: document.getElementById("dinner-empty"),
    startOver: document.getElementById("start-over-btn"),
    announce: document.getElementById("dinner-announce"),
  };

  // Where to search: null until the user chooses, then either
  // { lat, lng } (rounded) or { text: "98102" }. Memory only, never saved.
  let searchArea = null;

  const die = createDie(el.tray);
  let places = [...SAMPLE_PLACES];
  let winner = null; // index into places, or null before the first roll
  let rolling = false;

  function renderPlaces() {
    die.setLabels(places.map((p) => p.name));

    el.list.replaceChildren();
    places.forEach((place, i) => {
      const item = document.createElement("li");
      item.textContent = `${place.name} · ${place.distance} mi`;
      if (i === winner && !rolling) item.classList.add("is-winner"); // not until it lands
      el.list.append(item);
    });

    const none = places.length === 0;
    el.empty.hidden = !none;
    el.tray.hidden = none;
    el.roll.hidden = none;
    el.roll.disabled = rolling;
    el.notThis.disabled = rolling;
  }

  function showResult() {
    const place = places[winner];
    el.resultName.textContent = place.name;
    el.resultDetail.textContent = `${place.distance} mi · ${place.type}`;
    if (place.mapsUrl) {
      el.directions.href = place.mapsUrl;
      el.directions.hidden = false;
    } else {
      el.directions.hidden = true; // sample places have no real location
    }
    el.result.hidden = false;
    el.roll.textContent = "Roll again";
    el.announce.textContent = `Tonight you're having ${place.name}.`;
  }

  function hideResult() {
    el.result.hidden = true;
    el.announce.textContent = "";
  }

  function roll() {
    if (rolling || places.length === 0) return;
    rolling = true;
    winner = randomIndex(places.length); // picked before the die moves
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
    winner = null;
    hideResult();
    el.roll.textContent = "Roll";
    renderPlaces();
    if (places.length > 0) roll();
  }

  function startOver() {
    places = [...SAMPLE_PLACES];
    winner = null;
    hideResult();
    el.roll.textContent = "Roll";
    renderPlaces();
    el.roll.focus();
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

  async function useMyLocation() {
    el.useLocation.disabled = true;
    el.useLocation.textContent = "Finding you…";
    el.locationError.hidden = true;
    try {
      searchArea = await getLocation();
      showStep();
      el.roll.focus();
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
    searchArea = { text };
    el.locationError.hidden = true;
    showStep();
    el.roll.focus();
  }

  function changeArea() {
    searchArea = null;
    el.areaInput.value = "";
    showStep();
    el.useLocation.focus();
  }

  el.useLocation.addEventListener("click", useMyLocation);
  el.areaForm.addEventListener("submit", useTypedArea);
  el.changeArea.addEventListener("click", changeArea);

  /* ---------- Step 2: the die ---------- */

  el.roll.addEventListener("click", roll);
  el.notThis.addEventListener("click", notThisOne);
  el.startOver.addEventListener("click", startOver);

  renderPlaces();
  showStep();
}
