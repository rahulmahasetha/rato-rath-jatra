// Rato Machhindranath (Bunga Dyah) inside the chariot's shrine.
// Follows the real image: a red face with calm human features, white eyes lined
// in black, a gold crown, and jewellery and garlands over rich red cloth.
import { circle, each, ellipse, group, path, times } from './svg.mjs';
import { BRASS, DARK_BRASS, GOLD, PALE_GOLD, WHITE } from './palette.mjs';

const RED = '#D6202B';
const DEEP_RED = '#A81222';
const KOHL = '#120A0E';

const halo = () =>
  ellipse(0, -124, 36, 37, BRASS) +
  times(16, (i) => {
    const angle = (i / 16) * Math.PI * 2;
    return circle(Math.cos(angle) * 32, -124 + Math.sin(angle) * 33, 2.2, PALE_GOLD);
  }) +
  ellipse(0, -124, 28, 29, '#7A1B22');

const robe = () =>
  path('M-31 -84C-31 -101 -18 -108 0 -108C18 -108 31 -101 31 -84Z', DEEP_RED) +
  path('M-31 -84C-31 -101 -18 -108 -8 -108C-16 -100 -19 -92 -19 -84Z', '#000000', { opacity: '.16' }) +
  path('M-29 -92C-20 -88 20 -88 29 -92', 'none', { stroke: GOLD, 'stroke-width': 2 }) +
  path('M-13 -106C-10 -98 10 -98 13 -106', 'none', { stroke: PALE_GOLD, 'stroke-width': 3 }) +
  path('M-17 -104C-14 -92 14 -92 17 -104', 'none', { stroke: GOLD, 'stroke-width': 2.4 });

const garland = () =>
  times(13, (i) => {
    const t = i / 12;
    return circle(-21 + 42 * t, -101 + Math.sin(t * Math.PI) * 14, 2.7, i % 3 === 1 ? '#FFF1C4' : '#F7931E');
  });

const face = () => {
  const eye = (side) =>
    path(`M${2.2 * side} -123.4Q${7.4 * side} -128.6 ${13.4 * side} -124.4Q${7.8 * side} -119.6 ${2.2 * side} -123.4Z`, WHITE, { stroke: KOHL, 'stroke-width': 1.3 }) +
    circle(7.4 * side, -123.4, 2.1, KOHL) +
    path(`M${2.6 * side} -130.4Q${8 * side} -134 ${13.6 * side} -130`, 'none', { stroke: KOHL, 'stroke-width': 1.5, 'stroke-linecap': 'round' });
  const earring = (side) => circle(17.4 * side, -116.5, 3.6, GOLD) + circle(17.4 * side, -116.5, 1.5, DEEP_RED);
  return (
    path('M-16 -128C-16 -140 16 -140 16 -128C16.6 -114 9 -105.6 0 -105.6C-9 -105.6 -16.6 -114 -16 -128Z', RED) +
    path('M-16 -128C-16 -134 -12 -137 -8 -138C-12 -126 -10 -112 -3 -105.9C-10.6 -106.8 -16.6 -115 -16 -128Z', '#000000', { opacity: '.12' }) +
    earring(-1) +
    earring(1) +
    eye(-1) +
    eye(1) +
    path('M-1.6 -122C-2.6 -117.4 -2.4 -116 0 -115.8C2.4 -116 2.6 -117.4 1.6 -122', 'none', { stroke: '#8E0F1B', 'stroke-width': 1.2 }) +
    path('M-4.6 -111.8Q0 -109 4.6 -111.8Q0 -113.4 -4.6 -111.8Z', '#7A0C17') +
    path('M-1.5 -133L0 -128L1.5 -133Z', PALE_GOLD)
  );
};

const crown = () =>
  path('M-18 -134L-20 -146L-12 -141L-9 -152L-3.6 -144L0 -159L3.6 -144L9 -152L12 -141L20 -146L18 -134C8 -138.6 -8 -138.6 -18 -134Z', GOLD) +
  path('M-18 -134C-8 -138.6 8 -138.6 18 -134', 'none', { stroke: DARK_BRASS, 'stroke-width': 1.6 }) +
  circle(0, -145, 2.8, RED) +
  each([-10, 10], (x) => circle(x, -142.4, 1.7, '#2F8A4C'));

/** The lotus he is known by. */
const lotus = () =>
  path('M27 -86C31 -98 29 -106 27 -112', 'none', { stroke: '#2F7D3A', 'stroke-width': 1.8 }) +
  each([-34, 0, 34], (rotate) => group(path('M0 0C-4.4 -4 -3 -10 0 -12.6C3 -10 4.4 -4 0 0Z', rotate ? '#F6B6C8' : '#FFE3EA'), { x: 27, y: -111, rotate }));

export const deity = () => halo() + robe() + garland() + face() + crown() + lotus();
