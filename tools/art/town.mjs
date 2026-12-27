// Patan's houses, temples, water spout, stupa and trees. All stand on y = 0.
import { circle, createRandom, each, ellipse, group, line, path, rect, round, times } from './svg.mjs';
import { BRICKS, GOLD, INK, LEAVES, LINEN, PALE_GOLD, SARI_BLACK, SKIN, VERMILION, WHITE, WOOD } from './palette.mjs';
import { flame } from './props.mjs';
import { human } from './human.mjs';

export const FLOOR = 54;

export const HOUSES = [
  { width: 120, floors: 3, brick: 2, seed: 3 },
  { width: 140, floors: 4, brick: 1, seed: 5 },
  { width: 100, floors: 2, brick: 0, seed: 8 },
  { width: 150, floors: 3, brick: 1, seed: 13 },
  { width: 110, floors: 4, brick: 0, seed: 21 },
  { width: 172, floors: 3, brick: 2, seed: 34 },
];

export const countBays = (width) => Math.max(1, Math.floor(width / 46));

/** The middle of each window sill, so the game can put people there. */
export function windowSills({ width, floors }) {
  const bays = countBays(width);
  return Array.from({ length: (floors - 1) * bays }, (_, i) => ({
    x: Math.round((width / bays) * ((i % bays) + 0.5)),
    y: -(Math.floor(i / bays) + 1) * FLOOR - 11,
  }));
}

export function house({ width, floors, brick, seed }) {
  const random = createRandom(seed);
  const height = floors * FLOOR;
  let courses = '';
  for (let y = 9; y < height; y += 9) courses += `M0 ${-y}h${width}`;
  let art = rect(0, -height, width, height, BRICKS[brick]) + path(courses, 'none', { stroke: '#000000', 'stroke-opacity': '.07', 'stroke-width': 1.5 });

  const bays = countBays(width);
  for (let floor = 0; floor < floors; floor++) {
    const y = -floor * FLOOR;
    if (floor > 0) art += rect(-3, y - 4, width + 6, 7, WOOD);
    for (let bay = 0; bay < bays; bay++) {
      const x = (width / bays) * (bay + 0.5);
      if (floor === 0) {
        art += rect(x - 15, y - 42, 30, 42, WOOD) + rect(x - 10, y - 37, 20, 37, '#33182A');
        continue;
      }
      const half = bay === Math.floor(bays / 2) && floor === floors - 1 ? 18 : 13;
      art +=
        rect(x - half - 6, y - 44, 2 * half + 12, 5, WOOD) +
        rect(x - half, y - 40, 2 * half, 29, WOOD) +
        rect(x - half + 4, y - 36, 2 * half - 8, 21, random() < 0.55 ? '#33182A' : '#F0B95A') +
        rect(x - half - 6, y - 12, 2 * half + 12, 5, WOOD);
    }
  }
  return (
    art +
    path(`M-16 ${7 - height}L10 ${-height - 24}H${width - 10}L${width + 16} ${7 - height}Z`, '#6B3036') +
    path(`M-16 ${7 - height}H${width + 16}v5H-16Z`, '#43202B')
  );
}

/** The lamplit shrine room, with people inside. */
function shrineRoom() {
  const priest = human({ dress: 'robe', top: LINEN, lower: LINEN, skin: SKIN[1], hair: 'shaved' }, { hands: [[24, -84], [16, -66]] });
  const woman = human({ dress: 'sari', top: '#8E2436', vest: VERMILION, lower: SARI_BLACK, skin: SKIN[2], hair: 'bun' }, { hands: [[15, -84], [14, -84]], lean: 14 });
  return (
    rect(-37, -94, 74, 64, '#D9963C') +
    rect(-37, -94, 74, 22, '#B87426') +
    path('M-15 -30V-66C-15 -84 15 -84 15 -66V-30Z', '#7A2A1E') +
    path('M-10 -30V-64C-10 -78 10 -78 10 -64V-30Z', VERMILION) +
    group(flame(0, 0.55), { y: -74 }) +
    rect(-37, -36, 74, 6, '#8A4B22') +
    group(priest, { x: -23, y: -31, scaleX: 0.44 }) +
    group(woman, { x: 24, y: -31, scaleX: -0.44, scaleY: 0.44 }) +
    each([-37, 31], (x) => rect(x, -94, 6, 64, WOOD)) +
    each([-13, 9.5], (x) => rect(x, -94, 3.5, 64, '#7B3A38'))
  );
}

