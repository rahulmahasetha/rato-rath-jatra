// Ritual objects, instruments and small creatures.
import { circle, each, ellipse, group, line, path, rect, round, times } from './svg.mjs';
import { BRASS, DARK_BRASS, GOLD, PALE_GOLD, ROPE, VERMILION, WHITE, WOOD } from './palette.mjs';

const FLICKER = [[1, 1, 0], [0.86, 1.16, 5], [1.08, 0.88, -6], [0.94, 1.08, 3]];

/** One of four flicker shapes. The wick is at the origin. */
export function flame(frame, size = 1) {
  const [scaleX, scaleY, skewX] = FLICKER[frame % 4];
  const art = path('M0 0C-5 -3 -4 -10 0 -16C4 -10 5 -3 0 0Z', '#F7931E') + path('M0 -1C-2.6 -3 -2 -7 0 -10C2 -7 2.6 -3 0 -1Z', '#FFF2B8');
  return group(art, { skewX, scaleX: scaleX * size, scaleY: scaleY * size });
}

/** An empty clay lamp. The game adds a flame that knows about the wind and rain. */
export const diya = () =>
  path('M-10 -7C-9 2 9 2 10 -7L13.5 -9C6 -6 -4 -6 -10 -7Z', '#B0562F') +
  path('M-10 -7C-9 2 9 2 10 -7C9 -2 -5 -1 -10 -7Z', '#7E361B') +
  path('M-10 -7C-4 -5 6 -5 13.5 -9L10 -6.4C4 -4 -5 -4 -10 -7Z', '#5A2412') +
  path('M-7 -4.4C-3 -2.6 3 -2.6 7 -4.4', 'none', { stroke: '#E9A06C', 'stroke-width': 1, 'stroke-opacity': '.7' }) +
  path('M8 -7.4L11.4 -10', 'none', { stroke: '#2A1208', 'stroke-width': 1.6, 'stroke-linecap': 'round' });

/** A live flame, rooted at the origin, with a blue heart and a bright core. */
export function diyaFlame(frame) {
  const beat = (offset) => Math.sin(((frame + offset) / 8) * Math.PI * 2);
  const height = 21 + beat(0) * 2.4;
  const tip = beat(2.5) * 2.2;
  const wide = 5 + beat(4) * 0.5;
  const drop = (h, w, lean) => `M0 1C${round(-w * 1.25)} -1 ${round(-w * 1.1)} ${round(-h * 0.5)} ${round(lean)} ${round(-h)}C${round(w * 0.9 + lean * 0.4)} ${round(-h * 0.52)} ${round(w * 1.25)} -1 0 1Z`;
  return path(drop(height, wide, tip), '#F2701D') + path(drop(height * 0.76, wide * 0.76, tip * 0.6), '#FFAE2B') + path(drop(height * 0.48, wide * 0.5, tip * 0.2), '#FFF3BE') + ellipse(0, -1.4, 2, 2.2, '#5E8FD8', { opacity: '.55' });
}

/** Soft light that fades to nothing at the edge. White, so the game can colour it. */
export const glow = () =>
  '<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset=".25" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff" stop-opacity=".13"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
  circle(0, 0, 60, 'url(#glow)');

/** Soft shade below a building: strongest against the wall, gone at the ends. The game stretches it to fit. */
export const shade = () =>
  '<defs><linearGradient id="shadeDown" x2="0" y2="1"><stop offset="0" stop-color="#1C0E1A" stop-opacity=".5"/><stop offset=".3" stop-color="#1C0E1A" stop-opacity=".24"/><stop offset="1" stop-color="#1C0E1A" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="shadeAcross"><stop offset="0" stop-color="#000"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>' +
  '<mask id="shadeEnds"><rect x="-120" y="0" width="240" height="34" fill="url(#shadeAcross)"/></mask></defs>' +
  '<rect x="-120" y="0" width="240" height="34" fill="url(#shadeDown)" mask="url(#shadeEnds)"/>';

/** The covered frame that shelters a window lamp from the rain. */
export const lampShelter = () =>
  path('M-15 0V-22C-15 -33 15 -33 15 -22V0Z', '#FFE7B0', { opacity: '.2' }) +
  path('M-15 0V-22C-15 -33 15 -33 15 -22V0', 'none', { stroke: '#5B2A33', 'stroke-width': 2.6 }) +
  path('M-20 -21C-14 -36 14 -36 20 -21L15.5 -20C10 -30 -10 -30 -15.5 -20Z', '#7A3A3B') +
  path('M0 -29V0M-15 -12H15', 'none', { stroke: '#5B2A33', 'stroke-width': 1.2, 'stroke-opacity': '.6' }) +
  rect(-18, -1, 36, 4, '#5B2A33');

/** Where a lamp stand holds its flames. */
export const LAMP_STAND_WICKS = [[-20, -71], [-7, -68], [7, -68], [20, -71], [-11, -37], [11, -37]];

