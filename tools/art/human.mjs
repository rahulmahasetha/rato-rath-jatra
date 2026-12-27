// People about seven heads tall, drawn from the side and facing right.
// The ground is y = 0 and the figure stands around x = 0.
import { circle, group, path, rect, round, shade } from './svg.mjs';
import { GOLD, GREY_HAIR, HAIR, SKIN, VERMILION } from './palette.mjs';

const THIGH = 29;
const SHIN = 28;
const UPPER_ARM = 18.5;
const FOREARM = 18;
const SPINE = 35;

/** A limb segment: wide at one end, narrow at the other, with round ends. */
function taper([ax, ay], startWidth, [bx, by], endWidth, color) {
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / length;
  const ny = (bx - ax) / length;
  const edge = (x, y, width, side) => `${round(x + (nx * width * side) / 2)} ${round(y + (ny * width * side) / 2)}`;
  const arc = (width) => `A${round(width / 2)} ${round(width / 2)} 0 0 0`;
  return path(
    `M${edge(ax, ay, startWidth, 1)}L${edge(bx, by, endWidth, 1)}${arc(endWidth)} ${edge(bx, by, endWidth, -1)}` +
      `L${edge(ax, ay, startWidth, -1)}${arc(startWidth)} ${edge(ax, ay, startWidth, 1)}Z`,
    color,
  );
}

/** Finds the knee or elbow so a two-part limb reaches from the origin to a target. */
function bendLimb([tx, ty], upper, lower, bend) {
  const distance = Math.hypot(tx, ty) || 0.1;
  const reach = Math.min(distance, upper + lower - 0.3);
  const ux = tx / distance;
  const uy = ty / distance;
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * bend;
  return { joint: [ux * along - uy * out, uy * along + ux * out], end: [ux * reach, uy * reach] };
}

const shoe = ([x, y]) => path(`M${round(x - 3.6)} ${round(y - 1)}h6.4c5 0 7 2 7.4 5h-14Z`, '#3A2622');

/** A leg placed by joint angles, for walking. */
function swingingLeg({ thigh, knee }, color) {
  const lower = taper([0, 0], 9.5, [0, 25], 6, color) + shoe([0, 25]);
  return group(taper([0, 0], 13, [0, THIGH], 9.5, color) + group(lower, { y: THIGH, rotate: knee }), { rotate: thigh });
}

/** A leg that keeps its foot planted. */
function standingLeg(foot, hip, color) {
  const { joint, end } = bendLimb([foot[0] - hip[0], foot[1] - 4 - hip[1]], THIGH, SHIN, -1);
  return taper([0, 0], 13, joint, 9.5, color) + taper(joint, 9.5, end, 6, color) + shoe(end);
}

function arm(hand, shoulder, sleeve, skin, bareForearm, prop) {
  const { joint, end } = bendLimb([hand[0] - shoulder[0], hand[1] - shoulder[1]], UPPER_ARM, FOREARM, 1);
  const drawing =
    taper([0, 0], 8.4, joint, 7, sleeve) +
    taper(joint, 6.6, end, 4.6, bareForearm ? skin : sleeve) +
    circle(end[0], end[1], 3.3, skin) +
    (prop ? group(prop, { x: end[0], y: end[1] }) : '');
  return group(drawing, { x: shoulder[0], y: shoulder[1] });
}

function head({ skin, hair, hat, old, moustache }) {
  const hairColor = old ? GREY_HAIR : HAIR;
  let art = '';
  if (hair === 'bun') art += circle(-9, -7, 4.6, hairColor) + circle(-10.5, -10, 2.2, GOLD);
  art += rect(-4, 0, 7, 9, shade(skin, 0.82));
  art += path('M-6 1C-9 -4 -9 -14 0 -15C6 -15 8 -11 8 -8L10.4 -3.6L8.2 -2.6L8 .6C7.6 4.4 5 6 2 5.6L-2 4Z', skin);
  art += path('M-6 1C-9 -4 -9 -14 -3 -14.6C-5 -8 -4 -1 -1 4.4Z', '#000000', { opacity: '.13' });
  if (hair !== 'shaved') art += path('M-6.4 1C-10 -6 -9 -17 1 -16.6C6 -16.4 8.4 -13 8 -9.6C4 -11.6 1 -10.6 -.6 -7.4L-3 -5.6Z', hairColor);
  art += path('M-2.4 -5.4a2 2.7 0 1 0 .2 4.4Z', shade(skin, 0.78));
  art += path('M4.4 -7.6H7.4', 'none', { stroke: HAIR, 'stroke-width': 1.1 });
  art += circle(6, -5.5, 1, '#140E10');
  art += path('M4.8 1.6Q6.4 2.4 7.8 1.5', 'none', { stroke: '#7A3B30', 'stroke-width': 1.1 });
  if (moustache) art += path('M4.6 .4Q7 -1.4 9 .4', 'none', { stroke: hairColor, 'stroke-width': 1.8 });
  if (hair === 'bun') art += circle(-1.6, 0, 1.3, GOLD) + circle(6.6, -9.4, 0.9, VERMILION);
  if (hat) {
    art += path('M-8 -9.6L-6.4 -19C-2 -22 5 -22 7.6 -18.4L8.6 -10.4C3 -12.6 -3 -12.2 -8 -9.6Z', hat);
    art += path('M-6.8 -15.4L8 -14.6M-3 -20.6L-2 -12M3 -21L3.8 -12', 'none', { stroke: '#FFFFFF', 'stroke-width': 0.9, 'stroke-opacity': '.55' });
  }
  return art;
}

