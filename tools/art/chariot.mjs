// The chariot, in parts so the game can roll the wheels and bend the spire.
import { circle, createRandom, each, group, path, rect, round, times } from './svg.mjs';
import { deity } from './deity.mjs';
import { GOLD, INK, LEAVES, VERMILION, WHITE, WOOD } from './palette.mjs';
import { lashing, ropeCollar } from './rope.mjs';

/** Height of the body, where the spire starts, and of the whole chariot. Shared with the game in layout.ts. */
export const SPIRE_BASE = 186;
export const SPIRE_TOP = 512;
export const SPIRE_SEGMENTS = 12;
export const SEGMENT_HEIGHT = (SPIRE_TOP - SPIRE_BASE) / SPIRE_SEGMENTS;

/** The looks a player can choose in Styles. The first is the traditional one. */
export const DESIGNS = {
  evergreen: { roof: GOLD, roofEdge: '#B36F12', base: VERMILION, trim: GOLD, pennant: VERMILION, spire: leafyRows, core: '#1F4D31' },
  marigold: { roof: '#E2701A', roofEdge: '#9C3F0C', base: '#2E6B3F', trim: '#FFC93C', pennant: '#E2701A', spire: marigoldRows, core: '#2B5A33' },
  silk: { roof: '#8E1430', roofEdge: '#5E0B20', base: '#8E1430', trim: '#F0C35A', pennant: '#F0C35A', spire: silkRows, core: '#9C1630' },
  gilded: { roof: '#D9A12B', roofEdge: '#8F6112', base: '#1F4E79', trim: '#F0C35A', pennant: '#1F4E79', spire: gildedRows, core: '#A8761A' },
};

export function body(design) {
  const { roof, roofEdge, base, trim, pennant } = DESIGNS[design];
  // No pennants in the middle, where they would hide the deity's crown.
  const pennants = each([0, 1, 2, 6, 7, 8], (i) => path(`M${-80 + i * 18} -151h16l-8 12Z`, i % 2 ? pennant : WHITE));
  // The curtains are tied back, so everyone can see inside.
  const curtain = (side) =>
    path(`M${48 * side} -162H${26 * side}C${32 * side} -140 ${36 * side} -122 ${44 * side} -112L${40 * side} -84H${48 * side}Z`, VERMILION) + circle(43 * side, -112, 3, GOLD);
  return (
    path('M-96 -46L112 -46C166 -46 188 -74 192 -118', 'none', { stroke: WOOD, 'stroke-width': 18, 'stroke-linecap': 'round' }) +
    path('M-88 -50L112 -50C160 -50 178 -76 183 -112', 'none', { stroke: '#8A4A3C', 'stroke-width': 4 }) +
    path('M178 -112C172 -136 184 -154 198 -156C212 -152 214 -128 204 -110Z', GOLD) +
    circle(195, -131, 6.5, WHITE) +
    circle(196.5, -131, 3.2, INK) +
    path('M185 -143L204 -145', 'none', { stroke: VERMILION, 'stroke-width': 4 }) +
    rect(-78, -84, 156, 34, base) +
    rect(-78, -84, 156, 6, trim) +
    rect(-78, -56, 156, 6, trim) +
    times(7, (i) => path(`M${-74 + i * 22} -67l8 -8l8 8l-8 8Z`, trim)) +
    rect(-56, -162, 112, 78, '#5A1420') +
    group(deity(), { y: -84 * 0.05, scaleX: 0.95 }) +
    curtain(-1) +
    curtain(1) +
    each([-56, 48], (x) => rect(x, -162, 8, 78, trim)) +
    path('M-84 -158L-54 -190H54L84 -158Z', roof) +
    path('M-84 -158H84V-151H-84Z', roofEdge) +
    pennants
  );
}

/** A solid wooden wheel with a painted eye. */
export const wheel = () =>
  circle(0, 0, 38, WOOD) +
  circle(0, 0, 33, '#8A4A3C') +
  times(8, (i) => group(rect(-1.4, -33, 2.8, 8, WOOD), { rotate: i * 45 })) +
  circle(0, 0, 26, GOLD) +
  path('M-20 0Q0 -20 20 0Q0 20 -20 0Z', WHITE) +
  circle(0, 0, 8.5, INK) +
  circle(2.4, -2.4, 2.6, WHITE);

const halfWidth = (t) => 44 * (1 - t) ** 0.85 + 7;

/** Rows from the top of a slice to the bottom, so each hangs over the one below. */
const ROWS = [0.95, 0.45];

/** Bundles of green branches, as on the real chariot. */
function leafyRows(random, widthAt, low, colors = LEAVES) {
  const tufts = Object.fromEntries(colors.map((color) => [color, '']));
  for (const row of ROWS) {
    const width = widthAt(row);
    const y = -SEGMENT_HEIGHT * row;
    const half = Math.max(2, Math.floor(width / 6.5));
    for (let j = -half; j <= half; j++) {
      const across = j / half;
      const x = width * across * 0.95;
      const length = random.between(14, 22) * (0.65 + 0.35 * (1 - low));
      const spread = across * 0.75 + random.between(-0.22, 0.22);
      tufts[random.pick(colors)] += `M${round(x - 4)} ${round(y)}L${round(x + spread * length)} ${round(y + length)}L${round(x + 4)} ${round(y)}Z`;
    }
  }
  return each(Object.entries(tufts), ([color, d]) => (d ? path(d, color) : ''));
}

