import { smoothstep } from '../core/math';
import type { LoopName } from '../audio/SoundEngine';

/** The lasting sounds of the town. The ropes belong to the player and have their own: see `RopeTension`. */
type TownLoop = Extract<LoopName, 'murmur0' | 'murmur1' | 'chant' | 'water' | 'wind' | 'rain'>;

/** Everything that may be heard as a lasting sound, as the player sees it right now. */
export interface Scene {
  /** How strongly people are talking, from 0 to 1. See `Gathering`. */
  gathering: number;
  /** How busy this part of the town sounds. */
  crowd: number;
  /** How close the chariot is to a chanting priest, and to a water spout. 0 is out of earshot. */
  ritual: number;
  water: number;
  /** From 0 (still) to 1 (a full gust). */
  wind: number;
  rain: number;
}

/** Wind below this only moves the flags. */
const GUST = 0.45;
/** The first drops fall without a sound. */
const AUDIBLE_RAIN = 0.1;

/**
 * How loud each lasting sound should be. All of them are silent unless something causes them,
 * and the crowd lowers its voice during a ritual, so they do not pile up.
 */
export function soundscape({ gathering, crowd, ritual, water, wind, rain }: Scene): Record<TownLoop, number> {
  const chant = ritual * 0.42;
  const murmur = crowd * gathering * (1 - ritual * 0.65);
  return {
    murmur0: murmur,
    murmur1: murmur,
    chant,
    water: water * 0.55,
    wind: smoothstep(GUST, 0.95, wind) * 0.8,
    rain: Math.max(0, rain - AUDIBLE_RAIN) * 0.8,
  };
}

const GROUP = 4;
const WAVE_SECONDS = 5;
const HUSH_SECONDS = 7;

/** Turns people joining the crowd into waves of talk: a group gathers, murmurs, then falls quiet to watch. */
export class Gathering {
  private waiting = 0;
  /** Seconds since the last wave began. */
  private age = Infinity;

  /** @returns how strongly people are talking, from 0 to 1 */
  update(dt: number, newcomers: number, isRitual: boolean): number {
    this.age += dt;
    // People who came alone long ago are no longer news.
    this.waiting = Math.max(0, this.waiting - dt * 0.3) + newcomers;
    if (this.waiting >= GROUP && this.age > WAVE_SECONDS + HUSH_SECONDS && !isRitual) this.age = this.waiting = 0;
    return smoothstep(0, 1.2, this.age) * (1 - smoothstep(WAVE_SECONDS - 2, WAVE_SECONDS, this.age));
  }
}

export const isGust = (wind: number): boolean => wind > GUST;
