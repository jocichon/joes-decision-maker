/*
 * The wheel screen: the options list, drawing the wheel, and spinning it.
 *
 * The winner is picked first with randomIndex (ADR 0006); the spin is
 * then animated to land on it. The pure functions at the top have no
 * DOM access, so they can be tested in Node.
 */

import { randomIndex } from "./random.js";
import { loadOptions, saveOptions, MAX_OPTIONS, MAX_OPTION_LENGTH } from "./storage.js";

const DEFAULT_OPTIONS = ["Thai", "Pizza", "Italian", "Tacos", "Burgers"];
const SPIN_MS = 4200;
const EXTRA_TURNS = 5;

// Slice colours. Each keeps at least 4.5:1 contrast with the dark
// label text (ADR 0010).
export const SLICE_COLORS = [
  "#ca8f5a", // cedar
  "#9fb29a", // sage
  "#e6c98f", // honey
  "#a9b1bb", // slate
  "#e3b98c", // light cedar
  "#c3cfbf", // pale sage
  "#d49a63", // amber
  "#cfd5dc", // mist
];

/* ---------- Pure functions (tested in tests/wheel.test.js) ---------- */

// Colour for slice i of n. Colours repeat every 8 slices; if that would
// put the same colour on the last slice and the first (they touch),
// the last slice gets a different one.
export function sliceColor(i, n) {
  const k = i % SLICE_COLORS.length;
  if (n > 1 && i === n - 1 && k === 0) return SLICE_COLORS[2];
  return SLICE_COLORS[k];
}

// The wheel's next rotation, in degrees, so that the winner's slice
// stops under the pointer at the top.
//   current: the wheel's rotation now
//   offset:  where in the slice to stop, from -0.35 to 0.35 of a slice
//            (0 = dead centre), so it doesn't always stop in the middle
export function targetRotation(current, winner, n, offset = 0) {
  const step = 360 / n;
  const sliceAngle = winner * step + step / 2 + offset * step;
  const target = (((360 - sliceAngle) % 360) + 360) % 360;
  const now = ((current % 360) + 360) % 360;
  const delta = (target - now + 360) % 360;
  return current + EXTRA_TURNS * 360 + delta;
}

// Which slice is under the pointer for a given rotation.
export function sliceAtPointer(rotation, n) {
  const step = 360 / n;
  const angle = (((-rotation) % 360) + 360) % 360;
  return Math.floor(angle / step) % n;
}

// True if a label at `middle` degrees on the wheel will sit on the left
// half of the screen once the wheel is at `rotation`. Those labels are
// turned 180° so they don't read upside down.
export function labelIsFlipped(middle, rotation) {
  const onScreen = (((middle + rotation) % 360) + 360) % 360;
  return onScreen > 180;
}

/* ---------- Drawing ---------- */

const SVG_NS = "http://www.w3.org/2000/svg";

// A point on a circle of radius r, with 0° at the top, clockwise.
function point(degrees, r) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [r * Math.cos(radians), r * Math.sin(radians)];
}

function shorten(text, max) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

// `rotation` is where the wheel will be when it stops. Labels that end
// up on the left half of the screen are turned the other way so they
// read upright there.
function drawWheel(group, options, rotation = 0) {
  group.replaceChildren();
  const n = options.length;

  if (n === 0) {
    const empty = document.createElementNS(SVG_NS, "circle");
    empty.setAttribute("r", "100");
    empty.setAttribute("class", "wheel-empty");
    group.append(empty);
    return;
  }

  const step = 360 / n;
  const maxChars = n <= 4 ? 14 : n <= 8 ? 11 : 8;

  options.forEach((label, i) => {
    let slice;
    if (n === 1) {
      slice = document.createElementNS(SVG_NS, "circle");
      slice.setAttribute("r", "100");
    } else {
      const [x1, y1] = point(i * step, 100);
      const [x2, y2] = point((i + 1) * step, 100);
      const largeArc = step > 180 ? 1 : 0;
      slice = document.createElementNS(SVG_NS, "path");
      slice.setAttribute("d", `M0 0 L${x1} ${y1} A100 100 0 ${largeArc} 1 ${x2} ${y2} Z`);
    }
    slice.setAttribute("fill", sliceColor(i, n));
    slice.setAttribute("class", "wheel-slice");
    group.append(slice);

    // The label sits along the middle of its slice, ending near the rim.
    const middle = i * step + step / 2;
    const upright = labelIsFlipped(middle, rotation);
    const text = document.createElementNS(SVG_NS, "text");
    text.textContent = shorten(label, maxChars);
    text.setAttribute("x", upright ? "-90" : "90");
    text.setAttribute("y", "0");
    text.setAttribute("text-anchor", upright ? "start" : "end");
    text.setAttribute("dominant-baseline", "middle");
    text.setAttribute("transform", `rotate(${upright ? middle + 90 : middle - 90})`);
    text.setAttribute("class", "wheel-label");
    group.append(text);
  });
}

