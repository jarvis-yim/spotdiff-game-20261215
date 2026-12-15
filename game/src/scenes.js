// Procedural scene generation for Twinlight (DOM-free).
//
// A scene is a flat list of object descriptors in panel coordinates
// (760 x 560). The left panel draws them as-is; the right panel
// draws them through a set of mutations, and each mutation is one
// findable difference. Because both panels share the descriptor
// list, they can never drift apart anywhere except at a difference.

import { Rng } from './rng.js';
import { PANEL_W, PANEL_H } from './engine.js';

export const THEMES = [
  {
    id: 'harbor', name: 'Harbor at Dusk',
    sky: ['#2b3a67', '#7a5c8f', '#e88ca0'], ground: '#274b63', groundLine: '#3d7ea6',
    sun: '#ffd9a0', backdrop: 'hills',
    palette: ['#e4572e', '#f2a541', '#4ea5d9', '#f6f0e6', '#7fb069', '#d1495b'],
    skyTypes: ['cloud', 'bird', 'star', 'moon'],
    midTypes: ['boat', 'lighthouse', 'house', 'lamp'],
    groundTypes: ['wave', 'buoy', 'crate', 'seagull', 'shell'],
    extraTypes: ['boat', 'buoy', 'bird', 'star'],
  },
  {
    id: 'garden', name: 'The Walled Garden',
    sky: ['#8ecae6', '#cdeac0', '#fef9c3'], ground: '#5a9367', groundLine: '#3f7050',
    sun: '#fff3b0', backdrop: 'hills',
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b', '#9b5de5'],
    skyTypes: ['cloud', 'bird', 'sun', 'butterfly'],
    midTypes: ['tree', 'house', 'fence', 'lamp'],
    groundTypes: ['flower', 'mushroom', 'bush', 'cat', 'stone'],
    extraTypes: ['flower', 'butterfly', 'mushroom', 'bird'],
  },
  {
    id: 'market', name: 'Market Street',
    sky: ['#f7c59f', '#f2a65a', '#d1495b'], ground: '#8d6e63', groundLine: '#6d4c41',
    sun: '#ffe8c2', backdrop: 'skyline',
    palette: ['#c73e1d', '#f2a541', '#2a9d8f', '#e9c46a', '#7b5ea7', '#457b9d'],
    skyTypes: ['cloud', 'bird', 'lantern', 'sun'],
    midTypes: ['shop', 'house', 'lamp', 'tree'],
    groundTypes: ['crate', 'barrel', 'cat', 'plant', 'sign'],
    extraTypes: ['lantern', 'crate', 'cat', 'bird'],
  },
  {
    id: 'station', name: 'Orbital Station',
    sky: ['#0b1026', '#1b2a4a', '#2c4a7c'], ground: '#39415e', groundLine: '#5a6a94',
    sun: '#e8f1ff', backdrop: 'stars',
    palette: ['#e4572e', '#f2a541', '#4ea5d9', '#e8f1ff', '#7fb069', '#d1495b'],
    skyTypes: ['star', 'planet', 'satellite', 'comet'],
    midTypes: ['rocket', 'dome', 'tower', 'lamp'],
    groundTypes: ['crate', 'antenna', 'rover', 'flag', 'stone'],
    extraTypes: ['star', 'satellite', 'flag', 'comet'],
  },
  {
    id: 'snow', name: 'Snowy Village',
    sky: ['#35507a', '#7ea8c9', '#dbeafe'], ground: '#eef4fb', groundLine: '#b9d2e8',
    sun: '#f8fafc', backdrop: 'mountains',
    palette: ['#c0392b', '#e67e22', '#2471a3', '#f5f5f5', '#1e8449', '#7d3c98'],
    skyTypes: ['cloud', 'star', 'moon', 'bird'],
    midTypes: ['house', 'pine', 'lamp', 'church'],
    groundTypes: ['snowman', 'pine', 'fence', 'cat', 'stone'],
    extraTypes: ['star', 'snowman', 'bird', 'pine'],
  },
  {
    id: 'aquarium', name: 'The Deep Aquarium',
    sky: ['#062a4a', '#0b4f6c', '#128091'], ground: '#0a3d5c', groundLine: '#1b7f8e',
    sun: '#bfefff', backdrop: 'kelp',
    palette: ['#ff8fa3', '#ffb703', '#2ec4b6', '#e0fbfc', '#ff6b35', '#9b5de5'],
    skyTypes: ['fish', 'bubble', 'jellyfish', 'turtle'],
    midTypes: ['coral', 'castle', 'kelp', 'rock'],
    groundTypes: ['shell', 'starfish', 'crab', 'plant', 'stone'],
    extraTypes: ['fish', 'bubble', 'starfish', 'jellyfish'],
  },
  {
    id: 'oasis', name: 'Desert Oasis',
    sky: ['#f4a261', '#e9c46a', '#fef3c7'], ground: '#e3b778', groundLine: '#c99a52',
    sun: '#fff7d6', backdrop: 'dunes',
    palette: ['#c73e1d', '#2a9d8f', '#e9c46a', '#457b9d', '#7fb069', '#d1495b'],
    skyTypes: ['cloud', 'bird', 'sun', 'balloon'],
    midTypes: ['palm', 'tent', 'cactus', 'house'],
    groundTypes: ['cactus', 'stone', 'plant', 'cat', 'crate'],
    extraTypes: ['bird', 'cactus', 'balloon', 'stone'],
  },
  {
    id: 'kitchen', name: 'Grandma\u2019s Kitchen',
    sky: ['#f6e3c5', '#f2d5a7', '#eac08a'], ground: '#a9714b', groundLine: '#7d4f30',
    sun: '#fff8e7', backdrop: 'shelves',
    palette: ['#c73e1d', '#f2a541', '#2a9d8f', '#e9c46a', '#7b5ea7', '#457b9d'],
    skyTypes: ['window', 'clock', 'lamp', 'plant'],
    midTypes: ['shelf', 'stove', 'fridge', 'table'],
    groundTypes: ['cat', 'crate', 'plant', 'stool', 'rug'],
    extraTypes: ['plant', 'cat', 'clock', 'crate'],
  },
];

