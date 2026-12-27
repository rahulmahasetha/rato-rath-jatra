import { clamp } from '../core/math';

/** How much weather reaches a lamp. */
export type Exposure = 'indoors' | 'window' | 'open';

/** Share of the wind that gets through. */
const DRAUGHT: Record<Exposure, number> = { indoors: 0.08, window: 0.25, open: 1 };
/** An unsheltered lamp goes out somewhere between these levels of wetness. */
const WEAKEST = 0.3;
const HARDIEST = 1.22;
/** For a while after going out, the wick smokes. */
const SMOKE_BAND = 0.14;

export interface FlameState {
  /** 0 is out, 1 is a full flame. */
  size: number;
  /** Lean, in radians. Positive leans right. */
  tilt: number;
  /** How fast it flickers, where 1 is calm air. */
  pace: number;
  isSmoking: boolean;
}

export interface Air {
  wind: number;
  wetness: number;
  time: number;
}

/**
 * How a lamp burns in this weather. Wind bends the flame and hurries its flicker.
 * Rain never reaches window lamps; in the open they sputter, shrink and go out one by one.
 * @param phase different for every lamp, so no two behave alike
 */
export function burn({ wind, wetness, time }: Air, phase: number, exposure: Exposure): FlameState {
  const felt = wind * DRAUGHT[exposure];
  const strength = Math.abs(felt);
  const pace = 1 + strength * 2.6;
  const tilt = felt * 0.95 + Math.sin(time * (3 + strength * 17) + phase) * (0.05 + strength * 0.22);

  const hardiness = (Math.sin(phase * 91.7) + 1) / 2;
  const goesOutAt = WEAKEST + hardiness * (HARDIEST - WEAKEST);
  const soaked = exposure === 'open' ? wetness : 0;
  if (soaked >= goesOutAt) return { size: 0, tilt: 0, pace, isSmoking: soaked < goesOutAt + SMOKE_BAND };

  const struggle = soaked / goesOutAt;
  // A struggling flame drops and leaps back again.
  const sputter = struggle > 0.35 ? (Math.sin(time * 23 + phase * 5) * Math.sin(time * 9.1 + phase) + 1) / 2 : 1;
  const size = (1 - struggle * 0.5) * (1 - struggle * 0.55 * (1 - sputter)) * (1 - strength * 0.16);
  return { size: clamp(size, 0.18, 1), tilt, pace, isSmoking: struggle > 0.75 && sputter < 0.2 };
}
