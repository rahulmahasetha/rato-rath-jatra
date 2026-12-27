// The streets beyond Pulchowk: a bazaar, the old water-spout quarter, and the wide road to Jawalakhel.
// All stand on y = 0, and all use the same floor height, so people fit every window.
import { circle, createRandom, each, ellipse, group, line, path, rect, round, times } from './svg.mjs';
import { BRASS, DARK_BRASS, GOLD, INK, LEAVES, PALE_GOLD, VERMILION, WHITE, WOOD } from './palette.mjs';
import { countBays, FLOOR } from './town.mjs';

const DARK = '#33182A';
const LIT = '#F0B95A';
const CARVED = '#4A241F';
const STONE = '#A79C92';
const STONE_DARK = '#867B74';
const CLAY = '#B9623C';

/** Gabahal to Sundhara: narrow, tall houses with open shops. */
export const SHOPS = [
  { width: 118, floors: 4, wall: '#B8603F', roof: '#7E3A2E', awning: ['#2F7D6B', '#F4EFE4'], goods: 'brass', seed: 4 },
  { width: 132, floors: 3, wall: '#D19A52', roof: '#6B3036', awning: ['#B63A3A', '#F4EFE4'], goods: 'cloth', seed: 9 },
  { width: 104, floors: 4, wall: '#A5483A', roof: '#8C4632', awning: ['#E0A32C', '#8E2436'], goods: 'spice', seed: 14 },
  { width: 126, floors: 3, wall: '#C27C5A', roof: '#5E2C34', awning: ['#2C5F8A', '#F4EFE4'], goods: 'masks', seed: 22 },
  { width: 112, floors: 4, wall: '#E0C08A', roof: '#7E3A2E', awning: ['#7B3F73', '#FFD873'], goods: 'garland', seed: 31 },
];

/** Sundhara to Lagankhel: old houses with pillars below and carved lattice windows above. */
export const OLD_HOUSES = [
  { width: 168, floors: 3, wall: '#8E4436', seed: 6 },
  { width: 138, floors: 3, wall: '#7F3C33', seed: 12 },
  { width: 192, floors: 3, wall: '#9A5040', seed: 27 },
  { width: 120, floors: 2, wall: '#874038', seed: 33 },
];

/** Lagankhel to Jawalakhel: plastered houses with balconies and flat roofs. */
export const MODERN_HOUSES = [
  { width: 134, floors: 4, wall: '#D8C6A2', trim: '#A9805A', shutter: '#4F7F9A', seed: 5 },
  { width: 116, floors: 3, wall: '#9DBDB4', trim: '#F1ECE2', shutter: '#8A4A3C', seed: 11 },
  { width: 156, floors: 3, wall: '#DDA48C', trim: '#F1ECE2', shutter: '#4B7A5E', seed: 19 },
  { width: 126, floors: 4, wall: '#B9C3CF', trim: '#5C6B7C', shutter: '#B08434', seed: 26 },
];

const pot = (x, y, r, color, rim) =>
  ellipse(x, y - r * 0.8, r, r * 0.85, color) + rect(x - r * 0.45, y - r * 2, r * 0.9, r * 0.6, color) + rect(x - r * 0.7, y - r * 2.15, r * 1.4, r * 0.32, rim) + ellipse(x - r * 0.35, y - r, r * 0.22, r * 0.4, '#FFFFFF', { opacity: '.35' });

const marigolds = (from, to, y, sag, count = 14) =>
  times(count, (i) => {
    const t = i / (count - 1);
    return circle(from + (to - from) * t, y + 4 * sag * t * (1 - t), 3, i % 3 === 1 ? '#E2701A' : GOLD);
  });

