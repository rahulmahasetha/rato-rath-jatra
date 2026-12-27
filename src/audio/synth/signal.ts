import { createRandom } from '../../core/math';

export const TAU = Math.PI * 2;

/** Voices need little treble, so they are made at a lower rate to save time and memory. */
export const FULL_RATE = 44100;
export const VOICE_RATE = 24000;

export interface Sound {
  samples: Float32Array<ArrayBuffer>;
  rate: number;
}

export const noiseSource = (seed: number): (() => number) => {
  const random = createRandom(seed);
  return () => random() * 2 - 1;
};

/** Fills a buffer by asking for each sample in turn. */
export function render(seconds: number, rate: number, sampleAt: (time: number, index: number) => number): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.floor(seconds * rate));
  for (let i = 0; i < samples.length; i++) samples[i] = sampleAt(i / rate, i);
  return samples;
}

/** Scales to a peak level and fades the last few milliseconds, so nothing clicks. */
export function finish(samples: Float32Array<ArrayBuffer>, rate: number, peak: number): Sound {
  let loudest = 1e-6;
  for (const sample of samples) loudest = Math.max(loudest, Math.abs(sample));
  const fade = Math.min(samples.length, Math.floor(rate * 0.005));
  for (let i = 0; i < samples.length; i++) {
    const fromEnd = samples.length - i;
    samples[i]! *= (peak / loudest) * Math.min(1, fromEnd / fade);
  }
  return { samples, rate };
}

/** Blends the last `overlap` seconds into the start, so the sound can repeat without a seam. */
export function finishLoop(samples: Float32Array<ArrayBuffer>, rate: number, peak: number, overlap = 1): Sound {
  const blend = Math.floor(rate * overlap);
  const length = samples.length - blend;
  const looped = samples.slice(0, length);
  for (let i = 0; i < blend; i++) {
    const t = i / blend;
    looped[i] = samples[i]! * Math.sqrt(t) + samples[length + i]! * Math.sqrt(1 - t);
  }
  let loudest = 1e-6;
  for (const sample of looped) loudest = Math.max(loudest, Math.abs(sample));
  for (let i = 0; i < looped.length; i++) looped[i]! *= peak / loudest;
  return { samples: looped, rate };
}
