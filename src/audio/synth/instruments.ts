import { createRandom } from '../../core/math';
import { finish, FULL_RATE, noiseSource, render, TAU, type Sound } from './signal';

/** [pitch ratio, loudness, how long it rings, brightness-dependent] for a cast bell. */
const BELL_PARTIALS: readonly (readonly [number, number, number, boolean])[] = [
  [0.5, 0.5, 1, false],
  [1, 1, 0.8, false],
  [1.19, 0.6, 0.6, false],
  [1.5, 0.3, 0.5, false],
  [2, 0.7, 0.42, false],
  [2.52, 0.35, 0.3, true],
  [3.01, 0.3, 0.22, true],
  [4.17, 0.28, 0.15, true],
  [5.43, 0.2, 0.1, true],
];

export function bell(pitch: number, seconds: number, brightness: number): Sound {
  const noise = noiseSource(7);
  const samples = render(seconds, FULL_RATE, (t) => (t < 0.012 ? noise() * (1 - t / 0.012) * Math.min(1, t * 1000) : 0));
  for (const [ratio, loudness, ring, bright] of BELL_PARTIALS) {
    const level = loudness * (bright ? brightness : 1);
    const decay = 5 / (seconds * ring);
    for (let i = 0; i < samples.length; i++) {
      const t = i / FULL_RATE;
      // Two close pitches beat against each other, as in a real bell.
      const tone = Math.sin(TAU * pitch * ratio * t) + 0.5 * Math.sin(TAU * (pitch * ratio + 0.7) * t);
      samples[i]! += level * Math.exp(-t * decay) * tone;
    }
  }
  return finish(samples, FULL_RATE, 0.9);
}

export function drum(startPitch: number, endPitch: number, ring: number, slap: number): Sound {
  const noise = noiseSource(11);
  let phase = 0;
  const samples = render(ring * 3, FULL_RATE, (t) => {
    phase += (TAU * (endPitch + (startPitch - endPitch) * Math.exp(-t * 28))) / FULL_RATE;
    const skin = Math.sin(phase) * Math.exp((-t / ring) * 2.4) + 0.35 * Math.sin(phase * 1.59) * Math.exp((-t / ring) * 5);
    return skin + slap * 0.5 * noise() * Math.exp(-t * 90);
  });
  return finish(samples, FULL_RATE, 0.95);
}

export function cymbal(): Sound {
  const noise = noiseSource(23);
  const pitches = [2310, 3170, 4021, 5333, 6710, 8203];
  let low = 0;
  const samples = render(1.1, FULL_RATE, (t, i) => {
    const hiss = noise();
    low += 0.4 * (hiss - low);
    let value = (hiss - low) * 0.9;
    for (const pitch of pitches) value += 0.22 * Math.sin(TAU * pitch * t + 2 * Math.sin(TAU * pitch * 0.37 * t));
    return value * Math.exp(-t * 5.5) * Math.min(1, i / 60);
  });
  return finish(samples, FULL_RATE, 0.8);
}

/** A conch shell (shankha): one breath that slides up to its note and swells. */
export function conch(): Sound {
  const harmonics = [1, 0.62, 0.42, 0.26, 0.15, 0.09, 0.05];
  const noise = noiseSource(5);
  let phase = 0;
  let breath = 0;
  const samples = render(4, FULL_RATE, (t) => {
    const vibrato = t > 0.6 ? 2.6 * Math.sin(TAU * 5 * t) : 0;
    const droop = t > 3.4 ? (t - 3.4) * 60 : 0;
    phase += (TAU * (232 + 78 * (1 - Math.exp(-t * 7)) + vibrato - droop)) / FULL_RATE;
    const swell = Math.min(1, t * 2.2);
    let value = 0;
    harmonics.forEach((level, h) => (value += level * swell ** (h * 0.6) * Math.sin(phase * (h + 1))));
    breath += 0.15 * (noise() - breath);
    return (value + breath * 0.5) * Math.min(1, t * 6) * Math.min(1, (4 - t) * 2.2);
  });
  return finish(samples, FULL_RATE, 0.85);
}

