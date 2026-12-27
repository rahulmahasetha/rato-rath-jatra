import { createRandom } from '../../core/math';
import { finish, finishLoop, VOICE_RATE, type Sound } from './signal';

/** Mouth shapes, as the three resonances (in hertz) that make each vowel. */
const VOWELS = {
  a: [730, 1090, 2440],
  e: [480, 1850, 2550],
  i: [290, 2200, 2950],
  o: [480, 850, 2400],
  u: [310, 870, 2240],
  m: [250, 1000, 2100],
} as const;

type Vowel = keyof typeof VOWELS;

interface Syllable {
  at: number;
  seconds: number;
  pitch: number;
  vowel: Vowel;
  /** The vowel it glides into. */
  into?: Vowel;
  /** Pitch change over the syllable, as a share of the pitch. */
  slide?: number;
  level?: number;
  /** Starts with a breath, as in "hu". */
  breathy?: boolean;
}

const RESONANCE_WIDTH = [70, 100, 160];
const RESONANCE_LEVEL = [1, -1.15, 0.75];

/** Sings syllables into a buffer: throat pulses shaped by three moving resonances. */
function sing(samples: Float32Array, syllables: readonly Syllable[], seed: number, mouth = 1): void {
  const random = createRandom(seed);
  const last = [0, 0, 0];
  const before = [0, 0, 0];
  const feedback = [0, 0, 0];
  const decay = RESONANCE_WIDTH.map((width) => Math.exp((-Math.PI * width) / VOICE_RATE));
  let phase = 0;
  let wobble = 0;

  for (const { at, seconds, pitch, vowel, into, slide = 0, level = 1, breathy = false } of syllables) {
    const from = VOWELS[vowel];
    const to = VOWELS[into ?? vowel];
    const start = Math.floor(at * VOICE_RATE);
    const length = Math.min(Math.floor(seconds * VOICE_RATE), samples.length - start);

    for (let i = 0; i < length; i++) {
      const t = i / length;
      if (i % 32 === 0) {
        const glide = into ? 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t * 1.5)) : 0;
        wobble = (random() - 0.5) * 0.012;
        for (let k = 0; k < 3; k++) {
          const resonance = (from[k]! + (to[k]! - from[k]!) * glide) * mouth;
          feedback[k] = 2 * decay[k]! * Math.cos((2 * Math.PI * resonance) / VOICE_RATE);
        }
      }
      phase += (pitch * (1 + slide * t + wobble + 0.008 * Math.sin(33 * t * seconds))) / VOICE_RATE;
      if (phase >= 1) phase -= 1;
      const throat = (phase < 0.55 ? Math.sin((Math.PI * phase) / 0.55) ** 2 : 0) - 0.37;
      const breath = (random() - 0.5) * (breathy && i < VOICE_RATE * 0.05 ? 1.4 : 0.07);

      let value = 0;
      for (let k = 0; k < 3; k++) {
        const ring = (throat + breath) * (1 - decay[k]!) * 2 + feedback[k]! * last[k]! - decay[k]! ** 2 * before[k]!;
        before[k] = last[k]!;
        last[k] = ring;
        value += ring * RESONANCE_LEVEL[k]!;
      }
      const envelope = Math.min(1, i / (VOICE_RATE * 0.025), (length - i) / (VOICE_RATE * 0.05));
      samples[start + i]! += value * level * envelope;
    }
  }
}

const emptyBuffer = (seconds: number) => new Float32Array(Math.floor(seconds * VOICE_RATE));

/** A few people talking at once: a wordless "huwa-huwa". */
export function murmurLoop(seconds: number, seed: number): Sound {
  const random = createRandom(seed);
  const samples = emptyBuffer(seconds + 1);
  for (let person = 0; person < 5; person++) {
    const isLow = random() < 0.5;
    const pitch = isLow ? 100 + random() * 50 : 185 + random() * 70;
    const syllables: Syllable[] = [];
    let t = random() * 0.8;
    while (t < seconds + 0.6) {
      const words = 1 + Math.floor(random() * 4);
      for (let word = 0; word < words; word++) {
        const length = 0.2 + random() * 0.1;
        syllables.push({ at: t, seconds: length, vowel: 'u', into: random() < 0.75 ? 'a' : 'o', pitch: pitch * (0.92 + random() * 0.2), slide: -0.08, level: 0.5 + random() * 0.5, breathy: true });
        t += length + 0.03;
      }
      t += 0.15 + random() * 0.9;
    }
    sing(samples, syllables, seed * 31 + person, isLow ? 1 : 1.15);
  }
  return finishLoop(samples, VOICE_RATE, 0.7);
}

