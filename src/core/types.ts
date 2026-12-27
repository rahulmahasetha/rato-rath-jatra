export type Side = 'left' | 'right';

/** -1 pushes the spire to the left, 1 to the right. */
export type Direction = -1 | 1;

/** What the player is holding or pressed since the last step. */
export interface PlayerInput {
  left: boolean;
  right: boolean;
  heave: boolean;
}

export const NO_INPUT: PlayerInput = { left: false, right: false, heave: false };

export type HazardKind = 'pothole' | 'wire' | 'corner' | 'shrine';

/** Something fixed to the street at a distance from the start of the level. */
export interface StreetHazard {
  readonly kind: HazardKind;
  readonly at: number;
  /** Corners and shrines stretch along the street; the others are a single point. */
  readonly length?: number;
  readonly direction?: Direction;
}

/** Wind is timed, not placed, so slowing down does not avoid it. */
export interface Gust {
  readonly at: number;
  readonly duration: number;
  readonly direction: Direction;
  readonly force: number;
}

export type Weather = 'clear' | 'cloudy' | 'drizzle' | 'downpour' | 'golden';

export interface Level {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly length: number;
  /** The weather where the level starts and where it ends. In between, one turns slowly into the other. */
  readonly weather: readonly [start: Weather, end: Weather];
  /** Wind between gusts, from 0 (still) to 1 (storm). */
  readonly breeze: number;
  /** How eagerly the spire tips over. */
  readonly instability: number;
  readonly hazards: readonly StreetHazard[];
  readonly gusts: readonly Gust[];
}

export type FallCause = 'wind' | 'pothole' | 'wire' | 'corner' | 'tired' | 'sway';

/** Things the view, the sound and the HUD react to. */
export type GameEvent =
  | { type: 'beat'; big: boolean }
  | { type: 'heave'; perfect: boolean; combo: number }
  | { type: 'gust-warning'; direction: Direction }
  | { type: 'gust-start'; direction: Direction }
  | { type: 'gust-end' }
  | { type: 'hazard-ahead'; hazard: StreetHazard }
  | { type: 'pothole'; speed: number; gentle: boolean }
  | { type: 'wire'; clear: boolean }
  | { type: 'corner'; direction: Direction; entering: boolean }
  | { type: 'blessing'; points: number }
  | { type: 'near-fall' }
  | { type: 'saved'; points: number }
  | { type: 'team-tired'; side: Side }
  | { type: 'fallen'; cause: FallCause }
  | { type: 'arrived' };
