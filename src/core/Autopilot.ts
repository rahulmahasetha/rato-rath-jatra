import type { Session } from './Session';
import type { PlayerInput } from './types';

export interface AutopilotSkill {
  /** Seconds between noticing the lean and acting on it. */
  reaction: number;
  /** Speed it tries to hold, in metres per second. */
  cruise: number;
  /** Lean, in degrees, that it does not bother to correct. */
  tolerance: number;
}

const ATTRACT: AutopilotSkill = { reaction: 0.16, cruise: 1.5, tolerance: 2 };

/** Plays by itself: moves the chariot behind the menu, and checks in tests that levels can be won. */
export class Autopilot {
  private memory: { time: number; urge: number }[] = [];
  private time = 0;

  constructor(private readonly skill: AutopilotSkill = ATTRACT) {}

  play(session: Session, dt: number): PlayerInput {
    const { chariot, beat } = session;
    this.time += dt;
    this.memory.push({ time: this.time, urge: chariot.lean + chariot.leanSpeed * 0.75 });
    while (this.memory.length > 1 && this.memory[1]!.time <= this.time - this.skill.reaction) this.memory.shift();

    const urge = this.memory[0]!.urge;
    return {
      left: urge > this.skill.tolerance,
      right: urge < -this.skill.tolerance,
      heave: beat.isOnBeat && chariot.speed < this.skill.cruise && Math.abs(chariot.lean) < 8,
    };
  }
}
