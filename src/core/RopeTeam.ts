import { approach, clamp, lerp, smoothstep } from './math';
import { TUNING } from './tuning';

/** The people holding one rope. They pull hard when asked, tire, and recover when let go. */
export class RopeTeam {
  stamina = 1;
  /** 0 = rope slack, 1 = everyone leaning on it. */
  tension = 0;

  step(dt: number, pulling: boolean): void {
    const { response, drain, recover } = TUNING.rope;
    this.tension += ((pulling ? 1 : 0) - this.tension) * approach(dt, response);
    this.spend(pulling ? drain * dt : -recover * dt);
  }

  /** Uses up stamina; a negative amount gives it back. */
  spend(amount: number): void {
    this.stamina = clamp(this.stamina - amount, 0, 1);
  }

  get force(): number {
    const { strength, tiredStrength, tiredBelow } = TUNING.rope;
    return this.tension * strength * lerp(tiredStrength, 1, smoothstep(0, tiredBelow, this.stamina));
  }

  get isTired(): boolean {
    return this.stamina < TUNING.rope.tiredBelow / 2;
  }
}