// Object footprint half-extents at scale 1, used for spacing,
// mutation visibility and the click radius.
export const SIZES = {
  cloud: [52, 20], bird: [22, 12], star: [13, 13], moon: [24, 24],
  sun: [30, 30], butterfly: [16, 14], lantern: [15, 22], planet: [30, 30],
  satellite: [30, 16], comet: [30, 12], fish: [26, 14], bubble: [12, 12],
  jellyfish: [22, 30], turtle: [30, 18], balloon: [26, 36], window: [44, 52],
  clock: [26, 26], boat: [52, 34], lighthouse: [26, 78], house: [52, 48],
  lamp: [14, 52], tree: [38, 62], fence: [52, 22], shop: [58, 58],
  rocket: [30, 72], dome: [54, 40], tower: [24, 70], pine: [32, 66],
  church: [44, 74], coral: [34, 44], castle: [48, 52], kelp: [18, 64],
  rock: [36, 24], palm: [44, 70], tent: [54, 40], cactus: [20, 48],
  shelf: [58, 40], stove: [42, 44], fridge: [36, 66], table: [56, 30],
  wave: [34, 12], buoy: [16, 26], crate: [24, 24], seagull: [20, 14],
  shell: [18, 14], flower: [15, 26], mushroom: [20, 24], bush: [32, 22],
  cat: [26, 22], stone: [22, 14], barrel: [20, 30], plant: [20, 30],
  sign: [18, 34], antenna: [16, 44], rover: [36, 24], flag: [20, 40],
  snowman: [26, 44], starfish: [18, 18], crab: [24, 16], stool: [22, 26],
  rug: [52, 14],
};

// Types whose silhouette is asymmetric enough that mirroring them
// reads clearly as a difference.
const FLIPPABLE = new Set(['boat', 'cat', 'bird', 'seagull', 'fish', 'turtle',
  'crab', 'house', 'shop', 'tent', 'flag', 'comet', 'satellite', 'rover']);

// Types with a visible pattern variant (stripes / dots / windows).
const PATTERNED = new Set(['house', 'shop', 'tent', 'boat', 'balloon', 'rug',
  'mushroom', 'fish', 'church', 'dome', 'fridge', 'shelf']);