/** What each shop sets out, between x = 0 and `w`, with the counter top at y = -16. */
const GOODS = {
  brass: (w) =>
    each([0.16, 0.38, 0.62, 0.84], (t) => pot(w * t, -17, 7.5, BRASS, PALE_GOLD)) +
    each([0.28, 0.5, 0.73], (t) => line([[w * t, -44], [w * t, -38]], DARK_BRASS, 1) + ellipse(w * t, -35, 5, 5, '#E9B245') + circle(w * t, -35, 2.4, DARK_BRASS)),
  cloth: (w) =>
    each(['#2C5F8A', '#D9822B', '#7B3F73', '#2F7D6B', '#CF2E2E', '#FFD873'], (color, i) => rect(w * 0.08 + (i * w * 0.84) / 6, -44, w * 0.11, 26 - (i % 3) * 4, color)) +
    each([0.2, 0.5, 0.8], (t, i) => rect(w * t - 12, -21, 24, 4, ['#CF2E2E', '#2F7D6B', '#D9822B'][i]) + rect(w * t - 11, -25, 22, 4, ['#FFD873', '#7B3F73', '#2C5F8A'][i])),
  spice: (w) =>
    each(['#CF2E2E', '#F2A51E', '#8A5A2B', '#5C9E4E', '#E2701A'], (color, i) => {
      const x = w * (0.13 + i * 0.185);
      return path(`M${round(x - 8)} -20L${round(x)} -31L${round(x + 8)} -20Z`, color) + rect(x - 9, -21, 18, 6, '#C9A05A');
    }),
  masks: (w) =>
    each([0.2, 0.5, 0.8], (t, i) => {
      const x = w * t;
      return ellipse(x, -30, 9, 11, ['#CF2E2E', '#2C5F8A', '#E9B245'][i]) + path(`M${round(x - 9)} -37L${round(x)} -46L${round(x + 9)} -37Z`, GOLD) + circle(x - 3.4, -31, 1.8, WHITE) + circle(x + 3.4, -31, 1.8, WHITE) + path(`M${round(x - 4)} -25h8`, 'none', { stroke: INK, 'stroke-width': 1.6 });
    }),
  garland: (w) => times(5, (i) => times(6, (j) => circle(w * (0.14 + i * 0.18), -45 + j * 4.6, 2.8, (i + j) % 3 ? GOLD : '#E2701A'))) + each([0.3, 0.7], (t) => ellipse(w * t, -18, 11, 4, '#E2701A')),
};

function brickwork(width, height) {
  let courses = '';
  for (let y = 9; y < height; y += 9) courses += `M0 ${-y}h${width}`;
  return path(courses, 'none', { stroke: '#000000', 'stroke-opacity': '.07', 'stroke-width': 1.5 });
}

export function shop({ width, floors, wall, roof, awning, goods, seed }) {
  const random = createRandom(seed);
  const height = floors * FLOOR;
  const bays = countBays(width);
  let art = rect(0, -height, width, height, wall) + brickwork(width, height);

  // The open shop, its goods, and the awning over them.
  art += rect(5, -48, width - 10, 48, '#2A1622') + rect(5, -48, width - 10, 48, LIT, { opacity: '.2' }) + group(GOODS[goods](width - 14), { x: 7 }) + rect(3, -17, width - 6, 17, WOOD) + rect(3, -17, width - 6, 3.5, '#8A4A3C');
  const stripes = Math.round(width / 13);
  const stripe = (width + 16) / stripes;
  art += times(stripes, (i) => {
    const [top, low] = [4 + (i * (width - 8)) / stripes, -8 + i * stripe];
    return path(`M${round(top)} -62H${round(top + (width - 8) / stripes)}L${round(low + stripe)} -47v3q${round(-stripe / 2)} 6 ${round(-stripe)} 0v-3Z`, awning[i % 2]);
  });

  for (let floor = 1; floor < floors; floor++) {
    const y = -floor * FLOOR;
    if (floor > 1) art += rect(-3, y - 3, width + 6, 5, WOOD);
    for (let bay = 0; bay < bays; bay++) {
      const x = (width / bays) * (bay + 0.5);
      const isLit = random() < 0.6;
      // Arched windows with painted shutters folded back.
      art +=
        path(`M${round(x - 13)} ${y - 11}V${y - 34}Q${round(x)} ${y - 48} ${round(x + 13)} ${y - 34}V${y - 11}Z`, WOOD) +
        path(`M${round(x - 9)} ${y - 13}V${y - 33}Q${round(x)} ${y - 43} ${round(x + 9)} ${y - 33}V${y - 13}Z`, isLit ? LIT : DARK) +
        each([-1, 1], (side) => rect(x + side * 17 - 3.5, y - 35, 7, 23, awning[0]) + rect(x + side * 17 - 2, y - 32, 4, 7, '#000000', { opacity: '.18' })) +
        rect(x - 21, y - 12, 42, 4, WOOD);
    }
  }
  const top = -height;
  // A steep tiled roof with a small attic window.
  art +=
    path(`M-12 ${top + 6}L8 ${top - 32}H${width - 8}L${width + 12} ${top + 6}Z`, roof) +
    times(Math.floor((width - 26) / 12) + 1, (i) => line([[13 + i * 12, top - 30], [3 + i * (12 + 20 / Math.floor((width - 26) / 12)), top + 3]], '#000000', 1.1, { 'stroke-opacity': '.16' })) +
    path(`M-12 ${top + 6}H${width + 12}v4H-12Z`, '#43202B') +
    path(`M${width / 2 - 17} ${top - 4}L${width / 2} ${top - 28}L${width / 2 + 17} ${top - 4}Z`, '#43202B') +
    rect(width / 2 - 6, top - 14, 12, 10, LIT);
  return art + marigolds(6, width - 6, -66, 3, Math.round(width / 8));
}

