// Thick jute rope: twisted strands, fibres, rounded shading, and ritual cloth tied around it.
import { circle, each, path, rect, round, times } from './svg.mjs';

const JUTE = ['#D2A763', '#C2924C', '#DDB877'];
const JUTE_EDGE = '#7C5426';
const CRIMSON = '#A3142A';
const SAFFRON = '#F28C1E';

export const ROPE_LENGTH = 760;
const THICKNESS = 10;
const TWIST = 7.4;

const gradient = (id, stops) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${each(stops, ([offset, color, opacity]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`)}</linearGradient></defs>`;

/** Light from above and shadow below, which makes a flat strip look round. */
const ROUNDNESS = gradient('round', [
  [0, '#3A2208', 0.42],
  [0.16, '#FFF3D0', 0.12],
  [0.34, '#FFF6DC', 0.5],
  [0.56, '#3A2208', 0],
  [1, '#2A1604', 0.68],
]);

/** Slanting strands between x = from and x = to, centred on y = 0. */
function strands(from, to, thickness) {
  const half = thickness / 2;
  const slant = thickness * 0.95;
  let art = rect(from, -half, to - from, thickness, JUTE[1]);
  let fibres = '';
  for (let x = from, i = 0; x + slant + TWIST * 0.6 <= to; x += TWIST, i++) {
    const strand = `M${round(x)} ${half}C${round(x + slant * 0.2)} ${round(half * 0.2)} ${round(x + slant * 0.8)} ${round(-half * 0.2)} ${round(x + slant)} ${-half}H${round(x + slant + TWIST)}C${round(x + slant * 0.8 + TWIST)} ${round(-half * 0.2)} ${round(x + slant * 0.2 + TWIST)} ${round(half * 0.2)} ${round(x + TWIST)} ${half}Z`;
    art += path(strand, JUTE[i % 3], { stroke: JUTE_EDGE, 'stroke-width': 0.9 });
    for (const shift of [0.3, 0.52, 0.76]) {
      const fx = x + TWIST * shift;
      fibres += `M${round(fx)} ${round(half * 0.86)}C${round(fx + slant * 0.2)} ${round(half * 0.2)} ${round(fx + slant * 0.8)} ${round(-half * 0.2)} ${round(fx + slant * 0.97)} ${round(-half * 0.86)}`;
    }
  }
  return art + path(fibres, 'none', { stroke: '#F0D49B', 'stroke-width': 0.5, 'stroke-opacity': '.75' });
}

/** A strip of cloth wound round the rope: saffron, crimson, saffron. */
function clothWrap(x, width) {
  const half = THICKNESS / 2 + 1.6;
  const side = width * 0.22;
  const folds = times(Math.floor(width / 5), (i) => path(`M${x + 3 + i * 5} ${half}Q${x + 5 + i * 5} 0 ${x + 6.4 + i * 5} ${-half}`, 'none', { stroke: '#000000', 'stroke-opacity': '.24', 'stroke-width': 1 }));
  return (
    rect(x, -half, width, half * 2, CRIMSON, { rx: 1.6 }) +
    rect(x, -half - 0.4, side, half * 2 + 0.8, SAFFRON, { rx: 1.4 }) +
    rect(x + width - side, -half - 0.4, side, half * 2 + 0.8, SAFFRON, { rx: 1.4 }) +
    folds +
    rect(x, -half - 0.4, width, half * 2 + 0.8, 'url(#round)', { rx: 1.6 })
  );
}

/** The whole rope, from the knot on the spire (x = 0) to its loose end. */
export const rope = () =>
  ROUNDNESS +
  strands(0, ROPE_LENGTH, THICKNESS) +
  rect(0, -THICKNESS / 2, ROPE_LENGTH, THICKNESS, 'url(#round)') +
  clothWrap(10, 40) +
  each([150, 290, 430], (x) => clothWrap(x, 26)) +
  clothWrap(ROPE_LENGTH - 24, 22);

/** Coils of rope lying across the spire, centred on the origin. */
export function lashing(halfWidth, coils = 2, thickness = 5.2) {
  const height = coils * thickness;
  return (
    ROUNDNESS +
    times(coils, (i) => {
      const y = -height / 2 + thickness * (i + 0.5);
      return `<g transform="translate(0 ${round(y)})">${strands(-halfWidth, halfWidth, thickness)}${rect(-halfWidth, -thickness / 2, halfWidth * 2, thickness, 'url(#round)')}</g>`;
    }) +
    each([-1, 1], (side) => circle(side * halfWidth, 0, height * 0.42, JUTE[0], { stroke: JUTE_EDGE, 'stroke-width': 1 }))
  );
}

/** Where both guide ropes are tied: a collar of rope and ritual cloth, with a knot on each side. */
export function ropeCollar(halfWidth) {
  const tail = (side, x, length, color) =>
    path(`M${side * x} 5C${side * (x + 5)} ${5 + length * 0.4} ${side * (x - 3)} ${5 + length * 0.7} ${side * (x + 4)} ${5 + length}L${side * (x + 11)} ${3 + length}C${side * (x + 5)} ${length * 0.7} ${side * (x + 12)} ${length * 0.4} ${side * (x + 7)} 4Z`, color);
  return (
    tail(-1, halfWidth - 8, 30, CRIMSON) +
    tail(1, halfWidth - 8, 34, SAFFRON) +
    `<g transform="translate(0 -9)">${lashing(halfWidth, 1, 6)}</g>` +
    path(`M${-halfWidth - 2} -6Q0 -2 ${halfWidth + 2} -6V6Q0 10 ${-halfWidth - 2} 6Z`, CRIMSON) +
    path(`M${-halfWidth - 2} -6Q0 -2 ${halfWidth + 2} -6V-2.6Q0 1.4 ${-halfWidth - 2} -2.6Z`, SAFFRON) +
    times(7, (i) => path(`M${round(-halfWidth + ((i + 0.6) * halfWidth * 2) / 7)} -3l3 11`, 'none', { stroke: '#000000', 'stroke-opacity': '.22', 'stroke-width': 1.1 })) +
    `<g transform="translate(0 10)">${lashing(halfWidth, 1, 6)}</g>` +
    each([-1, 1], (side) => circle(side * (halfWidth + 2), 0, 7.4, CRIMSON) + circle(side * (halfWidth + 2), 0, 4.2, SAFFRON) + circle(side * (halfWidth + 2), -1.4, 1.6, '#FFD9A0'))
  );
}