export const lampStand = () =>
  path('M-16 0H16L10 -6H-10Z', '#B9791B') +
  rect(-3, -70, 6, 66, BRASS) +
  circle(0, -26, 6, '#E9B245') +
  circle(0, -48, 5, '#E9B245') +
  path('M-24 -72C-18 -62 18 -62 24 -72Z', '#E9B245') +
  path('M-14 -38C-10 -31 10 -31 14 -38Z', BRASS);

export const incenseBowl = () =>
  path('M-12 -12C-12 2 12 2 12 -12Z', '#B9791B') +
  rect(-14, -14, 28, 4, '#E9B245') +
  path('M-4 -13L-6 -28M0 -13V-30M4 -13L7 -28', 'none', { stroke: '#7A2A1E', 'stroke-width': 1.6 }) +
  each([[-6, -28], [0, -30], [7, -28]], ([x, y]) => circle(x, y, 1.6, '#FF7A2E'));

/** Hangs from the origin. */
export const bell = () =>
  path('M-2 -2H2V4H-2Z', '#6B4A17') +
  path('M-9 4C-8 -1 8 -1 9 4C11 16 13 24 18 30H-18C-13 24 -11 16 -9 4Z', '#C48A22') +
  path('M-9 4C-8 -1 -3 0 -3 2C-5 14 -6 24 -8 30H-18C-13 24 -11 16 -9 4Z', DARK_BRASS) +
  path('M-15 25H15', 'none', { stroke: DARK_BRASS, 'stroke-width': 2 }) +
  circle(0, 33, 4, '#6B4A17');

export const handBell = (swing = 0) => group(group(bell(), { x: 2, scaleX: 0.42 }), { rotate: swing });

export const bellPavilion = () =>
  rect(-46, -10, 92, 10, '#8E8378') +
  rect(-40, -112, 12, 104, '#A39888') +
  rect(28, -112, 12, 104, '#A39888') +
  rect(-40, -112, 5, 104, '#857A6D') +
  rect(28, -112, 5, 104, '#857A6D') +
  rect(-50, -122, 100, 12, WOOD) +
  path('M-62 -120L-30 -142H30L62 -120Z', '#6B3036') +
  path('M-62 -120H62v4H-62Z', GOLD);

export const bigBell = () => group(bell(), { scaleX: 1.5 }) + path('M0 50V66', 'none', { stroke: ROPE, 'stroke-width': 2.4 });

/** Lamp, flowers and rice carried to the temple. */
export const pujaPlate = (frame) =>
  path('M-12 0C-10 5 14 5 16 0Z', '#E9B245') + circle(-5, -2, 3, VERMILION) + circle(11, -2, 2.6, GOLD) + group(flame(frame, 0.6), { x: 3, y: -1 });

export const aartiLamp = (frame) =>
  path('M-2 0H10L14 -8H2Z', BRASS) + each([3, 8, 13], (x, i) => group(flame(frame + i, 0.62), { x, y: -8 }));

export const conch = () =>
  path('M-3 -2C0 -9 10 -11 16 -6C21 -1 18 6 11 7C6 7 1 3 -3 2Z', '#F7EFE2') +
  path('M8 -8C6 -3 7 3 10 7M13 -8C12 -3 13 2 15 5', 'none', { stroke: '#D9A98A', 'stroke-width': 1.3 });

export const dhimayDrum = () =>
  path('M-19 -11C-10 -15 10 -15 19 -11V11C10 15 -10 15 -19 11Z', '#9C4A2C') +
  path('M-19 -11L-6 13L6 -13L19 11M-19 11L-6 -13L6 13L19 -11', 'none', { stroke: '#F0DDB8', 'stroke-width': 1.4 }) +
  ellipse(19, 0, 4, 11, '#F0E3C8');

export const drumStick = () => line([[0, 0], [-2, 14]], '#6B4A2B', 2.4);
export const cymbal = () => ellipse(0, 0, 3.4, 10, '#E9B245');

export const offering = () =>
  path('M-22 -3C-18 4 18 4 22 -3Z', '#C9A05A') +
  each(
    [[-12, -6, GOLD], [-5, -7, VERMILION], [3, -7, GOLD], [11, -6, VERMILION], [-1, -12, GOLD], [6, -12, PALE_GOLD], [-8, -11, PALE_GOLD]],
    ([x, y, color]) => circle(x, y, 4, color),
  );

/** The jewelled black vest shown to the crowd at Bhoto Jatra. */
export const bhoto = () =>
  path('M-30 -34H30L36 -20L24 -14V24H-24V-14L-36 -20Z', '#15131F') +
  path('M-10 -34Q0 -20 10 -34', 'none', { stroke: GOLD, 'stroke-width': 4 }) +
  each(
    [[-14, -12, GOLD], [0, -8, VERMILION], [14, -12, GOLD], [-14, 6, VERMILION], [0, 12, GOLD], [14, 6, VERMILION]],
    ([x, y, color]) => circle(x, y, 3.2, color),
  ) +
  path('M-24 21H24', 'none', { stroke: GOLD, 'stroke-width': 4 });