/** A hatched wooden screen. */
const lattice = (x, y, width, height, back) => {
  let bars = '';
  for (let i = -height; i < width; i += 5) {
    const [from, to] = [Math.max(0, i), Math.min(width, i + height)];
    bars += `M${round(x + from)} ${round(y + from - i)}L${round(x + to)} ${round(y + to - i)}M${round(x + width - from)} ${round(y + from - i)}L${round(x + width - to)} ${round(y + to - i)}`;
  }
  return rect(x, y, width, height, back) + path(bars, 'none', { stroke: '#7A4632', 'stroke-width': 1.3 });
};

export function oldHouse({ width, floors, wall, seed }) {
  const random = createRandom(seed);
  const height = floors * FLOOR;
  const bays = countBays(width);
  let art = rect(0, -height, width, height, wall) + brickwork(width, height);
  // The top floor is washed with white clay.
  if (floors > 2) art += rect(0, -height, width, FLOOR, '#E3D5BE') + path(`M0 ${FLOOR - height}q${width / 4} -5 ${width / 2} 0t${width / 2} 0v3H0Z`, '#CDBB9F');

  // A pillared porch along the street, where neighbours sit.
  const posts = Math.max(3, Math.round(width / 42));
  art += rect(4, -45, width - 8, 45, '#2A1622') + rect(4, -10, width - 8, 10, STONE) + rect(4, -10, width - 8, 3, '#C9BFB4');
  art += times(posts + 1, (i) => {
    const x = 7 + (i * (width - 14)) / posts;
    return rect(x - 3, -40, 6, 31, '#7A4632') + path(`M${round(x - 12)} -46H${round(x + 12)}L${round(x + 4)} -35H${round(x - 4)}Z`, '#7A4632') + rect(x - 4.5, -24, 9, 3, '#9C6244');
  });
  art += rect(-3, -50, width + 6, 6, CARVED);

  for (let floor = 1; floor < floors; floor++) {
    const y = -floor * FLOOR;
    if (floor > 1) art += rect(-4, y - 4, width + 8, 4, CARVED) + times(Math.floor(width / 9), (i) => rect(3 + i * 9, y, 4, 4, CARVED));
    for (let bay = 0; bay < bays; bay++) {
      const x = (width / bays) * (bay + 0.5);
      const half = bays % 2 && bay === (bays - 1) / 2 ? 19 : 14;
      // Wide carved frames with long lintels and wings.
      art +=
        path(`M${round(x - half - 9)} ${y - 46}H${round(x + half + 9)}L${round(x + half + 2)} ${y - 38}V${y - 12}H${round(x - half - 2)}V${y - 38}Z`, CARVED) +
        lattice(x - half + 2, y - 37, 2 * half - 4, 24, random() < 0.5 ? '#E3A447' : DARK) +
        rect(x - half - 8, y - 13, 2 * half + 16, 5, CARVED) +
        rect(x - half - 5, y - 46, 2 * half + 10, 2, '#8A5A3C') +
        path(`M${round(x - half + 1)} ${y - 8}h${2 * half - 2}l-5 5h${-2 * half + 12}Z`, '#7A4632');
    }
  }
  // A low, wide roof on carved struts, with grass growing between the tiles.
  const top = -height;
  art +=
    line([[2, top + 26], [-14, top + 10]], '#7A4632', 3.4) +
    line([[width - 2, top + 26], [width + 14, top + 10]], '#7A4632', 3.4) +
    path(`M-24 ${top + 8}L14 ${top - 25}H${width - 14}L${width + 24} ${top + 8}Z`, '#80503F') +
    times(3, (i) => path(`M${round(-14 + i * 10)} ${round(top - 1 - i * 8)}H${round(width + 14 - i * 10)}`, 'none', { stroke: '#623A30', 'stroke-width': 1.6, 'stroke-dasharray': '7 3' })) +
    path(`M-24 ${top + 8}H${width + 24}v5H-24Z`, CARVED) +
    times(7, (i) => {
      const x = random.between(6, width - 6);
      return path(`M${round(x)} ${round(top - 6 - (i % 3) * 6)}l-3 -8M${round(x)} ${round(top - 6 - (i % 3) * 6)}l0 -10M${round(x)} ${round(top - 6 - (i % 3) * 6)}l4 -7`, 'none', { stroke: '#6E8A4A', 'stroke-width': 1.6 });
    });
  return art;
}

