// Draws every sprite from code and packs them into WebP sheets for the game.
// Run with `npm run art` after changing anything in tools/art.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { animations, facts, sheets, tiles } from './art/sheets.mjs';

const OUTPUT = new URL('../src/assets/', import.meta.url);
const SHEET_WIDTH = 2048;
const GAP = 2;

const toSvg = (art, [left, top, right, bottom], scale) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil((right - left) * scale)}" height="${Math.ceil((bottom - top) * scale)}" ` +
      `viewBox="${left} ${top} ${right - left} ${bottom - top}">${art}</svg>`,
  );

/** Draws one frame and cuts away the empty edges, remembering where they were. */
async function drawFrame({ name, box, draw, trim = true }, scale) {
  const full = await sharp(toSvg(draw(), box, scale)).png().toBuffer({ resolveWithObject: true });
  const cut = trim ? sharp(full.data).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }) : sharp(full.data);
  const { data, info } = await cut.png().toBuffer({ resolveWithObject: true });
  return {
    name,
    data,
    width: info.width,
    height: info.height,
    offsetX: -(info.trimOffsetLeft ?? 0),
    offsetY: -(info.trimOffsetTop ?? 0),
    fullWidth: full.info.width,
    fullHeight: full.info.height,
    pivotX: (-box[0] * scale) / full.info.width,
    pivotY: (-box[1] * scale) / full.info.height,
  };
}

/** Places frames in rows, tallest first. Simple, and wastes little because heights are similar. */
function packRows(frames) {
  let [x, y, rowHeight] = [GAP, GAP, 0];
  for (const frame of [...frames].sort((a, b) => b.height - a.height)) {
    if (x + frame.width + GAP > SHEET_WIDTH) [x, y, rowHeight] = [GAP, y + rowHeight + GAP, 0];
    Object.assign(frame, { x, y });
    x += frame.width + GAP;
    rowHeight = Math.max(rowHeight, frame.height);
  }
  return y + rowHeight + GAP;
}

async function buildSheet({ name, scale, frames }) {
  const drawn = await Promise.all(frames.map((frame) => drawFrame(frame, scale)));
  const height = packRows(drawn);
  await sharp({ create: { width: SHEET_WIDTH, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(drawn.map(({ data, x, y }) => ({ input: data, left: x, top: y })))
    .webp({ quality: 88, alphaQuality: 95, effort: 6 })
    .toFile(new URL(`${name}.webp`, OUTPUT).pathname);

  const entries = drawn.map((f) => [
    f.name,
    {
      frame: { x: f.x, y: f.y, w: f.width, h: f.height },
      rotated: false,
      trimmed: true,
      spriteSourceSize: { x: f.offsetX, y: f.offsetY, w: f.width, h: f.height },
      sourceSize: { w: f.fullWidth, h: f.fullHeight },
      pivot: { x: f.pivotX, y: f.pivotY },
    },
  ]);
  const atlas = { frames: Object.fromEntries(entries), meta: { scale: String(scale), size: { w: SHEET_WIDTH, h: height } } };
  await writeFile(new URL(`${name}.json`, OUTPUT), JSON.stringify(atlas));
  console.log(`${name}: ${drawn.length} frames, ${SHEET_WIDTH} x ${height}`);
}

async function buildTile({ name, width, height, scale = 1, art }) {
  await sharp(toSvg(art, [0, 0, width, height], scale)).webp({ quality: 90, alphaQuality: 95 }).toFile(new URL(`${name}.webp`, OUTPUT).pathname);
}

await mkdir(OUTPUT, { recursive: true });
await Promise.all([...sheets.map(buildSheet), ...tiles.map(buildTile)]);
await writeFile(new URL('animations.json', OUTPUT), JSON.stringify(animations));
await writeFile(new URL('facts.json', OUTPUT), JSON.stringify(facts));
