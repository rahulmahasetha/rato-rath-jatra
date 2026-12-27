// Decorations for the festival ground at Jawalakhel. Poles stand on y = 0.
import { circle, each, group, line, path, rect, round, times } from './svg.mjs';
import { GOLD, LEAVES, PALE_GOLD, VERMILION, WHITE } from './palette.mjs';

const BAMBOO = '#B98A4A';
export const BANNERS = [
  { cloth: VERMILION, edge: GOLD, mark: PALE_GOLD },
  { cloth: '#F2A51E', edge: '#8E1430', mark: '#8E1430' },
  { cloth: '#2C5F8A', edge: PALE_GOLD, mark: WHITE },
];

/** A tall temple banner on a bamboo pole, rippling to the right. */
export function banner({ cloth, edge, mark }, frame) {
  const HEIGHT = 128;
  const ripple = (t) => Math.sin(t * 7 - (frame / 4) * Math.PI * 2) * 5 * t;
  const side = (offset, down) => Array.from({ length: 9 }, (_, i) => (down ? i : 8 - i) / 8).map((t) => `L${round(offset + ripple(t))} ${round(-196 + t * HEIGHT)}`).join('');
  const tail = ripple(1);
  return (
    line([[0, 0], [0, -212]], BAMBOO, 4) +
    path(`M3 -196${side(3, true)}L${round(16 + tail)} ${-196 + HEIGHT + 20}L${round(31 + tail)} ${-196 + HEIGHT}${side(31, false)}Z`, cloth) +
    path(`M27 -196${side(27, true)}L${round(31 + tail)} ${-196 + HEIGHT}${side(31, false)}Z`, edge) +
    each([0.16, 0.42, 0.68], (t, i) => (i === 1 ? circle(15 + ripple(t), -196 + t * HEIGHT, 7, mark) + circle(15 + ripple(t), -196 + t * HEIGHT, 3.4, cloth) : path(`M${round(8 + ripple(t))} ${round(-196 + t * HEIGHT)}l7 -8l7 8l-7 8Z`, mark))) +
    rect(-3, -200, 40, 5, BAMBOO) +
    path('M-4 -212L0 -228L4 -212Z', GOLD)
  );
}

/** A line of bright pennants to hang between two poles. */
export const bunting = () => {
  const at = (t) => [t * 240, 4 * 26 * t * (1 - t)];
  const colors = [VERMILION, GOLD, '#2F7D6B', WHITE, '#2C5F8A', '#D9548C'];
  return (
    path('M0 0Q120 52 240 0', 'none', { stroke: '#6B4A2B', 'stroke-width': 1.6 }) +
    times(13, (i) => {
      const [x, y] = at((i + 0.7) / 13.4);
      return path(`M${round(x - 8)} ${round(y)}h16l-8 21Z`, colors[i % 6]);
    })
  );
};

/** A welcome arch of bamboo, cloth and leaves. */
export const welcomeArch = () =>
  each([-92, 92], (x) => rect(x - 5, -170, 10, 170, BAMBOO) + times(6, (i) => rect(x - 6.5, -24 - i * 26, 13, 5, VERMILION)) + times(5, (i) => path(`M${x} ${-150 + i * 28}q-16 -4 -20 10q14 2 20 -10q16 -4 20 10q-14 2 -20 -10Z`, LEAVES[i % 4]))) +
  path('M-104 -166Q0 -236 104 -166V-138Q0 -206 -104 -138Z', VERMILION) +
  path('M-104 -166Q0 -236 104 -166V-160Q0 -230 -104 -160Z', GOLD) +
  path('M-104 -144Q0 -212 104 -144V-138Q0 -206 -104 -138Z', GOLD) +
  circle(0, -190, 12, PALE_GOLD) +
  circle(0, -190, 6, VERMILION) +
  each([-60, -32, 32, 60], (x) => circle(x, -186 + Math.abs(x) * 0.36, 5, PALE_GOLD)) +
  times(19, (i) => {
    const t = i / 18;
    return circle(-92 + 184 * t, -136 - 4 * 30 * t * (1 - t), 4, i % 3 === 1 ? '#E2701A' : GOLD);
  });

/** A ceremonial parasol, carried beside the gods. */
export const parasol = () =>
  line([[0, 0], [0, -150]], BAMBOO, 3.4) +
  path('M-38 -136C-32 -166 32 -166 38 -136Z', '#8E1430') +
  path('M-38 -136C-32 -166 -12 -160 -12 -136ZM12 -136C12 -160 32 -166 38 -136Z', VERMILION) +
  times(10, (i) => path(`M${round(-38 + i * 7.6)} -136h7.6l-3.8 10Z`, i % 2 ? PALE_GOLD : GOLD)) +
  group(path('M-18 -158C-14 -174 14 -174 18 -158Z', GOLD) + path('M-4 -168L0 -184L4 -168Z', GOLD));