export function modernHouse({ width, floors, wall, trim, shutter, seed }) {
  const random = createRandom(seed);
  const height = floors * FLOOR;
  const bays = countBays(width);
  let art = rect(0, -height, width, height, wall) + rect(0, -height, 9, height, '#000000', { opacity: '.08' });
  // Rolled steel shutters, one of them half open.
  const doors = Math.max(2, Math.round(width / 58));
  art += times(doors, (i) => {
    const w = (width - 10) / doors - 8;
    const x = 9 + (i * (width - 10)) / doors;
    const open = i === 1 ? 24 : 0;
    let ribs = '';
    for (let y = -40; y < -2 - open; y += 4) ribs += `M${round(x)} ${y}h${round(w)}`;
    return rect(x, -44, w, 44, DARK) + (open ? rect(x, -24, w, 24, LIT, { opacity: '.55' }) + rect(x + 3, -9, w - 6, 9, '#6B4A2B') : '') + rect(x, -44, w, 44 - open, shutter) + path(ribs, 'none', { stroke: '#000000', 'stroke-opacity': '.2', 'stroke-width': 1.3 }) + rect(x - 2, -47, w + 4, 4, trim);
  });

  for (let floor = 1; floor < floors; floor++) {
    const y = -floor * FLOOR;
    art += rect(-2, y - 3, width + 4, 5, trim);
    for (let bay = 0; bay < bays; bay++) {
      const x = (width / bays) * (bay + 0.5);
      const isLit = random() < 0.45;
      art += rect(x - 15, y - 42, 30, 31, '#F4EFE4') + rect(x - 12, y - 39, 24, 26, isLit ? '#F6CE7C' : '#50697C') + rect(x - 1, y - 39, 2, 26, '#F4EFE4') + (isLit ? '' : path(`M${round(x - 10)} ${y - 20}l8 -16h5l-9 18Z`, WHITE, { opacity: '.2' })) + rect(x - 18, y - 12, 36, 4, trim);
    }
    // Every other floor has a balcony with an iron railing, and washing taken in from the rain.
    if (floor % 2 === 0) art += rect(-7, y - 1, width + 14, 5, trim) + path(times(Math.floor((width + 10) / 7), (i) => `M${-4 + i * 7} ${y - 1}v-11`), 'none', { stroke: '#3A4552', 'stroke-width': 1.3 }) + rect(-6, y - 13, width + 12, 2, '#3A4552');
  }
  const top = -height;
  const tank = width * 0.72;
  return (
    art +
    rect(-5, top - 12, width + 10, 14, trim) +
    path(times(Math.floor(width / 9), (i) => `M${4 + i * 9} ${top - 9}v8`), 'none', { stroke: '#000000', 'stroke-opacity': '.14', 'stroke-width': 3 }) +
    rect(tank - 14, top - 18, 3, 8, '#3A4552') + rect(tank + 11, top - 18, 3, 8, '#3A4552') +
    path(`M${tank - 15} ${top - 18}v-20q15 -9 30 0v20Z`, '#2B3340') +
    path(`M${tank - 15} ${top - 25}h30M${tank - 15} ${top - 31}h30`, 'none', { stroke: '#46505F', 'stroke-width': 1.6 }) +
    path(`M${width * 0.24} ${top - 12}v-24M${width * 0.24 - 9} ${top - 32}h18M${width * 0.24 - 6} ${top - 26}h12`, 'none', { stroke: '#3A4552', 'stroke-width': 1.8 })
  );
}

