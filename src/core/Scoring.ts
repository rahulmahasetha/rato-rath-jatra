import { TUNING } from './tuning';

export interface ScoreSummary {
  score: number;
  saves: number;
  blessings: number;
  bestCombo: number;
}

/** Points for distance, rhythm, brave saves and standing straight. */
export class Scoring {
  private points: number;
  private steadyTime = 0;
  private inDanger = false;
  combo = 0;
  bestCombo = 0;
  saves = 0;
  blessings = 0;

  constructor(startingScore = 0) {
    this.points = startingScore;
  }

  get score(): number {
    return Math.floor(this.points);
  }

  get multiplier(): number {
    const { steadyStep, maxMultiplier } = TUNING.score;
    return Math.min(maxMultiplier, 1 + Math.floor(this.steadyTime / steadyStep));
  }

  travel(metres: number): void {
    this.points += metres * TUNING.score.perMetre * this.multiplier;
  }

  heave(perfect: boolean): void {
    this.combo = perfect ? this.combo + 1 : 0;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (perfect) this.points += TUNING.score.perfectHeave * Math.min(this.combo, 5);
  }

  blessing(): void {
    this.blessings++;
    this.award(TUNING.score.blessing);
  }

  /** Adds points, or takes them away for a penalty. The score never drops below zero. */
  award(points: number): void {
    this.points = Math.max(0, this.points + points);
  }

  /** Follows the lean and reports when the chariot comes close to falling, or is saved. */
  watchLean(dt: number, lean: number): 'near-fall' | 'saved' | null {
    const angle = Math.abs(lean);
    this.steadyTime = angle <= TUNING.lean.safe ? this.steadyTime + dt : angle >= TUNING.lean.danger ? 0 : this.steadyTime;

    if (!this.inDanger && angle >= TUNING.lean.danger) {
      this.inDanger = true;
      return 'near-fall';
    }
    if (this.inDanger && angle <= TUNING.lean.safe) {
      this.inDanger = false;
      this.saves++;
      this.points += TUNING.score.nearFallSaved;
      return 'saved';
    }
    return null;
  }

  get summary(): ScoreSummary {
    return { score: this.score, saves: this.saves, blessings: this.blessings, bestCombo: this.bestCombo };
  }
}
