# ADR 0007: A CSS 3D six-sided die

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

Dinner Dice needs an animated die. It always shows six restaurants (ADR 0005), so only a six-sided die is needed. The die has a wooden look: cedar, with burned lettering.

## Options

### Option A: A CSS 3D cube

Six `<div>` faces arranged with CSS 3D transforms, tumbled with CSS animation.

- **Pros:** no dependencies (ADR 0001); short code that's easy to review; runs smoothly on any phone; the wood grain is pure CSS gradients.
- **Cons:** only a cube; corners show small gaps unless an inner core is added; less realistic than real 3D lighting.

### Option B: three.js (WebGL), with a set of dice

Real 3D models (d4 to d20), lighting and textures, optionally with a physics engine.

- **Pros:** most realistic; supports any number of options.
- **Cons:** a few hundred KB of libraries; much more code to review; small dice faces are hard to read on a phone; WebGL isn't available on every device.

## Decision

Use **Option A, a CSS 3D cube**.

- Faces: cedar with long grain on four faces and end grain on two; names in Zilla Slab with a burned-text effect.
- An inner, slightly smaller cube fills the corner gaps during the tumble.
- The roll is a tumble, one bounce and a settle onto the winning face (picked first, ADR 0006), with a shadow that shrinks and grows as it bounces.
- With reduce-motion on, the die shows the winning face straight away (ADR 0010).

## When to revisit

If the wheel and Dinner Dice are ever merged into one die-based feature that needs more than six faces.