const TORSO = 'M-8 3C-10 -12 -11 -26 -8.4 -34C-5 -38.6 5 -38.6 8 -34C11 -26 9.4 -10 8.4 3Z';
const TORSO_SHADOW = 'M-8 3C-10 -12 -11 -26 -8.4 -34L-3 -37C-6 -20 -5.6 -8 -4 3Z';

function torso({ dress, top, vest, seated }) {
  let art = path(TORSO, top);
  if (dress === 'daura') {
    if (!seated) art = path('M-8.6 -4L-11 17C-4 20 5 20 11.4 16L8.6 -4Z', shade(top, 0.93)) + art;
    art += vest
      ? path('M-8 3C-10 -12 -11 -26 -8.4 -34L-2 -37.4C1 -24 1.6 -10 1 4ZM8.4 3C9.4 -10 11 -26 8 -34L5 -36.6C4.6 -24 5 -10 5 4Z', vest)
      : path('M3 -36L7 -12M4 -36L-1 -30', 'none', { stroke: '#000000', 'stroke-opacity': '.25', 'stroke-width': 1.2 });
  }
  if (dress === 'sari') {
    art += path('M-9 -5H8.8L8.6 4H-8.6Z', '#F3ECDD');
    art += path('M-8.6 -34C-4 -39 6 -39 8 -34L3 -20L-4 0L-10 -4Z', vest);
  }
  if (dress === 'robe') {
    art += path('M-9 -33C-5 -39 3 -39 6 -36L9 -6L2 2L-2 -18Z', '#A3202A');
    art += path('M-2 -18L2 2', 'none', { stroke: GOLD, 'stroke-width': 1.6 });
  }
  return art + path(TORSO_SHADOW, '#000000', { opacity: '.15' });
}

/** The long skirt of a sari or a priest's robe; `hem` is where it ends below the hip. */
function skirt(color, hem, isSari) {
  const outline = `M-8 -3C-12 16 -14 ${hem - 17} -13.5 ${hem}L14 ${hem}C14.5 ${hem - 19} 12 14 8.5 -3Z`;
  let art = path(outline, color);
  art += path(`M-8 -3C-12 16 -14 ${hem - 17} -13.5 ${hem}L-6 ${hem}C-7 ${hem - 19} -5 14 -2 -3Z`, '#000000', { opacity: '.16' });
  art += path(`M2 2C4 20 4 ${hem - 17} 3 ${hem - 1}M7 4C10 22 10 ${hem - 17} 9 ${hem - 1}`, 'none', { stroke: '#000000', 'stroke-opacity': '.16', 'stroke-width': 1.2 });
  if (isSari) {
    art += path(`M-13.7 ${hem - 8}L14 ${hem - 8}L14 ${hem}L-13.5 ${hem}Z`, VERMILION);
    art += path(`M-13.6 ${hem - 10.4}H14`, 'none', { stroke: GOLD, 'stroke-width': 1.6 });
  }
  return art;
}

/**
 * @param look  what the person wears: dress ('daura' | 'sari' | 'robe'), top, vest, lower, skin, hair, hat, old, moustache
 * @param pose  hip, feet or legs (angles), lean, hands, props, seated, nod
 */
export function human(look, pose = {}) {
  const { skin = SKIN[0], lower = '#EFE7D6', dress = 'daura' } = look;
  const { hip = [0, -60], feet = [[8, 0], [-7, 0]], legs, lean = 0, hands = [[13, -60], [-3, -52]], props = [], seated = false, nod = 0 } = pose;
  const atHip = (content) => group(content, { x: hip[0], y: hip[1] });
  const longSkirt = dress !== 'daura';

  let below = '';
  if (seated) {
    below += path('M-23 0C-25 -11 -12 -17 0 -15C14 -17 27 -10 27 0Z', lower);
    below += path('M-23 0C-14 -10 6 -9 14 -4C19 -2 24 -2 27 0Z', shade(lower, 0.84));
  } else if (legs) {
    const color = longSkirt ? skin : lower;
    below += atHip(swingingLeg(legs[1], shade(color, 0.8)) + swingingLeg(legs[0], color));
    if (longSkirt) below += atHip(skirt(lower, 48, dress === 'sari'));
  } else if (longSkirt) {
    below += path('M-6 -5h6c4 0 5 2 5.4 5h-11.4Z', shade(skin, 0.8)) + path('M5 -5h6c4 0 5 2 5.4 5h-11.4Z', skin);
    below += atHip(skirt(lower, 55, dress === 'sari'));
  } else {
    below += atHip(standingLeg(feet[1], hip, shade(lower, 0.8)) + standingLeg(feet[0], hip, lower));
  }

  const tilt = (lean * Math.PI) / 180;
  const along = (length) => [length * Math.sin(tilt), -length * Math.cos(tilt)];
  const [shoulderX, shoulderY] = along(SPINE);
  const [neckX, neckY] = along(42);
  const toHip = ([x, y]) => [x - hip[0], y - hip[1]];
  const bare = dress === 'sari';

  const above =
    arm(toHip(hands[1]), [shoulderX - 2, shoulderY + 3], shade(look.top, 0.78), shade(skin, 0.85), bare, props[1]) +
    group(torso({ ...look, dress, seated }), { rotate: lean }) +
    group(head({ ...look, skin }), { x: neckX + 1.5, y: neckY, rotate: lean * 0.35 + nod }) +
    arm(toHip(hands[0]), [shoulderX + 2, shoulderY + 3], look.top, skin, bare, props[0]);

  return below + atHip(above);
}