export function footstep(seed: number): Sound {
  const noise = noiseSource(seed);
  const weight = 0.8 + createRandom(seed)() * 0.4;
  let scuff = 0;
  const samples = render(0.22, FULL_RATE, (t) => {
    scuff += 0.32 * (noise() - scuff);
    const heel = scuff * Math.exp(-t * 55) * 1.2 + Math.sin(TAU * (95 * weight - 120 * t) * t) * Math.exp(-t * 30);
    const toe = t > 0.06 ? scuff * 0.5 * Math.exp(-(t - 0.06) * 50) : 0;
    return heel + toe;
  });
  return finish(samples, FULL_RATE, 0.8);
}

/** Old timber complaining: irregular clicks ringing through three wooden tones. */
export function creak(): Sound {
  const random = createRandom(41);
  const tones = [390, 870, 1640].map((pitch) => ({ pitch, last: 0, before: 0 }));
  const damping = 0.985;
  let phase = 0;
  const samples = render(1, FULL_RATE, (t) => {
    phase += (34 + 46 * Math.sin(t * Math.PI) + random() * 14) / FULL_RATE;
    let click = 0;
    if (phase >= 1) {
      phase -= 1;
      click = 0.6 + random() * 0.4;
    }
    let value = 0;
    for (const tone of tones) {
      const ring = click + 2 * damping * Math.cos((TAU * tone.pitch * (1 + t * 0.12)) / FULL_RATE) * tone.last - damping * damping * tone.before;
      tone.before = tone.last;
      tone.last = ring;
      value += ring;
    }
    return value * Math.sin(Math.PI * t);
  });
  return finish(samples, FULL_RATE, 0.7);
}

/** The spire hitting the street: a deep thud, splintering wood and falling leaves. */
export function crash(): Sound {
  const noise = noiseSource(61);
  const random = createRandom(62);
  const snaps = Array.from({ length: 26 }, () => ({ at: random() ** 2 * 1.3, level: 0.2 + random() * 0.6 }));
  let low = 0;
  let rustle = 0;
  const samples = render(2.6, FULL_RATE, (t) => {
    const hiss = noise();
    low += 0.02 * (hiss - low);
    rustle += 0.35 * (hiss - rustle);
    let value = Math.sin(TAU * (62 - 14 * t) * t) * Math.exp(-t * 4) + low * 6 * Math.exp(-t * 3) + (hiss - rustle) * 0.14 * Math.exp(-t * 1.6);
    for (const { at, level } of snaps) if (t > at && t < at + 0.05) value += level * hiss * Math.exp(-(t - at) * 90);
    return value;
  });
  return finish(samples, FULL_RATE, 0.95);
}

export function twang(): Sound {
  const samples = render(0.9, FULL_RATE, (t) => Math.sin(TAU * (210 + 160 * Math.exp(-t * 14)) * t + 3 * Math.sin(TAU * 47 * t)) * Math.exp(-t * 6) * Math.min(1, t * 400));
  return finish(samples, FULL_RATE, 0.6);
}

/** A crowd clapping: many hands, each keeping its own time. */
export function applause(): Sound {
  const random = createRandom(88);
  const noise = noiseSource(89);
  const SECONDS = 4.5;
  const samples = new Float32Array(SECONDS * FULL_RATE);
  for (let person = 0; person < 26; person++) {
    const gap = 0.2 + random() * 0.09;
    const level = 0.3 + random() * 0.7;
    // Small hands clap higher.
    const color = 0.12 + random() * 0.16;
    for (let t = random() * 0.7; t < SECONDS - 0.1; t += gap * (0.92 + random() * 0.16)) {
      const swell = Math.min(1, t / 0.6) * Math.min(1, (SECONDS - t) / 1.6);
      let [soft, low, lower] = [0, 0, 0];
      const start = Math.floor(t * FULL_RATE);
      for (let i = 0; i < 900; i++) {
        soft += color * 1.6 * (noise() - soft);
        low += color * 1.6 * (soft - low);
        lower += 0.07 * (low - lower);
        samples[start + i]! += (low - lower) * level * swell * Math.exp(-i / 150);
      }
    }
  }
  return finish(samples, FULL_RATE, 0.8);
}
