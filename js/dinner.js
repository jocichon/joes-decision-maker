/*
 * The Dinner Dice screen (ADR 0005): six places on a die, a fair roll,
 * the result, Roll again and Not this one.
 *
 * For now the places are samples. A later PR replaces them with the
 * six closest open restaurants from Google Places.
 */

import { randomIndex } from "./random.js";
import { createDie } from "./dice.js";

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

  el.roll.addEventListener("click", roll);
  el.notThis.addEventListener("click", notThisOne);
  el.startOver.addEventListener("click", startOver);

  renderPlaces();
}