/** The gate of a monastery courtyard, with a gilded arch and two stone lions. */
export function courtyardGate() {
  const lion = (side) =>
    group(rect(-13, -14, 26, 14, STONE_DARK) + path('M-9 -14C-11 -30 -4 -34 -2 -40C-6 -52 12 -54 11 -42C11 -36 7 -34 8 -14Z', STONE) + circle(5, -45, 1.5, INK) + path('M-9 -44C-12 -36 -8 -30 -3 -30', 'none', { stroke: STONE_DARK, 'stroke-width': 3 }), { x: side * 58, scaleX: -side, scaleY: 1 });
  return (
    rect(-78, -112, 156, 112, '#B4584A') +
    group(brickwork(156, 112), { x: -78 }) +
    rect(-34, -78, 68, 78, WOOD) +
    rect(-26, -72, 52, 72, DARK) +
    // A small white shrine stands in the courtyard behind.
    path('M-16 0V-12H16V0ZM-12 -12C-12 -30 12 -30 12 -12ZM-4 -26L0 -44L4 -26Z', '#EDE4D3') +
    path('M-42 -76C-42 -112 42 -112 42 -76Z', GOLD) +
    path('M-32 -76C-32 -102 32 -102 32 -76Z', BRASS) +
    circle(0, -88, 7, VERMILION) +
    circle(-17, -83, 4, PALE_GOLD) +
    circle(17, -83, 4, PALE_GOLD) +
    each([-60, 60], (x) => rect(x - 11, -92, 22, 26, WOOD) + lattice(x - 8, -89, 16, 20, '#E3A447')) +
    path('M-94 -108L-64 -142H64L94 -108Z', '#7A3A3B') +
    path('M-94 -108H94v5H-94Z', GOLD) +
    path('M-40 -142L-26 -164H26L40 -142Z', '#8C4632') +
    path('M-40 -143H40v3H-40Z', GOLD) +
    each([-16, 0, 16], (x) => path(`M${x - 4} -164L${x} -182L${x + 4} -164Z`, GOLD)) +
    marigolds(-34, 34, -74, 7, 15) +
    lion(-1) +
    lion(1)
  );
}

/** A small white votive shrine, as found in every courtyard and crossing. */
export const chaitya = () =>
  rect(-40, -10, 80, 10, STONE_DARK) +
  rect(-31, -20, 62, 10, STONE) +
  rect(-23, -50, 46, 30, '#E6DDCF') +
  path('M-9 -20V-36C-9 -46 9 -46 9 -36V-20Z', '#6E605A') +
  circle(0, -30, 4.5, GOLD) +
  path('M-26 -50C-26 -82 26 -82 26 -50Z', '#F4EFE4') +
  path('M-26 -50C-26 -82 0 -76 0 -74C-14 -72 -18 -62 -18 -50Z', '#D8D0C3') +
  rect(-8, -82, 16, 9, '#E9B245') +
  path('M-7 -82L0 -112L7 -82Z', BRASS) +
  marigolds(-24, 24, -52, 4, 12);

/** A line of marigolds hung over the lane. */
export const garland = () => path('M0 0Q80 44 160 0', 'none', { stroke: '#6E8A4A', 'stroke-width': 1.6 }) + marigolds(0, 160, 1, 21, 34) + each([0.25, 0.5, 0.75], (t) => times(4, (j) => circle(160 * t, 84 * t * (1 - t) + 5 + j * 5.4, 2.8, j % 2 ? '#E2701A' : GOLD)));

/** A flat market stall: a mat of vegetables under a black umbrella. */
export const marketStall = () =>
  line([[4, 0], [4, -86]], '#6B4A2B', 3) +
  path('M-46 -74C-34 -104 42 -104 54 -74Q42 -80 29 -74Q17 -80 4 -74Q-9 -80 -21 -74Q-34 -80 -46 -74Z', '#2B2F4A') +
  path('M4 -98C-8 -92 -18 -84 -21 -74M4 -98C16 -92 26 -84 29 -74', 'none', { stroke: '#4A5074', 'stroke-width': 1.4 }) +
  path('M-46 0L-38 -14H46L54 0Z', '#C9A05A') +
  each([[-30, '#CF2E2E'], [-10, '#5C9E4E'], [12, '#F2A51E'], [33, '#7B3F73']], ([x, color]) => each([[-6, -13], [2, -13], [8, -12], [-2, -19], [5, -18]], ([dx, dy]) => circle(x + dx, dy, 4.4, color)));