/** Marigold garlands over a layer of leaves. */
function marigoldRows(random, widthAt, low) {
  const flower = (x, y, size) => {
    const color = random.pick(['#F7931E', '#FFB52E', '#E8641B', '#FFD24A']);
    return circle(x, y, size, color) + circle(x, y, size * 0.62, '#000000', { opacity: '.1' }) + circle(x - size * 0.2, y - size * 0.25, size * 0.3, '#FFF0B8', { opacity: '.8' });
  };
  let art = leafyRows(random, widthAt, low);
  for (const row of [0.92, 0.6, 0.28]) {
    const width = widthAt(row) * 0.94;
    const count = Math.max(3, Math.round(width / 4.6));
    art += times(count, (i) => {
      const across = (i / (count - 1)) * 2 - 1;
      return flower(across * width, -SEGMENT_HEIGHT * row + (1 - across * across) * 5, random.between(4, 5.2));
    });
  }
  return art;
}

/** Crimson silk in deep folds, with golden swags. */
function silkRows(random, widthAt) {
  const [top, bottom] = [widthAt(1) + 2, widthAt(0) + 3];
  const folds = times(9, (i) => {
    const across = (i + 0.5) / 4.5 - 1;
    return path(`M${round(across * top)} ${-SEGMENT_HEIGHT - 2}L${round(across * bottom)} 5`, 'none', { stroke: i % 2 ? '#5E0B20' : '#D4405A', 'stroke-width': i % 2 ? 2.6 : 1.8, 'stroke-opacity': '.6' });
  });
  const width = widthAt(0.85);
  const swags = 4;
  const swag = times(swags, (i) => {
    const from = -width + (i * 2 * width) / swags;
    const to = from + (2 * width) / swags;
    return path(`M${round(from)} -22Q${round((from + to) / 2)} -8 ${round(to)} -22`, 'none', { stroke: '#F0C35A', 'stroke-width': 3 }) + circle(from, -21, 2.6, '#FFE08A');
  });
  return path(`M${round(-top)} ${-SEGMENT_HEIGHT - 3}H${round(top)}L${round(bottom)} 6H${round(-bottom)}Z`, '#B01E3C') + folds + swag + circle(width, -21, 2.6, '#FFE08A');
}

/** Gilded metal scales, like a temple roof. */
function gildedRows(random, widthAt) {
  return each([0.98, 0.66, 0.34], (row) => {
    const width = widthAt(row);
    const count = Math.max(3, Math.round(width / 6));
    const size = (2 * width) / count;
    return times(count + 1, (i) => {
      const x = -width + i * size;
      const y = -SEGMENT_HEIGHT * row;
      const color = random.pick(['#E9B53C', '#D69A2A', '#F3CB66', '#C48A22']);
      return path(`M${round(x - size * 0.56)} ${round(y)}V${round(y + 7)}Q${round(x)} ${round(y + 19)} ${round(x + size * 0.56)} ${round(y + 7)}V${round(y)}Z`, color, { stroke: '#7A5210', 'stroke-width': 0.8 });
    });
  });
}

/** One slice of the spire. Slices overlap, so the joints stay hidden when it bends. */
export function spireSegment(design, index) {
  const { spire, core } = DESIGNS[design];
  const low = index / SPIRE_SEGMENTS;
  const widthAt = (row) => halfWidth(low + row / SPIRE_SEGMENTS);
  let art = path(`M${round(-widthAt(0))} 6L${round(-widthAt(1))} ${-SEGMENT_HEIGHT - 3}H${round(widthAt(1))}L${round(widthAt(0))} 6Z`, core);
  art += spire(createRandom(100 + index), widthAt, low);
  // Rope holds the branches together, as on the real chariot.
  if (index % 3 === 1) art += group(lashing(widthAt(0) + 2), { y: -2 });
  return art;
}

/** Half the width of the spire where the guide ropes are tied. The game ties them to its two sides. */
export const COLLAR_HALF_WIDTH = halfWidth((440 - SPIRE_BASE) / (SPIRE_TOP - SPIRE_BASE)) + 2;
export const collar = () => ropeCollar(COLLAR_HALF_WIDTH);

/** The gilded top of the spire, with its streamer waving. */
export function finial(frame) {
  const wave = Math.sin((frame / 6) * Math.PI * 2) * 9;
  const streamer = `M3 -34C34 ${round(-52 + wave)} 50 ${round(-20 - wave)} 92 ${round(-40 + wave)}C70 ${round(-22 + wave)} 48 ${round(-4 - wave)} 3 -20Z`;
  return (
    rect(-3, -34, 6, 36, WOOD) + path(streamer, VERMILION) + circle(0, -12, 17, GOLD) + circle(0, -12, 9, VERMILION) + path('M-7 -30L0 -56L7 -30Z', GOLD)
  );
}