/** One long shout from a small crowd. */
export function shout(from: Vowel, to: Vowel, seconds: number, slide: number, seed: number): Sound {
  const random = createRandom(seed);
  const samples = emptyBuffer(seconds + 0.35);
  for (let person = 0; person < 10; person++) {
    const isLow = person % 2 === 0;
    const pitch = (isLow ? 150 : 280) * (0.85 + random() * 0.4);
    sing(samples, [{ at: random() * 0.18, seconds: seconds * (0.75 + random() * 0.3), vowel: from, into: to, pitch, slide, breathy: true }], seed + person, isLow ? 1 : 1.15);
  }
  return finish(samples, VOICE_RATE, 0.8);
}

/** One market trader calling out twice. No real words. */
export function vendorCall(): Sound {
  const samples = emptyBuffer(1.7);
  const syllables: Syllable[] = [
    { at: 0.02, seconds: 0.2, vowel: 'a', pitch: 205 },
    { at: 0.24, seconds: 0.5, vowel: 'e', into: 'i', pitch: 245, slide: 0.1 },
    { at: 0.86, seconds: 0.2, vowel: 'a', pitch: 200, level: 0.8 },
    { at: 1.08, seconds: 0.42, vowel: 'o', pitch: 220, slide: -0.18, level: 0.8 },
  ];
  sing(samples, syllables, 41, 1.05);
  return finish(samples, VOICE_RATE, 0.7);
}

/** The pulling team's call: a short "hai", then a long "se". */
export function heaveCall(): Sound {
  const samples = emptyBuffer(1.1);
  for (let person = 0; person < 7; person++) {
    sing(
      samples,
      [
        { at: 0.02 * person, seconds: 0.22, vowel: 'a', into: 'i', pitch: 125 + person * 14, breathy: true },
        { at: 0.3 + 0.016 * person, seconds: 0.55, vowel: 'e', into: 'a', pitch: 150 + person * 15, slide: -0.2, level: 1.2 },
      ],
      60 + person,
    );
  }
  return finish(samples, VOICE_RATE, 0.8);
}

/** "Om", then chant-like syllables on three notes. It is wordless: not a real mantra. */
export function chantLoop(): Sound {
  const PITCH = 112;
  const NOTES = [1, 1, 0.891, 1, 1.122, 1, 0.891, 1];
  const SOUNDS: readonly Vowel[] = ['a', 'a', 'i', 'u', 'a', 'e', 'o', 'a', 'i', 'a'];
  const random = createRandom(5);
  const syllables: Syllable[] = [
    { at: 0.1, seconds: 1.9, vowel: 'o', into: 'u', pitch: PITCH },
    { at: 1.95, seconds: 1.5, vowel: 'm', pitch: PITCH, level: 0.8 },
  ];
  let t = 3.7;
  for (let verse = 0; verse < 4; verse++) {
    NOTES.forEach((note, i) => {
      const isLong = i % 4 === 3;
      const seconds = isLong ? 0.62 : 0.27;
      syllables.push({ at: t, seconds, vowel: SOUNDS[Math.floor(random() * SOUNDS.length)]!, into: isLong || i % 3 === 2 ? 'm' : undefined, pitch: PITCH * note, level: 0.9 });
      t += seconds + 0.015;
    });
    t += 0.35;
  }
  const samples = emptyBuffer(t + 0.4);
  sing(samples, syllables, 5);
  sing(samples, syllables.map((s) => ({ ...s, at: s.at + 0.018, pitch: s.pitch * 1.006, level: (s.level ?? 1) * 0.6 })), 14);
  return finish(samples, VOICE_RATE, 0.7);
}
