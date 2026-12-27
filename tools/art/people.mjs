// Who lives in the town, and how each of them moves.
import { group } from './svg.mjs';
import { human } from './human.mjs';
import { CLOTH, LINEN, SARI_BLACK, SKIN, TOPI } from './palette.mjs';
import { aartiLamp, conch, cymbal, dhimayDrum, drumStick, handBell, pujaPlate } from './props.mjs';

const man = (cloth, vest, topi, skin, extra = {}) => ({ dress: 'daura', top: CLOTH[cloth], vest, hat: topi === null ? undefined : TOPI[topi], skin: SKIN[skin], ...extra });
const woman = (top, shawl, lower, skin) => ({ dress: 'sari', top, vest: shawl, lower, skin: SKIN[skin], hair: 'bun' });
const priest = (skin, extra = {}) => ({ dress: 'robe', top: LINEN, lower: LINEN, skin: SKIN[skin], hair: 'shaved', ...extra });

const DARK_VEST = '#2F3547';
const BROWN_VEST = '#5A3A2C';

const walkers = [
  man(2, null, 2, 0),
  woman('#8E2436', '#C6402F', SARI_BLACK, 1),
  man(4, DARK_VEST, 3, 2),
  woman('#2B5D57', '#E0A32C', '#8E2436', 3),
  man(0, BROWN_VEST, null, 1, { old: true, moustache: true }),
  woman('#2C5F8A', '#D9822B', '#2B3A5C', 0),
  man(5, null, 0, 3),
  woman('#7B3F73', '#C6402F', SARI_BLACK, 2),
];

const pullers = [
  man(1, null, null, 1, { moustache: true }),
  man(0, DARK_VEST, 1, 2),
  man(4, null, 2, 0),
  man(5, BROWN_VEST, 0, 3),
  man(2, null, 4, 1),
  man(3, DARK_VEST, null, 2, { moustache: true }),
];

/** [left, top, right, bottom] of the part that shows above a window sill. */
const WINDOW_BOX = [-24, -66, 36, 0];

const wave = (frame, frames, offset = 0) => Math.sin(((frame / frames + offset) * Math.PI * 2));

/** Thigh and knee angles through one stride. `phase` runs from 0 to 1. */
function stride(phase, reach) {
  const thigh = -Math.cos(phase * Math.PI * 2) * reach;
  const swinging = phase > 0.5 ? Math.sin((phase - 0.5) * Math.PI * 2) : 0;
  return { thigh, knee: 4 + swinging * 44 };
}

function walk(look, frame, frames, carriesPlate) {
  const phase = frame / frames;
  const swing = Math.cos(phase * Math.PI * 2) * 11;
  return human(look, {
    legs: [stride(phase, 20), stride((phase + 0.5) % 1, 20)],
    hip: [0, -60 + Math.abs(Math.cos(phase * Math.PI * 2)) * 1.6],
    lean: 3,
    hands: carriesPlate ? [[20, -74], [16, -73]] : [[5 - swing, -57], [3 + swing, -57]],
    props: carriesPlate ? [pujaPlate(frame)] : [],
  });
}

/** Leaning back on the rope while stepping. `effort` is 1 for a hard pull, lower for just holding on. */
function pull(look, frame, frames, effort) {
  const step = wave(frame, frames);
  const lift = Math.max(0, wave(frame, frames, 0.25)) * 5;
  const drop = Math.max(0, wave(frame, frames, 0.75)) * 5;
  const hipX = -15 * effort - 1;
  return human(look, {
    hip: [hipX, -52 - 3 * (1 - effort)],
    lean: -24 * effort - 2 + step * 2.5 * effort,
    feet: [[12 + step * 6, -lift], [-9 - step * 6, -drop]],
    hands: [[hipX + 20, -74], [hipX + 9, -72]],
  });
}

const cheerHands = (frame, frames) => [[13 + wave(frame, frames) * 4, -124 + wave(frame, frames, 0.2) * 4], [-9 + wave(frame, frames, 0.4) * 4, -122 + wave(frame, frames, 0.6) * 4]];
const alarmHands = (frame, frames) => [[8 + wave(frame, frames), -112], [-8 + wave(frame, frames, 0.3), -111]];

/** Palms together, bowing. Played forwards and back, so half the movement is enough. */
const pray = (look, frame, frames) => human(look, { hands: [[15, -86], [14, -86]], lean: 3 + (frame / (frames - 1)) * 13, nod: (frame / (frames - 1)) * 10 });

/** Arms high and hips swinging, one foot and then the other. */
const dance = (look, frame, frames) =>
  human(look, {
    hip: [wave(frame, frames) * 5, -57 + Math.abs(wave(frame, frames)) * -3],
    lean: wave(frame, frames) * -8,
    feet: [[12, -Math.max(0, wave(frame, frames, 0.25)) * 9], [-11, -Math.max(0, wave(frame, frames, 0.75)) * 9]],
    hands: [[17 + wave(frame, frames) * 7, -112 + wave(frame, frames, 0.25) * 12], [-15 + wave(frame, frames) * 7, -108 + wave(frame, frames, 0.75) * 12]],
  });

/** Palms apart, then together, in front of the face. */
const clap = (look, frame, frames) => {
  const gap = (1 + Math.cos((frame / frames) * Math.PI * 2)) * 6;
  return human(look, { hands: [[17 + gap * 0.5, -91 - gap], [16 - gap * 0.4, -89 + gap]], lean: 2 + wave(frame, frames) * 2, nod: -5 });
};

/** Looking up at the chariot. */
const watch = (look, frame, frames) => human(look, { hands: [[9, -57], [-4, -55]], lean: (frame / (frames - 1)) * 3 - 3, nod: -9 });