const WINGS = [1, 0.35, -0.5, 0.35];
export const bird = (frame) =>
  group(path('M-15 -5Q-8 -10 0 0Q8 -10 15 -5Q8 -4 0 3Q-8 -4 -15 -5Z', '#2B3350'), { scaleX: 1, scaleY: WINGS[frame % 4] }) + path('M-3 0L8 1L-8 3Z', '#2B3350');

export function pigeon(frame) {
  const headArt = path('M-3 2C-2 -4 0 -9 4 -9C8 -9 8 -5 5 -3L4 3Z', '#4E7F78') + path('M7 -7L11 -5L7 -4.6Z', '#D9A441') + circle(5, -6.6, 0.9, WHITE);
  return (
    path('M-16 -10C-10 -16 4 -17 8 -11C9 -5 3 -3 -3 -3L-20 -7Z', '#7D8598') +
    path('M-15 -10C-8 -13 0 -13 3 -9C-2 -6 -8 -6 -18 -7Z', '#565E74') +
    path('M-1 -3V0M3 -4V0', 'none', { stroke: '#C4574A', 'stroke-width': 1.3 }) +
    group(headArt, { x: 6, y: -11, rotate: [-14, 2, 22, 34][frame] })
  );
}

export const pothole = () =>
  ellipse(0, 0.6, 41, 9.4, '#B79A8C') + ellipse(0, 0, 38, 8, '#4A2832') + ellipse(2, 1.5, 30, 5.4, '#24121B') + path('M-38 0L-46 -3M38 1L47 4M-20 7L-25 11M22 -7L28 -11', 'none', { stroke: '#4A2832', 'stroke-width': 2.4 });

const FLAG_COLORS = ['#2F6DB0', '#FFFFFF', VERMILION, '#2F8A4C', '#F2C21E'];
/** How far the flags stream out, in degrees, from a breeze to a gale. */
const FLAG_WINDS = [4, 24, 46, 64];
export const FLAG_STAGES = FLAG_WINDS.length;

/** A line of prayer flags. `stage` picks the wind, which blows to the right. */
export function flagLine(width, sag, count, stage, frame) {
  const at = (t) => [t * width, 4 * sag * t * (1 - t)];
  const blown = FLAG_WINDS[stage];
  const flags = times(count, (i) => {
    const [x, y] = at((i + 1) / (count + 1));
    const wave = Math.sin((frame / 4) * Math.PI * 2 + i * 1.1);
    const cloth =
      path('M0 0h13v16h-13Z', FLAG_COLORS[i % 5]) + path('M3 5.6h7M3 9.6h7', 'none', { stroke: '#000000', 'stroke-opacity': '.3', 'stroke-width': 1 });
    const swing = blown + wave * (4 + stage * 3);
    return group(cloth, { x, y, skewX: Math.min(72, swing), scaleX: 1, scaleY: Math.cos((Math.min(72, swing) * Math.PI) / 180) * 1.05 });
  });
  return path(`M0 0Q${width / 2} ${sag * 2} ${width} 0`, 'none', { stroke: '#4A3A35', 'stroke-width': 1.4 }) + flags;
}

/** The loose end of a scarf, streaming to the right from the origin. White, so the game can colour it. */
export function looseCloth(frame) {
  const wave = (t) => Math.sin(t * 5 - (frame / 6) * Math.PI * 2) * 4.2 * t;
  const edge = (offset) => times(7, (i) => `${i ? 'L' : ''}${(i / 6) * 34} ${(wave(i / 6) + offset * (1 - i / 14)).toFixed(1)}`);
  const lower = Array.from({ length: 7 }, (_, i) => 1 - i / 6).map((t) => `L${(t * 34).toFixed(1)} ${(wave(t) + 4.6 * (1 - t * 0.42)).toFixed(1)}`).join('');
  return path(`M${edge(-4.6)}${lower}Z`, WHITE) + path(`M4 ${wave(0.1).toFixed(1)}L30 ${wave(0.88).toFixed(1)}`, 'none', { stroke: '#000000', 'stroke-opacity': '.14', 'stroke-width': 1.6 });
}

export const petal = () => path('M-6 0Q0 -7 7 0Q0 6 -6 0Z', WHITE);
export const leaf = () => path('M-8 0Q0 -6 9 0Q0 5 -8 0Z', WHITE) + path('M-7 0H7', 'none', { stroke: '#000000', 'stroke-opacity': '.3', 'stroke-width': 1 });
export const drop = () => path('M0 -5C2.4 -1 2.4 3 0 4C-2.4 3 -2.4 -1 0 -5Z', WHITE);
export const puff = () => circle(0, 0, 16, WHITE);
export const splash = () => ellipse(0, 0, 8, 3, 'none', { stroke: WHITE, 'stroke-width': 1.4 });
