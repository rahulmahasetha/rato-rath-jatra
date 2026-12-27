import { createRandom } from '../../core/math';
import { finishLoop, FULL_RATE, noiseSource, TAU, type Sound } from './signal';

/** Where and how wide a piece of rope rings when it is struck. */
interface Tone {
  pitch: number;
  damping: number;
  level: number;
}

/** A ringing filter, fed one sample at a time. */
function resonator({ pitch, damping, level }: Tone): (input: number) => number {
  const turn = 2 * damping * Math.cos((TAU * pitch) / FULL_RATE);
  const decay = damping * damping;
  let [last, before, heard, earlier] = [0, 0, 0, 0];
  return (input) => {
    // Taking the difference removes the deep thump and leaves the ring.
    const ring = (input - earlier) * (1 - damping) + turn * last - decay * before;
    earlier = heard;
    heard = input;
    before = last;
    last = ring;
    return ring * level;
  };
}

interface Creaking {
  seconds: number;
  seed: number;
  /** Slips per second at the start and end of one creak. Faster slips are heard as a higher squeak. */
  slips: readonly [slow: number, fast: number];
  /** Shortest and longest creak, in seconds. */
  length: readonly [number, number];
  tones: readonly Tone[];
  /** How much fibre noise is mixed into each slip. */
  rasp: number;
}

/**
 * Twisted strands under load stick to each other, then slip, many times a second.
 * Each slip knocks the rope, and the rope rings. One creak is a run of slips that speeds up as it tightens.
 */
function stickAndSlip({ seconds, seed, slips, length, tones, rasp }: Creaking): Sound {
  const random = createRandom(seed);
  const noise = noiseSource(seed + 1);
  const between = (from: number, to: number) => from + random() * (to - from);
  const samples = new Float32Array(Math.floor((seconds + 0.5) * FULL_RATE));
  const rings = tones.map(resonator);

  let [start, end, from, to, loudness] = [0, 0, 0, 0, 0];
  let [phase, knock] = [0, 0];
  for (let i = 0; i < samples.length; i++) {
    const t = i / FULL_RATE;
    if (t >= end) {
      start = t + between(0.01, 0.07);
      end = start + between(...length);
      from = slips[0] * between(0.8, 1.3);
      to = slips[1] * between(0.75, 1.2);
      // Now and then a strand gives way and the pitch drops instead.
      if (random() < 0.25) [from, to] = [to * 0.85, from];
      loudness = between(0.55, 1);
    }
    const progress = (t - start) / (end - start);
    if (progress > 0) {
      phase += (from + (to - from) * progress * progress) / FULL_RATE;
      if (phase >= 1) {
        // Uneven steps keep it rough, like fibre and not like a string.
        phase -= 1 + (random() - 0.5) * 0.34;
        knock = loudness * Math.sin(Math.PI * progress) ** 0.6 * (0.6 + random() * 0.4);
      }
    }
    knock *= 0.985;
    const strike = knock * (1 - rasp + rasp * noise());
    let value = 0;
    for (const ring of rings) value += ring(strike);
    samples[i] = value;
  }
  return finishLoop(samples, FULL_RATE, 0.85, 0.5);
}

/** Heavy creaks and squeaks of a thick twisted rope. */
export const ropeCreak = (): Sound =>
  stickAndSlip({
    seconds: 5,
    seed: 71,
    slips: [55, 230],
    length: [0.22, 0.6],
    tones: [
      { pitch: 430, damping: 0.988, level: 1 },
      { pitch: 910, damping: 0.984, level: 0.9 },
      { pitch: 1680, damping: 0.975, level: 0.6 },
      { pitch: 2750, damping: 0.96, level: 0.3 },
    ],
    rasp: 0.45,
  });

/** The low groan of a rope near its limit. */
export const ropeGroan = (): Sound =>
  stickAndSlip({
    seconds: 5.5,
    seed: 37,
    slips: [22, 58],
    length: [0.6, 1.2],
    tones: [
      { pitch: 145, damping: 0.9955, level: 1.2 },
      { pitch: 262, damping: 0.994, level: 1 },
      { pitch: 540, damping: 0.986, level: 0.45 },
    ],
    rasp: 0.2,
  });

/** Soft crackle of jute fibres as they begin to stretch. */
export function ropeFibres(): Sound {
  const random = createRandom(19);
  const noise = noiseSource(20);
  const samples = new Float32Array(4 * FULL_RATE);
  const rings = [
    { pitch: 1250, damping: 0.94, level: 1 },
    { pitch: 2300, damping: 0.92, level: 0.7 },
  ].map(resonator);
  let [snap, breath] = [0, 0];
  for (let i = 0; i < samples.length; i++) {
    if (random() < 75 / FULL_RATE) snap = 0.2 + random() ** 3;
    snap *= 0.994;
    breath += 0.06 * (noise() - breath);
    const strike = snap * noise();
    let value = breath * 0.05;
    for (const ring of rings) value += ring(strike);
    samples[i] = value;
  }
  return finishLoop(samples, FULL_RATE, 0.7, 0.5);
}
