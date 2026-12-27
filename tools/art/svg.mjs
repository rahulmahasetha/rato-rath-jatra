// Tiny helpers for writing SVG by hand. Every drawing function returns a string.
export const round = (value) => String(Math.round(value * 10) / 10);

export function tag(name, attributes) {
  const written = Object.entries(attributes).map(([key, value]) => `${key}="${typeof value === 'number' ? round(value) : value}"`);
  return `<${name} ${written.join(' ')}/>`;
}

export const path = (d, fill = 'none', extra = {}) => tag('path', { d, fill, ...extra });
export const rect = (x, y, width, height, fill, extra = {}) => tag('rect', { x, y, width, height, fill, ...extra });
export const circle = (cx, cy, r, fill, extra = {}) => tag('circle', { cx, cy, r, fill, ...extra });
export const ellipse = (cx, cy, rx, ry, fill, extra = {}) => tag('ellipse', { cx, cy, rx, ry, fill, ...extra });

export const points = (list, close = false) => 'M' + list.map(([x, y]) => `${round(x)} ${round(y)}`).join('L') + (close ? 'Z' : '');

export const line = (list, stroke, width, extra = {}) =>
  path(points(list), 'none', { stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });

export function group(content, { x = 0, y = 0, rotate = 0, scaleX = 1, scaleY = scaleX, skewX = 0, skewY = 0 } = {}) {
  let transform = '';
  if (x || y) transform += `translate(${round(x)} ${round(y)})`;
  if (rotate) transform += ` rotate(${round(rotate)})`;
  if (skewX) transform += ` skewX(${round(skewX)})`;
  if (skewY) transform += ` skewY(${round(skewY)})`;
  if (scaleX !== 1 || scaleY !== 1) transform += ` scale(${scaleX.toFixed(3)} ${scaleY.toFixed(3)})`;
  return transform ? `<g transform="${transform}">${content}</g>` : content;
}

/** Repeats a drawing and joins the results. */
export const each = (list, draw) => list.map(draw).join('');
export const times = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');

/** Makes a #rrggbb colour lighter (>1) or darker (<1). */
export function shade(color, factor) {
  const channel = (start) => Math.min(255, Math.round(parseInt(color.slice(start, start + 2), 16) * factor)).toString(16).padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** Repeatable random numbers, so the art is identical on every build. */
export function createRandom(seed) {
  let state = seed;
  const next = () => (state = (state * 16807) % 2147483647) / 2147483647;
  next.between = (min, max) => min + next() * (max - min);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}
