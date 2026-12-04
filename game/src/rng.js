// STARFALL CHARTER — rng.js
// Deterministic seeded RNG (mulberry32). Gameplay state never uses
// Math.random or Date.now, so a fixed seed replays the same sector.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RNG {
  constructor(seed) {
    this.next = mulberry32(seed);
  }
  // float in [0, 1)
  float() {
    return this.next();
  }
  // float in [min, max)
  range(min, max) {
    return min + this.next() * (max - min);
  }
  // integer in [0, n)
  int(n) {
    return Math.floor(this.next() * n);
  }
  // integer in [min, max]
  intRange(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  pick(arr) {
    return arr[this.int(arr.length)];
  }
  // Fisher-Yates shuffle, returns a new array
  shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
}
