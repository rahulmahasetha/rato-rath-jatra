import { approach, lerp, smoothstep } from './math';
import { TUNING } from './tuning';
import type { Chariot } from './Chariot';
import type { Direction, FallCause, GameEvent, Level, StreetHazard } from './types';

type Emit = (event: GameEvent) => void;

/** Reads the level's wind and street hazards and turns them into forces and knocks. */
export class Hazards {
  /** The last thing that shook the chariot, so a fall can be explained. */
  lastTrouble: { cause: FallCause; time: number } | null = null;
  /** The wind everyone sees and feels: -1 is a gale to the left, 1 to the right. It never jumps. */
  wind: number;

  private time = 0;
  private nextGust = 0;
  private gustState: 'waiting' | 'warned' | 'blowing' = 'waiting';
  private breezeDirection: Direction = 1;
  private nextHazard = 0;
  private nextWarning = 0;
  private corner: StreetHazard | null = null;
  private shrine: { zone: StreetHazard; steady: boolean } | null = null;

  constructor(
    private readonly level: Level,
    private readonly emit: Emit,
  ) {
    this.wind = level.breeze;
  }

  /** Advances one step and returns the force on the spire. */
  step(dt: number, chariot: Chariot): number {
    this.time += dt;
    this.warnAhead(chariot.distance);
    this.reachHazards(chariot);
    this.watchShrine(chariot);
    return this.blow(dt) + this.cornerForce(chariot);
  }

  /** True once, when the chariot leaves a shrine it passed without wobbling. */
  private watchShrine(chariot: Chariot): void {
    if (!this.shrine) return;
    if (Math.abs(chariot.lean) > TUNING.lean.safe) this.shrine.steady = false;
    if (chariot.distance < endOf(this.shrine.zone)) return;
    if (this.shrine.steady) this.emit({ type: 'blessing', points: TUNING.score.blessing });
    this.shrine = null;
  }

  private warnAhead(distance: number): void {
    const hazard = this.level.hazards[this.nextWarning];
    if (hazard && distance >= hazard.at - TUNING.hazards.lookAhead) {
      this.nextWarning++;
      this.emit({ type: 'hazard-ahead', hazard });
    }
  }

  private reachHazards(chariot: Chariot): void {
    const hazard = this.level.hazards[this.nextHazard];
    if (!hazard || chariot.distance < hazard.at) return;
    this.nextHazard++;

    switch (hazard.kind) {
      case 'pothole': {
        const { potholeJolt, potholeJoltPerSpeed, gentleSpeed } = TUNING.hazards;
        chariot.jolt(potholeJolt + potholeJoltPerSpeed * chariot.speed);
        this.blame('pothole');
        this.emit({ type: 'pothole', speed: chariot.speed, gentle: chariot.speed <= gentleSpeed });
        break;
      }
      case 'wire': {
        const clear = Math.abs(chariot.lean) <= TUNING.hazards.wireClearance;
        if (!clear) {
          chariot.jolt(Math.sign(chariot.lean) * TUNING.hazards.wireSnag);
          chariot.accelerate(-chariot.speed * 0.4);
          this.blame('wire');
        }
        this.emit({ type: 'wire', clear });
        break;
      }
      case 'corner':
        this.corner = hazard;
        this.emit({ type: 'corner', direction: hazard.direction ?? 1, entering: true });
        break;
      case 'shrine':
        this.shrine = { zone: hazard, steady: true };
        break;
    }
  }

  /** Lets the wind build up before a gust and die down after it. Returns the push on the spire. */
  private blow(dt: number): number {
    const gust = this.level.gusts[this.nextGust];
    const { gustWarning } = TUNING.hazards;
    let target = this.breezeDirection * this.level.breeze;
    let force = 0;

    if (gust && this.time >= gust.at - gustWarning) {
      const { direction, duration } = gust;
      const age = this.time - gust.at;
      const swell = smoothstep(0, 0.4, age) * smoothstep(0, 0.4, duration - age);
      if (this.gustState === 'waiting') {
        this.gustState = 'warned';
        this.breezeDirection = direction;
        this.emit({ type: 'gust-warning', direction });
      }
      if (this.gustState === 'warned' && age >= 0) {
        this.gustState = 'blowing';
        this.emit({ type: 'gust-start', direction });
      }
      if (age > duration) {
        this.gustState = 'waiting';
        this.nextGust++;
        this.emit({ type: 'gust-end' });
      } else {
        const building = lerp(this.level.breeze, 0.55, smoothstep(-gustWarning, 0, age));
        target = direction * lerp(building, 1, swell);
        if (age > 0) {
          force = direction * gust.force * swell;
          this.blame('wind');
        }
      }
    }
    this.wind += (target - this.wind) * approach(dt, 0.45);
    return force;
  }

  private cornerForce(chariot: Chariot): number {
    if (!this.corner) return 0;
    const direction = this.corner.direction ?? 1;
    if (chariot.distance > endOf(this.corner)) {
      this.corner = null;
      this.emit({ type: 'corner', direction, entering: false });
      return 0;
    }
    this.blame('corner');
    return direction * chariot.speed * TUNING.hazards.cornerForcePerSpeed;
  }

  private blame(cause: FallCause): void {
    this.lastTrouble = { cause, time: this.time };
  }

  /** What to tell the player after a fall. */
  explainFall(teamWasTired: boolean): FallCause {
    if (teamWasTired) return 'tired';
    const recent = this.lastTrouble && this.time - this.lastTrouble.time < 2.5;
    return recent ? this.lastTrouble!.cause : 'sway';
  }
}

const endOf = (zone: StreetHazard): number => zone.at + (zone.length ?? 0);