/** A stone temple with a tall curved tower, in the shikhara style. */
export function stoneTemple() {
  const kiosk = (x, y, size) =>
    group(rect(-13, -24, 26, 24, STONE_DARK) + rect(-8, -21, 16, 21, '#4B4247') + path('M-16 -24C-14 -44 -5 -50 0 -60C5 -50 14 -44 16 -24Z', STONE) + path('M-5 -26C-5 -42 -2 -50 0 -58', 'none', { stroke: STONE_DARK, 'stroke-width': 1.4 }) + path('M-2 -60L0 -70L2 -60Z', GOLD), { x, y, scaleX: size });
  return (
    rect(-102, -10, 204, 10, STONE_DARK) +
    rect(-88, -20, 176, 10, STONE) +
    rect(-74, -30, 148, 10, STONE_DARK) +
    rect(-60, -82, 120, 52, '#6E6460') +
    times(6, (i) => rect(-60 + i * 22.6, -80, 7, 50, '#B9AEA3') + rect(-62 + i * 22.6, -82, 11, 4, STONE)) +
    path('M-16 -30V-58C-16 -72 16 -72 16 -58V-30Z', '#4B2A2E') +
    circle(0, -46, 6, GOLD) +
    rect(-68, -90, 136, 9, STONE) +
    each([-50, -17, 17, 50], (x) => kiosk(x, -90, 0.72)) +
    rect(-38, -128, 76, 38, STONE_DARK) +
    times(4, (i) => rect(-36 + i * 22, -126, 6, 34, STONE)) +
    rect(-44, -134, 88, 7, '#B9AEA3') +
    each([-32, 32], (x) => kiosk(x, -134, 0.62)) +
    path('M-27 -134C-26 -180 -14 -206 -6 -232H6C14 -206 26 -180 27 -134Z', STONE) +
    path('M-27 -134C-26 -180 -14 -206 -6 -232H-1C-8 -204 -14 -176 -14 -134Z', STONE_DARK) +
    path('M-25 -154H25M-22 -172H22M-17 -190H17M-13 -206H13', 'none', { stroke: STONE_DARK, 'stroke-width': 1.6 }) +
    path('M0 -134V-230', 'none', { stroke: '#C9BFB4', 'stroke-width': 2 }) +
    ellipse(0, -234, 11, 4, '#B9AEA3') +
    path('M-5 -238C-6 -248 -2 -252 0 -264C2 -252 6 -248 5 -238Z', GOLD)
  );
}

/** A long open rest house where travellers wait out the rain. */
export const restHouse = () =>
  rect(-92, -14, 184, 14, STONE_DARK) +
  rect(-88, -20, 176, 7, '#C9BFB4') +
  rect(-80, -78, 160, 58, '#3A2029') +
  rect(-80, -78, 160, 58, LIT, { opacity: '.14' }) +
  times(5, (i) => rect(-82 + i * 40 - 1, -78, 7, 58, '#7A4632') + path(`M${-92 + i * 40} -82H${-65 + i * 40}L${-74 + i * 40} -69H${-83 + i * 40}Z`, '#7A4632')) +
  rect(-90, -88, 180, 7, CARVED) +
  path('M-110 -86L-72 -118H72L110 -86Z', '#80503F') +
  times(3, (i) => path(`M${-100 + i * 11} ${-94 - i * 8}H${100 - i * 11}`, 'none', { stroke: '#623A30', 'stroke-width': 1.6, 'stroke-dasharray': '7 3' })) +
  path('M-110 -86H110v5H-110Z', CARVED) +
  path('M-60 -118q3 -9 1 -14M-56 -118q4 -6 7 -9M40 -118q-2 -8 -5 -12M44 -118v-13', 'none', { stroke: '#6E8A4A', 'stroke-width': 1.8 });

