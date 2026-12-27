import { createRandom } from '../../core/math';
import { finish, finishLoop, FULL_RATE, noiseSource, render, TAU, type Sound } from './signal';

/** A short phrase of two to five chirps. */
export function birdCall(seed: number): Sound {
  const random = createRandom(seed);
  const count = 2 + Math.floor(random() * 4);
  const samples = new Float32Array(Math.floor((0.13 * count + 0.1) * FULL_RATE));
  const length = Math.floor(0.075 * FULL_RATE);
  for (let chirp = 0; chirp < count; chirp++) {
    const pitch = 2900 + random() * 1900;
    const slide = (random() - 0.4) * 1800;
    const start = Math.floor(chirp * 0.13 * FULL_RATE);
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      phase += (TAU * (pitch + slide * t + 220 * Math.sin(t * 40))) / FULL_RATE;
      samples[start + i]! += Math.sin(phase) * Math.sin(Math.PI * t);
    }
  }
  return finish(samples, FULL_RATE, 0.6);
}

/** Adds many short decaying notes at random places: raindrops and bubbles. */
function sprinkle(samples: Float32Array, count: number, seed: number, note: (random: () => number) => { pitch: number; level: number; seconds: number; rise: number }): void {
  const random = createRandom(seed);
  for (let n = 0; n < count; n++) {
    const { pitch, level, seconds, rise } = note(random);
    const length = Math.floor(seconds * FULL_RATE);
    const start = Math.floor(random() * (samples.length - length));
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      phase += (TAU * pitch * (1 + rise * t)) / FULL_RATE;
      samples[start + i]! += level * Math.sin(phase) * (rise ? Math.sin(Math.PI * t) : Math.exp(-t * 8));
    }
  }
}

export function rainLoop(): Sound {
  const noise = noiseSource(77);
  let low = 0;
  const samples = render(6, FULL_RATE, () => {
    const hiss = noise();
    low += 0.25 * (hiss - low);
    return (hiss - low) * 0.16;
  });
  sprinkle(samples, 520, 78, (random) => ({ pitch: 900 + random() * 3600, level: 0.1 + random() ** 2 * 0.6, seconds: 0.016, rise: 0 }));
  return finishLoop(samples, FULL_RATE, 0.8);
}

export function waterLoop(): Sound {
  const noise = noiseSource(91);
  let low = 0;
  let lower = 0;
  const samples = render(6, FULL_RATE, (t) => {
    low += 0.22 * (noise() - low);
    lower += 0.03 * (low - lower);
    return (low - lower) * (0.35 + 0.1 * Math.sin(t * 9));
  });
  sprinkle(samples, 300, 92, (random) => ({ pitch: 350 + random() * 900, level: 0.1 + random() * 0.35, seconds: 0.04 + random() * 0.1, rise: 0.5 }));
  return finishLoop(samples, FULL_RATE, 0.8);
}

export function windLoop(): Sound {
  const noise = noiseSource(9);
  let low = 0;
  return finishLoop(render(7, FULL_RATE, () => (low += 0.2 * (noise() - low))), FULL_RATE, 0.8);
}

export function thunder(): Sound {
  const noise = noiseSource(13);
  let low = 0;
  let smooth = 0;
  const samples = render(5, FULL_RATE, (t) => {
    low += (0.16 * Math.exp(-t * 1.6) + 0.006) * (noise() - low);
    smooth += 0.3 * (low - smooth);
    const rolls = Math.exp(-t * 1.1) + 0.5 * Math.exp(-((t - 1.3) ** 2) * 6);
    return smooth * rolls * Math.min(1, t * 30) * (1 + 3 * t);
  });
  return finish(samples, FULL_RATE, 0.9);
}
