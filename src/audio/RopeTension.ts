import { lerp, smoothstep } from '../core/math';
import type { LoopName, SoundEngine } from './SoundEngine';

/** A tap on Pull Force is one short stroke, so it is always heard for at least this long. */
const SHORTEST_STROKE = 0.25;
const STROKE_SECONDS = 0.9;
/** A held rope tightens slowly: it takes this long to go from the first fibres to a full groan. */
const SECONDS_TO_TIGHTEN = 1.5;
const FIRST_STRAIN = 0.16;

export interface Pulling {
  /** How tight each rope is while the player pulls it, from 0 to 1. 0 when they do not. */
  left: number;
  right: number;
  /** Whether the Pull Force button is still down. */
  holdsForce: boolean;
}

/**
 * The voice of a thick jute rope at a given strain, from 0 to 1. Fibres stretch softly at first,
 * then the strands creak, and near the limit the whole rope groans. Tighter ropes sound higher.
 */
export function ropeVoice(strain: number): { fibres: number; creak: number; groan: number; rate: number } {
  return {
    fibres: 0.5 * smoothstep(0.01, 0.3, strain) * (1 - 0.5 * smoothstep(0.55, 0.95, strain)),
    creak: 0.85 * smoothstep(0.24, 0.85, strain),
    groan: 0.8 * smoothstep(0.55, 1, strain),
    rate: lerp(0.78, 1.26, strain),
  };
}

/** Plays the ropes while the player pulls, and stops them the moment they let go. */
export class RopeTension {
  private power = 0;
  private strokeAge = Infinity;
  /** How long each rope has been held. */
  private readonly held = [0, 0];

  constructor(private readonly sound: SoundEngine) {}

  /** A stroke of Pull Force. On the beat it is stronger, and stronger still with each one in a row. */
  stroke(perfect: boolean, streak: number): void {
    this.power = perfect ? Math.min(1, 0.72 + streak * 0.06) : 0.5;
    this.strokeAge = 0;
  }

  update(dt: number, { left, right, holdsForce }: Pulling): void {
    this.strokeAge += dt;
    if (!holdsForce && this.strokeAge > SHORTEST_STROKE) this.strokeAge = Infinity;
    // Tightens at once, then eases as the chariot rolls forward.
    const force = this.power * smoothstep(-0.02, 0.07, this.strokeAge) * (1 - smoothstep(0.3, STROKE_SECONDS, this.strokeAge));
    this.play(0, -0.5, Math.max(this.tighten(0, left, dt), force));
    this.play(1, 0.5, Math.max(this.tighten(1, right, dt), force));
  }

  private tighten(side: 0 | 1, tension: number, dt: number): number {
    this.held[side] = tension > 0 ? this.held[side]! + dt : 0;
    return tension * lerp(FIRST_STRAIN, 1, smoothstep(0, SECONDS_TO_TIGHTEN, this.held[side]!));
  }

  release(): void {
    this.strokeAge = Infinity;
    this.held.fill(0);
    this.play(0, -0.5, 0);
    this.play(1, 0.5, 0);
  }

  private play(side: 0 | 1, x: number, strain: number): void {
    const { rate, ...layers } = ropeVoice(strain);
    // The two ropes are never quite in tune.
    for (const layer of ['fibres', 'creak', 'groan'] as const) this.sound.setLoop(`${layer}${side}` satisfies LoopName, layers[layer], x, rate * (side === 0 ? 1 : 0.94));
  }
}