/** The round stone seat built around a great tree. */
export const treeSeat = () =>
  path('M-66 0L-60 -20H60L66 0Z', STONE_DARK) +
  rect(-63, -25, 126, 7, '#C9BFB4') +
  path('M-62 -8H62M-40 -18V-8M-10 -18V-8M22 -18V-8M46 -18V-8M-52 -8V0M-24 -8V0M8 -8V0M36 -8V0', 'none', { stroke: '#6E635D', 'stroke-width': 1.4 }) +
  path('M-7 -25V-33C-7 -40 7 -40 7 -33V-25Z', VERMILION) +
  circle(0, -31, 2.6, GOLD);

/** Water jars left in a row at the spout. */
export const waterJars = () => pot(-34, 0, 13, BRASS, PALE_GOLD) + pot(-7, 0, 11, '#B9791B', '#E9B245') + pot(17, 0, 13, BRASS, PALE_GOLD) + pot(40, 0, 10, CLAY, '#D98A5E');

/** A potter's bench. */
export const pottery = () =>
  rect(-54, -20, 108, 6, '#8A4A3C') +
  each([-48, 42], (x) => rect(x, -14, 6, 14, WOOD)) +
  each([-40, -20, 2, 24, 43], (x, i) => pot(x, -20, 8 + (i % 2) * 2.4, i % 3 === 1 ? '#8E4630' : CLAY, '#D98A5E')) +
  each([-26, 0, 27], (x) => pot(x, 0, 6.6, CLAY, '#D98A5E'));

/** The old grass-covered stupa beside the road. */
export const grassMound = () =>
  rect(-132, -10, 264, 10, STONE_DARK) +
  rect(-122, -18, 244, 9, '#C9BFB4') +
  path('M-116 -18C-108 -82 -52 -112 0 -112C52 -112 108 -82 116 -18Z', '#6F9A55') +
  path('M-116 -18C-108 -82 -52 -112 0 -112C-44 -98 -74 -66 -78 -18Z', '#557E45') +
  times(16, (i) => path(`M${-96 + i * 12.6} ${round(-34 - 46 * Math.sin((i + 1) / 5.4))}l-2 -7m2 7l3 -6`, 'none', { stroke: '#8DB56C', 'stroke-width': 1.6 })) +
  rect(-17, -126, 34, 18, '#F1ECE2') +
  circle(-6, -117, 1.8, INK) +
  circle(6, -117, 1.8, INK) +
  path('M-13 -126L0 -164L13 -126Z', BRASS) +
  path('M-10 -134H10M-7 -143H7M-4 -152H4', 'none', { stroke: DARK_BRASS, 'stroke-width': 1.8 }) +
  each([-1, 1], (side) => rect(side * 104 - 9, -40, 18, 24, '#F1ECE2') + path(`M${side * 104 - 13} -40L${side * 104} -54L${side * 104 + 13} -40Z`, GOLD) + rect(side * 104 - 4, -34, 8, 16, '#7A1B22'));

/** A tea stall with a tin roof, a kettle and a bench. */
export const teaStall = () =>
  rect(-50, -74, 5, 74, '#6B4A2B') +
  rect(45, -74, 5, 74, '#6B4A2B') +
  rect(-46, -68, 92, 40, '#2F5F73') +
  each([-30, -10, 10, 30], (x) => rect(x - 5, -62, 10, 13, ['#CF2E2E', '#FFD873', '#5C9E4E', '#F4EFE4'][(x + 30) / 20])) +
  rect(-46, -48, 92, 3, '#6B4A2B') +
  rect(-52, -30, 104, 30, '#8A5A3C') +
  rect(-55, -34, 110, 6, '#B08458') +
  pot(-24, -34, 8, '#9AA5AE', '#C8D0D6') +
  path('M-15 -42l9 -5', 'none', { stroke: '#9AA5AE', 'stroke-width': 3 }) +
  each([4, 14, 24], (x) => rect(x, -41, 6, 7, '#C98B4B') + rect(x, -43, 6, 2.4, '#F4EFE4')) +
  path('M-62 -72L-54 -86H54L62 -72Z', '#6C8794') +
  path('M-46 -86L-52 -72M-30 -86L-34 -72M-14 -86L-16 -72M2 -86V-72M18 -86L20 -72M34 -86L38 -72M48 -86L54 -72', 'none', { stroke: '#4E6672', 'stroke-width': 1.6 });

