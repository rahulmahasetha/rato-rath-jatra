import type { Level } from './types';

/** The real procession route through Patan, one level for each stretch. */
export const LEVELS: readonly Level[] = [
  {
    id: 'pulchowk',
    from: 'Pulchowk',
    to: 'Gabahal',
    length: 130,
    weather: ['clear', 'clear'],
    breeze: 0.12,
    instability: 0.8,
    hazards: [
      { kind: 'pothole', at: 38 },
      { kind: 'shrine', at: 56, length: 9 },
      { kind: 'pothole', at: 82 },
      { kind: 'pothole', at: 108 },
    ],
    gusts: [{ at: 26, duration: 1.8, direction: 1, force: 9 }],
  },
  {
    id: 'gabahal',
    from: 'Gabahal',
    to: 'Sundhara',
    length: 160,
    weather: ['clear', 'cloudy'],
    breeze: 0.2,
    instability: 1,
    hazards: [
      { kind: 'wire', at: 26 },
      { kind: 'pothole', at: 44 },
      { kind: 'wire', at: 64 },
      { kind: 'shrine', at: 78, length: 10 },
      { kind: 'pothole', at: 100 },
      { kind: 'wire', at: 118 },
      { kind: 'pothole', at: 138 },
    ],
    gusts: [
      { at: 16, duration: 1.8, direction: -1, force: 11 },
      { at: 38, duration: 2, direction: 1, force: 12 },
    ],
  },
  {
    id: 'sundhara',
    from: 'Sundhara',
    to: 'Lagankhel',
    length: 180,
    weather: ['drizzle', 'downpour'],
    breeze: 0.3,
    instability: 1.15,
    hazards: [
      { kind: 'pothole', at: 28 },
      { kind: 'wire', at: 52 },
      { kind: 'shrine', at: 70, length: 10 },
      { kind: 'pothole', at: 96 },
      { kind: 'pothole', at: 112 },
      { kind: 'wire', at: 134 },
      { kind: 'pothole', at: 158 },
    ],
    gusts: [
      { at: 8, duration: 2, direction: 1, force: 13 },
      { at: 19, duration: 2.2, direction: -1, force: 14 },
      { at: 31, duration: 2, direction: 1, force: 15 },
      { at: 43, duration: 2.4, direction: 1, force: 14 },
      { at: 56, duration: 2, direction: -1, force: 15 },
      { at: 69, duration: 2.2, direction: 1, force: 15 },
    ],
  },
  {
    id: 'lagankhel',
    from: 'Lagankhel',
    to: 'Jawalakhel',
    length: 200,
    weather: ['clear', 'golden'],
    breeze: 0.18,
    instability: 1.3,
    hazards: [
      { kind: 'corner', at: 24, length: 11, direction: 1 },
      { kind: 'pothole', at: 48 },
      { kind: 'wire', at: 64 },
      { kind: 'corner', at: 80, length: 12, direction: -1 },
      { kind: 'shrine', at: 102, length: 10 },
      { kind: 'pothole', at: 124 },
      { kind: 'corner', at: 138, length: 12, direction: 1 },
      { kind: 'wire', at: 162 },
      { kind: 'pothole', at: 180 },
    ],
    gusts: [
      { at: 17, duration: 2, direction: -1, force: 13 },
      { at: 36, duration: 2.2, direction: 1, force: 14 },
      { at: 58, duration: 2, direction: -1, force: 15 },
      { at: 76, duration: 2.2, direction: 1, force: 14 },
    ],
  },
];

/** Every stop on the route, for the progress line. */
export const STOPS: readonly string[] = [...LEVELS.map((level) => level.from), LEVELS[LEVELS.length - 1]!.to];

/** Length of the whole journey, in metres. */
export const JOURNEY_LENGTH = LEVELS.reduce((total, level) => total + level.length, 0);

/** Metres travelled before a level begins. */
export const distanceBefore = (levelIndex: number): number => LEVELS.slice(0, levelIndex).reduce((total, level) => total + level.length, 0);
