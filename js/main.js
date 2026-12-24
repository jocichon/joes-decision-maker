/*
 * Entry point. Starts both tools and switches between the screens.
 *
 * The screen is chosen by the end of the address:
 *   #dinner   Dinner Dice
 *   #spin     Spin Decision (the wheel)
 *   anything else: the home screen, where the user picks a tool
 *
 * Using the address means the browser's back button and bookmarks
 * work without extra code.
 */

import { initWheel } from "./wheel.js";
import { initDinner } from "./dinner.js";

const screens = {
  home: document.getElementById("screen-home"),
  spin: document.getElementById("screen-spin"),
  dinner: document.getElementById("screen-dinner"),
};

const ROUTES = { "#spin": "spin", "#dinner": "dinner" };

function screenForHash(hash) {
  return ROUTES[hash] ?? "home";
}

// Shows one screen and hides the others. After a switch (not on first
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
initDinner();
showScreen(screenForHash(location.hash), { moveFocus: false });

window.addEventListener("hashchange", () => {
  showScreen(screenForHash(location.hash), { moveFocus: true });
});
