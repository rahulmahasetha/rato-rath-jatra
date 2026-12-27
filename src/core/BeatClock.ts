import { TUNING } from './tuning';

/** Keeps time for the dhimay drums. Heaving on the big stroke is stronger and smoother. */
export class BeatClock {
  private time = 0;
  private halfBeats = 0;

  /** Returns 'big' or 'small' on the step a drum stroke falls, otherwise null. */
  step(dt: number): 'big' | 'small' | null {
    this.time += dt;
    const halfBeats = Math.floor((this.time / TUNING.beat.period) * 2);
    if (halfBeats === this.halfBeats) return null;
    this.halfBeats = halfBeats;
    return halfBeats % 2 === 0 ? 'big' : 'small';
  }

  /** 0 on the big stroke, rising to 1 just before the next. */
  get phase(): number {
    return (this.time % TUNING.beat.period) / TUNING.beat.period;
  }

  get isOnBeat(): boolean {
    const sinceStroke = this.time % TUNING.beat.period;
    return Math.min(sinceStroke, TUNING.beat.period - sinceStroke) <= TUNING.beat.window;
  }
}
