import { BeatClock } from './BeatClock';
import { Chariot } from './Chariot';
import { Hazards } from './Hazards';
import { RopeTeam } from './RopeTeam';
import { Scoring } from './Scoring';
import { TUNING } from './tuning';
import type { GameEvent, Level, PlayerInput } from './types';

export type SessionState = 'pulling' | 'falling' | 'arrived';

/**
 * One attempt at one level. Knows nothing about drawing, sound or keys:
 * feed it input and time, then read its state and the events it queued.
 */
export class Session {
  readonly chariot: Chariot;
  readonly teams = { left: new RopeTeam(), right: new RopeTeam() };
  readonly scoring: Scoring;
  readonly beat = new BeatClock();
  state: SessionState = 'pulling';

  private readonly hazards: Hazards;
  private events: GameEvent[] = [];
  private sinceHeave = Infinity;
  private carriedTime = 0;
  private wasTired = { left: false, right: false };

  constructor(
    readonly level: Level,
    startingScore = 0,
  ) {
    this.chariot = new Chariot(level.instability);
    this.scoring = new Scoring(startingScore);
    this.hazards = new Hazards(level, (event) => this.handleHazard(event));
  }

  /** Advances by a frame of any length, in fixed physics steps. */
  advance(seconds: number, input: PlayerInput): void {
    // A long pause (a hidden tab, say) must not turn into a burst of physics.
    this.carriedTime += Math.min(seconds, 0.1);
    let heave = input.heave;
    while (this.carriedTime >= TUNING.step) {
      this.carriedTime -= TUNING.step;
      this.step(TUNING.step, input, heave);
      heave = false;
    }
  }

  /** Hands over everything that happened since the last call. */
  drainEvents(): readonly GameEvent[] {
    if (this.events.length === 0) return NO_EVENTS;
    const events = this.events;
    this.events = [];
    return events;
  }

  /** 0 at the start of the level, 1 on arrival. */
  get progress(): number {
    return Math.min(1, this.chariot.distance / this.level.length);
  }

  /** From -1 (a gale to the left) to 1 (a gale to the right). */
  get wind(): number {
    return this.hazards.wind;
  }

  private step(dt: number, input: PlayerInput, heave: boolean): void {
    const stroke = this.beat.step(dt);
    if (stroke) this.events.push({ type: 'beat', big: stroke === 'big' });

    if (this.state === 'falling') return this.keepFalling(dt);
    const playing = this.state === 'pulling';

    this.sinceHeave += dt;
    if (heave && playing) this.heave();

    const { left, right } = this.teams;
    left.step(dt, playing && input.left);
    right.step(dt, playing && input.right);
    if (!playing) return this.rollToRest(dt);

    this.reportTiredTeams();
    const push = this.hazards.step(dt, this.chariot) + right.force - left.force;
    const before = this.chariot.distance;
    this.chariot.step(dt, push);

    this.scoring.travel(this.chariot.distance - before);
    const close = this.scoring.watchLean(dt, this.chariot.lean);
    if (close === 'near-fall') this.events.push({ type: 'near-fall' });
    if (close === 'saved') this.events.push({ type: 'saved', points: TUNING.score.nearFallSaved });

    if (this.chariot.hasFallen) this.fall();
    else if (this.chariot.distance >= this.level.length) this.arrive();
  }

  private heave(): void {
    const { cooldown, heave, perfectHeave, jerk, perfectJerk, staminaCost } = TUNING.drive;
    if (this.sinceHeave < cooldown) return;
    this.sinceHeave = 0;
    const perfect = this.beat.isOnBeat;
    this.chariot.accelerate(perfect ? perfectHeave : heave);
    // The base jumps forward (right), so the spire is left behind (left).
    this.chariot.jolt(perfect ? -perfectJerk : -jerk);
    this.teams.left.spend(staminaCost);
    this.teams.right.spend(staminaCost);
    this.scoring.heave(perfect);
    this.events.push({ type: 'heave', perfect, combo: this.scoring.combo });
  }

  private handleHazard(event: GameEvent): void {
    const { gentlePothole, roughPothole, clearWire, snaggedWire } = TUNING.score;
    if (event.type === 'pothole') this.scoring.award(event.gentle ? gentlePothole : roughPothole);
    if (event.type === 'wire') this.scoring.award(event.clear ? clearWire : snaggedWire);
    if (event.type === 'blessing') {
      this.scoring.blessing();
      this.teams.left.spend(-1);
      this.teams.right.spend(-1);
    }
    this.events.push(event);
  }

  private reportTiredTeams(): void {
    for (const side of ['left', 'right'] as const) {
      const tired = this.teams[side].isTired;
      if (tired && !this.wasTired[side]) this.events.push({ type: 'team-tired', side });
      this.wasTired[side] = tired;
    }
  }

  private fall(): void {
    this.state = 'falling';
    const holdingTeam = this.chariot.lean > 0 ? this.teams.left : this.teams.right;
    this.events.push({ type: 'fallen', cause: this.hazards.explainFall(holdingTeam.isTired) });
  }

  private arrive(): void {
    this.state = 'arrived';
    this.events.push({ type: 'arrived' });
  }

  /** The spire comes down slowly enough to watch, then stops on the ground. */
  private keepFalling(dt: number): void {
    const { chariot } = this;
    const direction = Math.sign(chariot.lean);
    chariot.leanSpeed = direction * Math.min(70, Math.abs(chariot.leanSpeed) + 55 * dt);
    chariot.lean += chariot.leanSpeed * dt;
    chariot.speed *= Math.exp(-3 * dt);
    if (Math.abs(chariot.lean) >= RESTING_LEAN) {
      chariot.lean = direction * RESTING_LEAN;
      chariot.leanSpeed = 0;
    }
  }

  private rollToRest(dt: number): void {
    const { chariot } = this;
    chariot.speed *= Math.exp(-1.6 * dt);
    chariot.distance += chariot.speed * dt;
    chariot.lean *= Math.exp(-2.5 * dt);
    chariot.leanSpeed = 0;
  }
}

/** How far over a fallen spire comes to rest. */
export const RESTING_LEAN = 77;
const NO_EVENTS: readonly GameEvent[] = [];
