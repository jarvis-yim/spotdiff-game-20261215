// Deterministic seeded randomness for Twinlight.
// Everything in a run derives from one seed string, so a shared
// "?seed=..." link always rebuilds the exact same pair of scenes.

export function hashSeed(text) {
  // FNV-1a over the seed text, finished with a small avalanche so
  // neighbouring seeds ("run-1", "run-2") land far apart.
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return h >>> 0;
}

export class Rng {
  constructor(seedText) {
    this.state = hashSeed(seedText) || 0x9e3779b9;
  }

  // mulberry32 step: fast, decent quality, fully deterministic.
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    // Inclusive on both ends.
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  chance(probability) {
    return this.next() < probability;
  }

  shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // A child stream labelled by purpose, so adding a decorative
  // element in one place never reshuffles the differences.
  fork(label) {
    return new Rng(hashSeed(this.state + ':' + label).toString(36));
  }
}

export function todaySeed(date) {
  const d = date || new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return 'daily-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function randomSeed(rng) {
  const words = ['amber', 'velvet', 'harbor', 'willow', 'cobalt', 'meadow',
    'lantern', 'quartz', 'saffron', 'tundra', 'marble', 'zephyr'];
  const r = rng || new Rng(String(Date.now()));
  return r.pick(words) + '-' + r.int(100, 999);
}