let nextId = 1;

function makeObject(rng, theme, type, x, y, scale) {
  return {
    id: nextId++,
    type,
    x: Math.round(x),
    y: Math.round(y),
    s: scale,
    color: rng.pick(theme.palette),
    alt: null,
    flip: rng.chance(0.5),
    variant: rng.int(0, 2),
    seed: rng.int(1, 99999),
  };
}

// Place `count` objects of the given types inside a horizontal band,
// keeping a minimum gap so scenes stay readable and differences
// never hide underneath a neighbour.
function fillBand(rng, theme, types, count, yMin, yMax, scaleMin, scaleMax, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 60) {
    guard++;
    const type = rng.pick(types);
    const [hw, hh] = SIZES[type] || [24, 24];
    const s = rng.range(scaleMin, scaleMax);
    const x = rng.range(hw * s + 14, PANEL_W - hw * s - 14);
    const y = rng.range(yMin + hh * s * 0.4, yMax - hh * s * 0.25);
    const clash = placed.some((o) => {
      const [ow, oh] = SIZES[o.type] || [24, 24];
      const dx = Math.abs(o.x - x);
      const dy = Math.abs(o.y - y);
      return dx < (hw * s + ow * o.s) * 0.72 && dy < (hh * s + oh * o.s) * 0.72;
    });
    if (clash) continue;
    const obj = makeObject(rng, theme, type, x, y, s);
    out.push(obj);
    placed.push(obj);
  }
  return out;
}

export function themeForLevel(seedText, levelIndex) {
  const rng = new Rng(seedText + ':themes');
  const order = rng.shuffle(THEMES.map((t) => t.id));
  const id = order[levelIndex % order.length];
  return THEMES.find((t) => t.id === id);
}

// Build one scene: base objects plus `diffCount` mutations.
// Returns { theme, objects, differences } where each difference is
// { id, objectId, kind, x, y, r, label, mutation } and `mutation`
// describes how the right panel deviates for that object.
export function generateScene(seedText, levelIndex, diffCount) {
  const theme = themeForLevel(seedText, levelIndex);
  const rng = new Rng(seedText + ':scene:' + levelIndex + ':' + theme.id);
  nextId = 1;

  const placed = [];
  const sky = fillBand(rng, theme, theme.skyTypes, 7, 26, 205, 0.8, 1.25, placed);
  const mid = fillBand(rng, theme, theme.midTypes, 6, 215, 400, 0.85, 1.2, placed);
  const ground = fillBand(rng, theme, theme.groundTypes, 10, 405, PANEL_H - 18, 0.8, 1.3, placed);
  const objects = [...sky, ...mid, ...ground];
  // Painter's order: far things first, near things last.
  objects.sort((a, b) => a.y - b.y);

  const differences = chooseDifferences(rng, theme, objects, diffCount);
  return { theme, objects, differences };
}

const KIND_LABELS = {
  color: 'changed colour',
  missing: 'vanished',
  extra: 'appeared from nowhere',
  size: 'changed size',
  flip: 'turned around',
  move: 'moved',
  pattern: 'changed pattern',
};

function kindsFor(obj) {
  const kinds = ['color', 'missing', 'size', 'move'];
  if (FLIPPABLE.has(obj.type)) kinds.push('flip');
  if (PATTERNED.has(obj.type)) kinds.push('pattern');
  return kinds;
}

