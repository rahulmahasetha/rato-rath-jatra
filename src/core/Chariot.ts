import { clamp } from './math';
import { TUNING } from './tuning';

const RADIANS = Math.PI / 180;

/**
 * The chariot as an upside-down pendulum rolling along the street.
 * The further the spire leans, the harder it falls, and speed makes it worse.
 */
export class Chariot {
  lean = 0;
  leanSpeed = 0;
  speed = 0;
  distance = 0;

  constructor(private readonly instability: number) {}

  /** @param push total turning force from ropes and hazards, in degrees per second squared */
  step(dt: number, push: number): void {
    const { damping, speedInstability } = TUNING.lean;
    const eagerness = this.instability * (1 + (speedInstability * this.speed) / TUNING.drive.maxSpeed);
    const gravity = (eagerness * Math.sin(this.lean * RADIANS)) / RADIANS;

    this.leanSpeed += (gravity + push - damping * this.leanSpeed) * dt;
    this.lean += this.leanSpeed * dt;
    this.speed = Math.max(0, this.speed - this.speed * TUNING.drive.friction * dt);
    this.distance += this.speed * dt;
  }

  /** A sudden knock, in degrees per second. */
  jolt(amount: number): void {
    this.leanSpeed += amount;
  }

  accelerate(amount: number): void {
    this.speed = clamp(this.speed + amount, 0, TUNING.drive.maxSpeed);
  }

  get hasFallen(): boolean {
    return Math.abs(this.lean) >= TUNING.lean.fall;
  }
}
