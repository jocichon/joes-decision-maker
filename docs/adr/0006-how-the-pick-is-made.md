# ADR 0006: How the pick is made

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

Both the wheel and Dinner Dice must pick fairly: every option has the same chance. The animation should look natural, but it must not decide the result.

## Options

### Option A: Pick first, then animate to the result

Choose the winner with a random number, then turn the wheel or tumble the die so it lands on that winner.

- **Pros:** provably fair; the result is known before the animation, so it can be tested and announced to screen readers; it works the same with reduce-motion on.
- **Cons:** the animation is staged. It looks random, but it isn't what decides the result.

### Option B: Animate with physics, then read the result

Spin or roll with simulated physics, and see where it stops.

- **Pros:** the motion really decides the result.
- **Cons:** fairness depends on the physics code; it's hard to test; edge cases (stopping on a line between slices) need handling.

## Decision

Use **Option A**.

1. Pick a winner index with `crypto.getRandomValues`, using **rejection sampling** so every option is exactly equally likely.
2. Animate to the winner. For the wheel, add a small random offset inside the winning slice so it doesn't always stop dead centre.

### Why rejection sampling

`crypto.getRandomValues` gives a random 32-bit number. Taking it modulo `n` slightly favours the lower options whenever 2³² isn't a multiple of `n`. Rejection sampling discards the few values at the top of the range that cause that bias and draws again. The bias is tiny, but avoiding it costs one line of code.

```js
function randomIndex(n) {
  const limit = Math.floor(2 ** 32 / n) * n;
  const buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % n;
}
```

## Consequences

- `randomIndex` is the only place randomness comes from, so it can be tested on its own, for example by calling it many times and checking the counts.
- The visual offset inside a slice uses `Math.random()`. That's fine because it doesn't affect the result.
