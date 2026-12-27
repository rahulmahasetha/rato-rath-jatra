import { applause, bell, conch, crash, creak, cymbal, drum, footstep, twang } from './instruments';
import { birdCall, rainLoop, thunder, waterLoop, windLoop } from './nature';
import { ropeCreak, ropeFibres, ropeGroan } from './rope';
import { finish, FULL_RATE, noiseSource, render, type Sound } from './signal';
import { chantLoop, heaveCall, murmurLoop, shout, vendorCall } from './voices';

/** How to make every sound in the game. Nothing is downloaded. */
const RECIPES = {
  templeBell: () => bell(196, 5.5, 1),
  handBell: () => bell(1180, 1.1, 1.3),
  roofBell: () => bell(2150, 1.3, 0.8),
  drumBig: () => drum(170, 78, 0.34, 1),
  drumSmall: () => drum(360, 235, 0.16, 1.6),
  cymbal,
  conch,
  footstep0: () => footstep(17),
  footstep1: () => footstep(34),
  footstep2: () => footstep(51),
  creak,
  ropeFibres,
  ropeCreak,
  ropeGroan,
  applause,
  hammer: () => bell(1640, 0.32, 0.5),
  vendor: vendorCall,
  crash,
  twang,
  bird0: () => birdCall(3),
  bird1: () => birdCall(8),
  bird2: () => birdCall(21),
  thunder,
  heave: heaveCall,
  cheer: () => shout('e', 'a', 1.3, 0.12, 70),
  gasp: () => shout('o', 'u', 0.8, 0.25, 90),
  wail: () => shout('a', 'o', 1.5, -0.3, 110),
  murmur0: () => murmurLoop(7, 7),
  murmur1: () => murmurLoop(8, 14),
  rain: rainLoop,
  wind: windLoop,
  water: waterLoop,
  chant: chantLoop,
  echoLeft: () => courtyardEcho(3),
  echoRight: () => courtyardEcho(8),
} satisfies Record<string, () => Sound>;

export type SoundName = keyof typeof RECIPES;
export type SoundLibrary = Record<SoundName, Sound>;

/** The echo of a brick courtyard, used to place sounds in a real space. */
function courtyardEcho(seed: number): Sound {
  const noise = noiseSource(seed);
  let low = 0;
  const samples = render(2.2, FULL_RATE, (t) => {
    low += (0.6 * Math.exp(-t * 1.5) + 0.05) * (noise() - low);
    return t < 0.012 ? 0 : low * Math.exp(-t * 2.8);
  });
  for (const [at, level] of [[0.031, 0.5], [0.047, 0.4], [0.071, 0.32], [0.11, 0.22]] as const) samples[Math.floor(at * FULL_RATE)]! += level;
  return finish(samples, FULL_RATE, 0.6);
}

export function makeLibrary(): SoundLibrary {
  return Object.fromEntries(Object.entries(RECIPES).map(([name, make]) => [name, make()])) as SoundLibrary;
}
