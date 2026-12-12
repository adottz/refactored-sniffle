// Seeded randomness. Everything the companion generates is a pure function of the career
// state, so the same career always reads the same way and tests can pin output.

export function hashString(str) {
  // FNV-1a, 32 bit
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(typeof seed === 'number' ? seed >>> 0 : hashString(seed));
  const rng = {
    next,
    float(a = 0, b = 1) { return a + (b - a) * next(); },
    int(a, b) { return a + Math.floor(next() * (b - a + 1)); },
    chance(p) { return next() < p; },
    pick(arr) { return arr.length ? arr[Math.floor(next() * arr.length)] : undefined; },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    sample(arr, n) { return rng.shuffle(arr).slice(0, Math.max(0, n)); },
    weighted(items, weightOf) {
      const ws = items.map((x) => Math.max(0, weightOf(x)));
      const total = ws.reduce((s, w) => s + w, 0);
      if (!total) return undefined;
      let r = next() * total;
      for (let i = 0; i < items.length; i++) {
        r -= ws[i];
        if (r <= 0) return items[i];
      }
      return items[items.length - 1];
    },
    // Standard normal (Box-Muller)
    normal() {
      let u = 0;
      let v = 0;
      while (u === 0) u = next();
      while (v === 0) v = next();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    // Heavy-tailed multiplier with median 1: most draws are ordinary, a few are huge.
    lognormal(sigma = 1) { return Math.exp(sigma * rng.normal()); },
  };
  return rng;
}

export function rngFor(...parts) {
  return makeRng(hashString(parts.map((p) => String(p)).join('|')));
}
