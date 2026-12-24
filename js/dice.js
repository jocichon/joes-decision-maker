/*
 * The wooden die (ADR 0007): six CSS 3D faces, tumbled to land on a
 * chosen face. The winner is picked before the roll (ADR 0006); this
 * file only animates to it.
 *
 * The pure functions at the top have no DOM access, so they can be
 * tested in Node.
 */

// The six faces, in the order places are assigned to them. Top and
// bottom show end grain, like a real cut block.
export const FACES = ["front", "right", "back", "left", "top", "bottom"];

// The cube rotation (degrees) that turns each face towards the viewer.
const FACE_ROTATION = {
  front: { x: 0, y: 0 },
  right: { x: 0, y: -90 },
  back: { x: 0, y: -180 },
  left: { x: 0, y: 90 },
  top: { x: -90, y: 0 },
  bottom: { x: 90, y: 0 },
};

/* ---------- Pure functions (tested in tests/dice.test.js) ---------- */

export function faceRotation(face) {
  const rotation = FACE_ROTATION[face];
  if (!rotation) throw new RangeError(`Unknown face: ${face}`);
  return { ...rotation };
}

// The next cube rotation: shows `face`, and turns forwards at least
// `turns` full turns on each axis from `current`, so every roll tumbles.
export function nextRotation(current, face, turns = 2) {
  const target = faceRotation(face);
  const ahead = (from, to) => {
    let value = to;
    while (value < from + turns * 360) value += 360;
    return value;
  };
  return { x: ahead(current.x, target.x), y: ahead(current.y, target.y) };
}

// Normalises an angle to 0–359.
function normal(angle) {
  return ((angle % 360) + 360) % 360;
}

// Which face a rotation shows, or null if it isn't a face-on rotation.
export function faceShown(rotation) {
  const x = normal(rotation.x);
  const y = normal(rotation.y);
  for (const [face, r] of Object.entries(FACE_ROTATION)) {
    if (normal(r.x) === x && normal(r.y) === y) return face;
  }
  return null;
}

/* ---------- The die on screen ---------- */

const ROLL_MS = 1600;

// Builds the die inside `container` and returns controls for it.
export function createDie(container) {
  const view = document.createElement("div");
  view.className = "die-view";

  const cube = document.createElement("div");
  cube.className = "die";

  // A slightly smaller dark core fills the gaps at the rounded corners.
  for (const face of ["front", "right", "back", "left", "top", "bottom"]) {
    const core = document.createElement("div");
    core.className = `die-core die-${face}`;
    cube.append(core);
  }

  const faceElements = {};
  for (const face of FACES) {
    const el = document.createElement("div");
    el.className = `die-face die-${face}`;
    if (face === "top" || face === "bottom") el.classList.add("end-grain");
    const label = document.createElement("span");
    label.className = "die-label";
    el.append(label);
    cube.append(el);
    faceElements[face] = label;
  }

  const shadow = document.createElement("div");
  shadow.className = "die-shadow";

  view.append(cube);
  container.append(shadow, view);

  let rotation = { x: 0, y: 0 };

  return {
    // Puts each name on a face. Faces without a name are left blank.
    setLabels(names) {
      FACES.forEach((face, i) => {
        faceElements[face].textContent = names[i] ?? "";
      });
    },

    // Tumbles the die to show face `index` (0–5). Calls `onLanded`
    // when it stops.
    roll(index, onLanded) {
      const face = FACES[index];
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      rotation = reduceMotion ? faceRotation(face) : nextRotation(rotation, face);

      cube.style.transitionDuration = reduceMotion ? "0ms" : `${ROLL_MS}ms`;
      cube.style.transform = `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`;

      if (reduceMotion) {
        onLanded();
        return;
      }

      // Restart the bounce and shadow animations for this roll.
      for (const el of [view, shadow]) {
        el.classList.remove("rolling");
        void el.offsetWidth;
        el.classList.add("rolling");
      }
      setTimeout(onLanded, ROLL_MS);
    },
  };
}