/* ---------- The screen ---------- */

export function initWheel() {
  const el = {
    wheel: document.getElementById("wheel"),
    slices: document.getElementById("wheel-slices"),
    spin: document.getElementById("spin-btn"),
    result: document.getElementById("result"),
    form: document.getElementById("add-form"),
    input: document.getElementById("option-input"),
    list: document.getElementById("option-list"),
    count: document.getElementById("option-count"),
    clear: document.getElementById("clear-all"),
  };

  let options = loadOptions(DEFAULT_OPTIONS);
  let rotation = 0;
  let spinning = false;

  function setResult(winner) {
    el.result.replaceChildren();
    if (winner === null) return;
    const strong = document.createElement("strong");
    strong.textContent = winner;
    el.result.append("Go with ", strong, "!");
  }

  function renderList() {
    el.list.replaceChildren();
    options.forEach((label, i) => {
      const item = document.createElement("li");

      const swatch = document.createElement("span");
      swatch.className = "swatch";
      swatch.style.background = sliceColor(i, options.length);

      const text = document.createElement("span");
      text.className = "option-label";
      text.textContent = label;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-btn";
      remove.setAttribute("aria-label", `Remove ${label}`);
      remove.textContent = "×";
      remove.disabled = spinning;
      remove.addEventListener("click", () => removeOption(i));

      item.append(swatch, text, remove);
      el.list.append(item);
    });

    const n = options.length;
    const full = n >= MAX_OPTIONS;
    el.count.textContent = full ? `${n} options (the most)` : `${n} option${n === 1 ? "" : "s"}`;
    el.clear.hidden = n === 0;
    el.clear.disabled = spinning;
    el.spin.disabled = spinning || n < 2;
    el.input.disabled = full || spinning;
    el.input.placeholder = full ? "That's the most options" : "Add an option…";
  }

  function render() {
    drawWheel(el.slices, options, rotation);
    renderList();
  }

  function update(newOptions) {
    options = newOptions;
    saveOptions(options);
    setResult(null);
    render();
  }

  function addOption(raw) {
    const label = raw.trim().replace(/\s+/g, " ").slice(0, MAX_OPTION_LENGTH);
    if (!label || options.length >= MAX_OPTIONS) return;
    update([...options, label]);
  }

  function removeOption(i) {
    if (spinning) return;
    update(options.filter((_, j) => j !== i));
  }

  function finishSpin(winner) {
    spinning = false;
    setResult(options[winner]);
    if (navigator.vibrate) navigator.vibrate(40); // Android only
    renderList();
  }

  function spin() {
    const n = options.length;
    if (spinning || n < 2) return;

    const winner = randomIndex(n);
    const offset = (Math.random() - 0.5) * 0.7; // looks only; doesn't affect the winner
    rotation = targetRotation(rotation, winner, n, offset);

    spinning = true;
    setResult(null);
    drawWheel(el.slices, options, rotation); // labels set for where it lands
    renderList();

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.wheel.style.transitionDuration = reduceMotion ? "0ms" : `${SPIN_MS}ms`;
    el.wheel.style.transform = `rotate(${rotation}deg)`;

    if (reduceMotion) {
      finishSpin(winner);
    } else {
      setTimeout(() => finishSpin(winner), SPIN_MS);
    }
  }

  el.form.addEventListener("submit", (event) => {
    event.preventDefault();
    addOption(el.input.value);
    el.input.value = "";
    el.input.focus();
  });

  el.spin.addEventListener("click", spin);

  el.clear.addEventListener("click", () => {
    if (spinning) return;
    update([]);
    el.input.focus();
  });

  render();
}
