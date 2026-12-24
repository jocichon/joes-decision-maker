/*
 * Entry point. Starts the wheel and switches between the two screens.
 *
 * The screen is chosen by the end of the address: "#dinner" shows
 * Dinner Dice, anything else shows the wheel. Using the address means
 * the browser's back button and bookmarks work without extra code.
 */

import { initWheel } from "./wheel.js";

const screens = {
  wheel: document.getElementById("screen-wheel"),
  dinner: document.getElementById("screen-dinner"),
};

function screenForHash(hash) {
  return hash === "#dinner" ? "dinner" : "wheel";
}

// Shows one screen and hides the other. After a switch (not on first
// load), focus moves to the new screen's heading so screen readers
// announce where the user is.
function showScreen(name, { moveFocus }) {
  for (const [key, screen] of Object.entries(screens)) {
    screen.hidden = key !== name;
  }
  const current = screens[name];
  document.title = current.dataset.title;
  window.scrollTo(0, 0);
  if (moveFocus) current.querySelector("h1").focus();
}

initWheel();
showScreen(screenForHash(location.hash), { moveFocus: false });

window.addEventListener("hashchange", () => {
  showScreen(screenForHash(location.hash), { moveFocus: true });
});
