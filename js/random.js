/*
 * The app's only source of randomness (ADR 0006).
 *
 * randomIndex(n) returns a whole number from 0 to n - 1, each with
 * exactly the same chance. The wheel and Dinner Dice use it to choose
 * the winner before any animation starts.
 */

const RANGE = 2 ** 32; // getRandomValues fills a Uint32Array: 0 to 2^32 - 1

// Fills an array with secure random numbers. Tests pass in their own.
function cryptoSource(array) {
  return crypto.getRandomValues(array);
}

export function randomIndex(n, fillRandom = cryptoSource) {
  if (!Number.isInteger(n) || n < 1 || n > RANGE) {
    throw new RangeError(`randomIndex needs a whole number from 1 to 2^32, got ${n}`);
  }

  // Taking a random number modulo n would slightly favour the lower
  // indexes whenever 2^32 isn't a multiple of n. To avoid that, only
  // accept numbers below the largest multiple of n, and draw again
  // otherwise (rejection sampling).
  const limit = Math.floor(RANGE / n) * n;
  const buffer = new Uint32Array(1);

  do {
    fillRandom(buffer);
  } while (buffer[0] >= limit);

  return buffer[0] % n;
}