/** Seen from the waist up at a window, palms together. The sill is y = 0. */
const atWindow = (look, frame, frames) => group(pray(look, frame, frames), { y: 66 });

/** Townspeople, who come to see the chariot. Sheet: people. */
const townspeople = [
  ...walkers.map((look, i) => ({ name: `walk${i}`, frames: 10, rate: 7.4, draw: (f) => walk(look, f, 10, i % 4 === 1) })),
  ...walkers.map((look, i) => ({ name: `watch${i}`, frames: 3, rate: 2.4, yoyo: true, draw: (f) => watch(look, f, 3) })),
  ...walkers.map((look, i) => ({ name: `pray${i}`, frames: 4, rate: 2.6, yoyo: true, draw: (f) => pray(look, f, 4) })),
  ...walkers.map((look, i) => ({ name: `cheer${i}`, frames: 4, rate: 8, draw: (f) => human(look, { hands: cheerHands(f, 4), feet: [[10, 0], [-10, 0]], lean: wave(f, 4) * 3 }) })),
  ...walkers.map((look, i) => ({ name: `dance${i}`, frames: 8, rate: 10 + (i % 3), draw: (f) => dance(look, f, 8) })),
  ...walkers.map((look, i) => ({ name: `clap${i}`, frames: 4, rate: 12 + (i % 3), draw: (f) => clap(look, f, 4) })),
  ...walkers.map((look, i) => ({ name: `alarm${i}`, frames: 3, rate: 6, yoyo: true, draw: (f) => human(look, { hands: alarmHands(f, 6), lean: f * 2 - 3 }) })),
  ...walkers.map((look, i) => ({ name: `window${i}`, frames: 4, rate: 2.2, yoyo: true, box: WINDOW_BOX, draw: (f) => atWindow(look, f, 4) })),
  ...[walkers[1], walkers[3], walkers[7]].map((look, i) => ({
    name: `plate${i}`, frames: 4, rate: 7,
    draw: (f) => human(look, { hands: [[21, -76 + wave(f, 4)], [18, -75]], props: [pujaPlate(f)], lean: wave(f, 4) }),
  })),
];

/** Rope teams, priests and musicians. Sheet: crew. */
const crew = [
  ...pullers.map((look, i) => ({ name: `pull${i}`, frames: 8, rate: 9, draw: (f) => pull(look, f, 8, 1) })),
  ...pullers.map((look, i) => ({ name: `hold${i}`, frames: 8, rate: 9, draw: (f) => pull(look, f, 8, 0.3) })),
  {
    name: 'talk', frames: 6, rate: 6,
    draw: (f) => human(walkers[0], { hands: [[20 + wave(f, 6) * 3, -72 + wave(f, 6, 0.25) * 7], [-4, -55]], lean: 2 }),
  },
  {
    name: 'aarti', frames: 10, rate: 8,
    draw: (f) => human(priest(1), { hands: [[27 + wave(f, 10, 0.25) * 6, -84 + wave(f, 10) * 9], [17, -66]], props: [aartiLamp(f), handBell(wave(f * 2, 10) * 18)], lean: 4 }),
  },
  {
    name: 'chant', frames: 8, rate: 7,
    draw: (f) => human(priest(2, { old: true }), { seated: true, hip: [0, -12], lean: 8 + wave(f, 8) * 3, hands: [[24, -34], [16, -32]], props: [handBell(wave(f * 2, 8) * 18)] }),
  },
  {
    name: 'conch', frames: 4, rate: 4,
    draw: (f) => human(priest(0), { hands: [[15, -104 + wave(f, 4)], [12, -100]], props: [conch()], lean: -6 + wave(f, 4) }),
  },
  { name: 'conchrest', frames: 1, rate: 1, draw: () => human(priest(0), { hands: [[17, -64], [10, -62]], props: [conch()] }) },
  {
    name: 'drum', frames: 8, rate: 12.8,
    draw: (f) => {
      const look = man(3, DARK_VEST, 0, 0);
      const near = Math.max(0, Math.cos((f / 8) * Math.PI * 2));
      const far = Math.max(0, Math.cos(((f + 4) / 8) * Math.PI * 2));
      return human(look, { hands: [[37, -79 + near * 16], [0, -78 + far * 14]], props: [drumStick()] }) + group(dhimayDrum(), { x: 14, y: -56 });
    },
  },
  {
    name: 'cymbals', frames: 8, rate: 12.8,
    draw: (f) => {
      const gap = 9 * (1 - Math.max(0, Math.cos((f / 8) * Math.PI * 2)));
      return human(man(3, BROWN_VEST, 1, 3), { hands: [[21 + gap, -72], [19 - gap, -72]], props: [cymbal(), cymbal()] });
    },
  },
  { name: 'ringer', frames: 8, rate: 9, draw: (f) => human(walkers[3], { hands: [[17 - (f < 4 ? f : 8 - f) * 1.5, -112 + (f < 4 ? f : 8 - f) * 5], [8, -60]] }) },
  { name: 'bhotoholder', frames: 1, rate: 1, draw: () => human(man(3, DARK_VEST, 0, 0, { moustache: true }), { hands: [[15, -122], [-14, -121]] }) },
];

/**
 * Every animation: how many frames, how fast, and how to draw one.
 * Frame names become `<name>-<index>` in the atlas.
 */
export const peopleSheets = { people: townspeople, crew };

/** Colours of the loose clothes that blow in the wind, for each look. */
export const outfits = {
  townspeople: walkers.map((look) => ({ scarf: look.vest ?? TOPI[0], hem: look.dress === 'sari' ? look.lower : look.top })),
  pullers: pullers.map((look, i) => ({ scarf: TOPI[(i * 2) % TOPI.length], hem: look.top })),
};