function chooseDifferences(rng, theme, objects, diffCount) {
  // Candidates spread across the panel: shuffle, then greedily keep
  // ones far enough from already-chosen differences so two rings
  // never overlap and a click is never ambiguous.
  const candidates = rng.shuffle(objects.slice());
  const chosen = [];
  const farEnough = (x, y) =>
    chosen.every((c) => Math.hypot(c.x - x, c.y - y) > 118);

  // Reserve room for one "extra object" difference when possible:
  // it is the most delightful kind, so guarantee it shows up.
  let extraSpot = null;
  for (let tries = 0; tries < 80 && !extraSpot; tries++) {
    const x = rng.range(70, PANEL_W - 70);
    const y = rng.range(70, PANEL_H - 70);
    const clear = objects.every((o) => Math.hypot(o.x - x, o.y - y) > 92);
    if (clear) extraSpot = { x: Math.round(x), y: Math.round(y) };
  }

  const wantExtra = extraSpot !== null && diffCount >= 3;
  const wantMutations = diffCount - (wantExtra ? 1 : 0);

  for (const obj of candidates) {
    if (chosen.length >= wantMutations) break;
    if (!farEnough(obj.x, obj.y)) continue;
    if (wantExtra && Math.hypot(extraSpot.x - obj.x, extraSpot.y - obj.y) <= 118) continue;
    const kind = rng.pick(kindsFor(obj));
    chosen.push(buildMutation(rng, theme, obj, kind));
  }

  // Relaxed second pass if the spacing rule starved us.
  if (chosen.length < wantMutations) {
    for (const obj of candidates) {
      if (chosen.length >= wantMutations) break;
      if (chosen.some((c) => c.objectId === obj.id)) continue;
      const kind = rng.pick(kindsFor(obj));
      chosen.push(buildMutation(rng, theme, obj, kind));
    }
  }

  if (wantExtra) {
    const type = rng.pick(theme.extraTypes);
    const extra = makeObject(rng, theme, type, extraSpot.x, extraSpot.y, rng.range(0.9, 1.2));
    extra.extraOnly = true;
    objects.push(extra);
    objects.sort((a, b) => a.y - b.y);
    const [hw, hh] = SIZES[type] || [24, 24];
    chosen.push({
      id: 'd' + extra.id,
      objectId: extra.id,
      kind: 'extra',
      x: extra.x, y: extra.y,
      r: Math.max(40, Math.max(hw, hh) * extra.s + 16),
      label: 'A ' + type + ' ' + KIND_LABELS.extra,
      mutation: { kind: 'extra' },
    });
  }

  return chosen;
}

function buildMutation(rng, theme, obj, kind) {
  const [hw, hh] = SIZES[obj.type] || [24, 24];
  const mutation = { kind };
  let cx = obj.x;
  let cy = obj.y;
  if (kind === 'color') {
    const others = theme.palette.filter((c) => c !== obj.color);
    mutation.color = rng.pick(others);
  } else if (kind === 'size') {
    mutation.scale = obj.s * (rng.chance(0.5) ? 1.55 : 0.55);
  } else if (kind === 'move') {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(52, 78);
    mutation.dx = Math.round(Math.cos(angle) * dist);
    mutation.dy = Math.round(Math.sin(angle) * dist * 0.6);
    // Keep the moved copy inside the panel.
    mutation.dx = clamp(mutation.dx, 40 - obj.x, PANEL_W - 40 - obj.x);
    mutation.dy = clamp(mutation.dy, 40 - obj.y, PANEL_H - 40 - obj.y);
    cx = obj.x + mutation.dx / 2;
    cy = obj.y + mutation.dy / 2;
  } else if (kind === 'pattern') {
    mutation.variant = (obj.variant + rng.int(1, 2)) % 3;
  }
  return {
    id: 'd' + obj.id,
    objectId: obj.id,
    kind,
    x: Math.round(cx),
    y: Math.round(cy),
    r: Math.max(42, Math.max(hw, hh) * obj.s + 18),
    label: 'The ' + obj.type + ' ' + KIND_LABELS[kind],
    mutation,
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Resolve how one object should be drawn on the right ("twin")
// panel. Returns null when the object is absent there.
export function twinView(obj, diffByObjectId) {
  const diff = diffByObjectId.get(obj.id);
  if (obj.extraOnly) {
    return diff ? { ...obj } : null;
  }
  if (!diff) return { ...obj };
  const m = diff.mutation;
  if (m.kind === 'missing') return null;
  const view = { ...obj };
  if (m.kind === 'color') view.color = m.color;
  if (m.kind === 'size') view.s = m.scale;
  if (m.kind === 'flip') view.flip = !obj.flip;
  if (m.kind === 'move') { view.x += m.dx; view.y += m.dy; }
  if (m.kind === 'pattern') view.variant = m.variant;
  return view;
}