/** A street lamp of the wide road. */
export const streetLamp = () => rect(-9, -6, 18, 6, '#3A4552') + rect(-2.6, -176, 5.2, 172, '#4A5768') + path('M0 -174C2 -194 26 -196 38 -188', 'none', { stroke: '#4A5768', 'stroke-width': 4 }) + path('M28 -190H50L46 -181H32Z', '#3A4552') + path('M32 -181H46L43 -177H35Z', '#FFE7A8');

/** Tall jacaranda-like trees in flower along the road. */
export function floweringTree(seed) {
  const random = createRandom(seed);
  const colors = ['#8E78B4', '#A48CC6', '#7A66A2', LEAVES[1]];
  return (
    path('M-7 0C-3 -50 -5 -90 -24 -128L-17 -132C-6 -108 0 -100 3 -140L10 -139C8 -108 12 -100 28 -126L33 -121C16 -92 5 -50 9 0Z', '#5E4A44') +
    times(13, (i) => {
      const [x, y, r] = [random.between(-56, 56), random.between(-204, -134), random.between(20, 32)];
      return ellipse(x, y, r, r * 0.66, colors[i % 4]) + times(5, (j) => ellipse(x + Math.cos(j * 1.26) * r * 0.7, y + Math.sin(j * 1.26) * r * 0.42, 10, 8, colors[(i + (j === 2 ? 1 : 0)) % 4]));
    })
  );
}

/** Roadside shrines for the later stretches: a gilded Ganesh niche, a stone water shrine, and one under a tin roof. */
export const nicheShrine = () =>
  rect(-44, -12, 88, 12, STONE) + rect(-32, -82, 64, 70, '#D19A52') + path('M-20 -12V-46C-20 -68 20 -68 20 -46V-12Z', '#7A1B22') + path('M-26 -46C-26 -78 26 -78 26 -46H20C20 -68 -20 -68 -20 -46Z', GOLD) +
  ellipse(0, -28, 10, 12, '#E2701A') + circle(0, -42, 7, '#E2701A') + path('M0 -40C0 -30 -6 -30 -5 -25', 'none', { stroke: '#B9501A', 'stroke-width': 3.4 }) + ellipse(-8, -43, 4, 5, '#E2701A') + ellipse(8, -43, 4, 5, '#E2701A') + path('M-6 -48L0 -57L6 -48Z', PALE_GOLD) +
  path('M-46 -80L-22 -104H22L46 -80Z', '#8C4632') + path('M-46 -80H46v4H-46Z', GOLD) + path('M-4 -104L0 -122L4 -104Z', GOLD) + marigolds(-28, 28, -72, 5, 13);

export const waterShrine = () =>
  rect(-48, -14, 96, 14, STONE_DARK) + rect(-38, -76, 76, 62, STONE) + rect(-42, -82, 84, 8, '#C9BFB4') + path('M-20 -14V-46C-20 -66 20 -66 20 -46V-14Z', '#4B4247') +
  circle(0, -34, 9, GOLD) + path('M-8 -26C-14 -10 14 -10 8 -26Z', BRASS) + circle(0, -36, 2, VERMILION) +
  path('M-30 -82C-26 -104 -8 -112 0 -128C8 -112 26 -104 30 -82Z', STONE) + path('M-30 -82C-26 -104 -8 -112 0 -128C-4 -110 -12 -100 -13 -82Z', STONE_DARK) + path('M-3 -126L0 -140L3 -126Z', GOLD) + marigolds(-22, 22, -58, -6, 11);

export const roadShrine = () =>
  rect(-46, -12, 92, 12, '#F1ECE2') + rect(-36, -66, 72, 54, WHITE) + rect(-36, -66, 72, 8, VERMILION) + path('M-20 -12V-42C-20 -58 20 -58 20 -42V-12Z', '#2F5F73') + circle(0, -30, 8, VERMILION) + circle(0, -30, 3.4, PALE_GOLD) +
  path('M-28 -66C-28 -96 28 -96 28 -66Z', '#E2701A') + path('M-3 -88L0 -112L3 -88Z', GOLD) + path('M1 -110L20 -104L1 -98Z', VERMILION) + marigolds(-34, 34, -58, 5, 15);