export function temple(brick) {
  const roofs = [[92, -96], [68, -150], [45, -198]];
  let art =
    rect(-104, -10, 208, 10, '#8E5A52') +
    rect(-90, -20, 180, 10, '#9C665C') +
    rect(-76, -30, 152, 10, '#A9736A') +
    rect(-46, -98, 92, 68, BRICKS[brick]) +
    rect(-62, -92, 6, 62, WOOD) +
    rect(56, -92, 6, 62, WOOD) +
    shrineRoom() +
    path('M-22 -84C-20 -102 20 -102 22 -84Z', GOLD) +
    circle(0, -90, 3.5, VERMILION) +
    path('M-88 0v-10h-8v-14h10v14h4v10ZM88 0v-10h8v-14h-10v14h-4v10Z', '#C9B79B');

  roofs.forEach(([width, y], tier) => {
    if (tier > 0) {
      art += rect(-width * 0.44, y, width * 0.88, 30, BRICKS[brick]);
      art += each([1, 2, 3], (j) => rect(-width * 0.44 + (j * width * 0.88) / 4 - 3, y + 8, 6, 14, WOOD));
    }
    const strut = (side) => line([[side * width * 0.48, y + 14], [side * width * 0.86, y - 1]], WOOD, 3.5) + line([[side * width * 0.3, y + 12], [side * width * 0.5, y]], GOLD, 2.5);
    const tiles = times(7, (j) => {
      const t = (j + 1) / 8;
      return line([[-width * 0.5 + width * t, y - 34], [-width - 3 + (2 * width + 6) * t, y - 2]], '#5A262E', 1.3);
    });
    art +=
      strut(-1) +
      strut(1) +
      path(`M${round(-width - 5)} ${y - 2}L${round(-width * 0.5)} ${y - 34}H${round(width * 0.5)}L${width + 5} ${y - 2}Z`, '#7A3A3B') +
      tiles +
      path(`M${-width - 5} ${y - 2}H${width + 5}v5H${-width - 5}Z`, GOLD) +
      each([-1, -0.5, 0.5, 1], (side) => group(path('M-1 0H1V3H4L5 9H-5L-4 3H-1Z', '#C48A22'), { x: side * width, y: y + 3 }));
  });
  return art + path('M-8 -230H8L5 -238H-5ZM-4 -238C-6 -250 -2 -254 0 -268C2 -254 6 -250 4 -238Z', GOLD) + path('M4 -236h4l1 86l-3 4l-3 -4Z', '#E9B245');
}

export function stupa() {
  const eye = (side) => path(`M${8 * side - 5} -136Q${8 * side} -141 ${8 * side + 5} -136Q${8 * side} -132 ${8 * side - 5} -136Z`, WHITE) + circle(8 * side, -136, 1.8, INK);
  return (
    rect(-120, -14, 240, 14, '#B7AA9C') +
    rect(-104, -26, 208, 12, '#CABDAF') +
    path('M-92 -26C-94 -96 -46 -122 0 -122C46 -122 94 -96 92 -26Z', '#F1ECE2') +
    path('M-92 -26C-94 -96 -46 -122 0 -122C-40 -104 -62 -70 -62 -26Z', '#D8D0C3') +
    rect(-20, -146, 40, 26, '#E9B245') +
    eye(-1) +
    eye(1) +
    path('M0 -132q3 2 0 4', 'none', { stroke: VERMILION, 'stroke-width': 1.6 }) +
    path('M-16 -146L0 -200L16 -146Z', '#D69A2A') +
    path('M-13 -156H13M-10 -166H10M-7 -176H7M-4 -186H4', 'none', { stroke: '#9A6A14', 'stroke-width': 2 }) +
    rect(-14, -204, 28, 5, GOLD)
  );
}

/** A stone water spout (hiti) with water running from two gilded mouths. */
export function waterSpout(frame) {
  const flow = -(frame / 4) * 22;
  const spouts = each([-31, 31], (x) => {
    const stream = `M${x + 5} -45C${x + 9} -34 ${x + 8} -16 ${x + 8} -4`;
    const ripple = 0.5 + (frame / 4) * 0.9;
    return (
      path(`M${x - 17} -46C${x - 17} -82 ${x + 17} -82 ${x + 17} -46Z`, '#6E605A') +
      circle(x, -60, 5, GOLD) +
      path(`M${x - 7} -52C${x - 6} -60 ${x + 10} -60 ${x + 12} -50L${x + 8} -44L${x - 7} -44Z`, '#E0A32C') +
      circle(x + 3, -53, 1.4, INK) +
      path(stream, 'none', { stroke: '#DDF1F5', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: '.85' }) +
      path(stream, 'none', { stroke: '#7FB9C9', 'stroke-width': 3, 'stroke-dasharray': '12 10', 'stroke-dashoffset': flow }) +
      ellipse(x + 8, -5, 17 * ripple, 4 * ripple, 'none', { stroke: WHITE, 'stroke-width': 1.8, opacity: round(1.3 - ripple * 0.7) })
    );
  });
  let courses = '';
  for (let y = 14; y <= 70; y += 14) courses += `M-78 ${y - 86}h156`;
  return (
    rect(-78, -86, 156, 86, '#8D7F78') +
    rect(-86, -94, 172, 10, '#A99B90') +
    path(courses, 'none', { stroke: '#75675F', 'stroke-width': 1.4 }) +
    rect(-82, -10, 164, 12, '#5FA3B5') +
    spouts +
    rect(-88, 2, 176, 7, '#A99B90')
  );
}

export function tree(seed) {
  const random = createRandom(seed);
  const trunk = path('M-9 0C-4 -40 -8 -70 -18 -100L-10 -104C-2 -84 2 -80 6 -108L14 -106C10 -74 6 -40 12 0Z', '#5B4038');
  const crown = times(9, (i) => {
    const x = random.between(-52, 52);
    const y = random.between(-172, -104);
    const r = random.between(26, 40);
    const color = LEAVES[i % LEAVES.length];
    return ellipse(x, y, r * 0.75, r * 0.62, color) + times(6, (j) => ellipse(x + Math.cos((j * Math.PI) / 3) * r * 0.62, y + Math.sin((j * Math.PI) / 3) * r * 0.5, 13, 11, color));
  });
  return trunk + crown;
}

/** A wooden pole that carries the low wires. */
export const wirePole = () => rect(-4, -330, 8, 330, '#3A4552') + rect(-26, -318, 52, 6, '#3A4552') + rect(-22, -300, 44, 5, '#3A4552') + each([-20, 20], (x) => rect(x - 2, -326, 4, 9, PALE_GOLD));

/** A low stone ledge in front of a house, where lamps are set out. */
export const LEDGE_WIDTH = 116;
export const ledge = () =>
  rect(-58, -15, 116, 5, '#C9B8A4') + rect(-55, -10, 110, 12, '#9A8778') + path('M-55 -4H55M-30 -10V-4M2 -10V-4M34 -10V-4M-44 -4V2M-14 -4V2M18 -4V2M46 -4V2', 'none', { stroke: '#7D6C60', 'stroke-width': 1.2 });

/** A small roadside shrine that marks a blessing. */
export const roadsideShrine = () =>
  rect(-44, -12, 88, 12, '#B7AA9C') +
  rect(-34, -70, 68, 58, BRICKS[2]) +
  path('M-18 -12V-44C-18 -62 18 -62 18 -44V-12Z', '#7A1B22') +
  circle(0, -30, 7, VERMILION) +
  circle(0, -30, 3, PALE_GOLD) +
  path('M-50 -68L-24 -94H24L50 -68Z', '#7A3A3B') +
  path('M-50 -68H50v5H-50Z', GOLD) +
  path('M-4 -94L0 -116L4 -94Z', GOLD);

/**
 * Hills and clouds repeat sideways, so they start and end at the same height.
 * A few empty rows at one edge stop the picture bleeding into itself where it repeats.
 */
export const farHills = (width, height) => path(`M0 ${height - 4}V90L130 40L260 84L430 8L600 72L790 0L980 66L1120 24L${width} 90V${height - 4}Z`, WHITE);
export const nearHills = (width, height) =>
  path(`M0 ${height - 4}V50C200 -20 330 60 520 34S820 -14 1000 40S${width - 130} 90 ${width} 50V${height - 4}Z`, WHITE);
export const clouds = (width) => path(`M0 4H${width}V90C1180 150 1090 60 980 92C870 124 800 40 690 56C560 74 520 130 400 104C270 76 190 20 90 60C50 76 20 80 0 90Z`, WHITE);

export function paving(width, height) {
  let joints = '';
  for (let row = 0, y = 17; y <= height; y += 17, row++) {
    joints += `M0 ${y}H${width}`;
    for (let x = (row % 2) * 24; x < width; x += 48) joints += `M${x} ${y - 14}v14`;
  }
  return rect(0, 0, width, height, '#70404A') + path(joints, 'none', { stroke: '#5F3440', 'stroke-width': 1.6 });
}

/** Slanted raindrops. */
function drops(size, seed, count, shortest, longest, width) {
  const random = createRandom(seed);
  let art = '';
  for (let i = 0; i < count; i++) {
    const [x, y, length] = [random.between(0, size), random.between(0, size), random.between(shortest, longest)];
    // Drawn again one tile over, so drops that cross the edge join up.
    for (const dx of [0, -size]) for (const dy of [0, -size]) art += `M${round(x + dx)} ${round(y + dy)}l${round(length * 0.35)} ${round(length)}`;
  }
  return path(art, 'none', { stroke: WHITE, 'stroke-width': width, 'stroke-linecap': 'round' });
}

export const rain = (size) => drops(size, 4, 16, 16, 32, 1.8);
/** Small drops, far apart. */
export const drizzle = (size) => drops(size, 17, 26, 5, 10, 1.7);
