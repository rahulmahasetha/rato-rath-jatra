import type Phaser from 'phaser';
import facts from '../assets/facts.json';
import type { SoundEngine } from '../audio/SoundEngine';
import { clamp, createRandom } from '../core/math';
import type { Atmosphere } from './Atmosphere';
import { DEPTH, GROUND, PEOPLE_SCALE } from './layout';
import type { Mood } from './Town';
import type { View } from './View';
import { parseOutfit, type WindCloth } from './WindCloth';

const LOOKS = 8;
const CELEBRATIONS = ['dance', 'clap', 'cheer', 'dance', 'pray', 'clap'] as const;
/** Seconds between footsteps that are heard, so a crowd does not clatter. */
const STEP_GAP = 0.34;
/** One stride (two steps) covers this many units at full size, so feet do not slide. */
const STRIDE = 78;
const STRIDE_SECONDS = 1.35;
/** Hurrying people take longer steps as well as faster ones. */
const LONGEST_STEP = 1.35;
const FASTEST = 2.3;
const MARGIN = 90;

const OUTFITS = facts.outfits.townspeople.map(parseOutfit);

interface Devotee {
  sprite: Phaser.GameObjects.Sprite;
  look: number;
  scale: number;
  isNear: boolean;
  /** Which edge they came from: -1 is the left. */
  side: -1 | 1;
  /** How close to the chariot they like to stand. */
  standAt: number;
  arrived: boolean;
  /** Seconds since they stopped. */
  settled: number;
  /** How long a person who cannot keep up goes on trying. */
  patience: number;
  sinceStep: number;
  pose: string;
}

/**
 * People who come from both sides to see the chariot. Each walks in from an edge, stops near it,
 * turns to face it and folds their hands. Once it has passed out of sight, they come again.
 */
export class Devotees {
  private readonly people: Devotee[];
  private readonly random = createRandom(77);
  private shown: number;
  private nearShown = true;
  private arrivals = 0;
  private sinceStepSound = 0;
  private mood: Mood = 'calm';

  constructor(
    scene: Phaser.Scene,
    private readonly sound: SoundEngine,
    private readonly air: Atmosphere,
    private readonly cloth: WindCloth,
    count: number,
  ) {
    this.shown = count;
    this.people = Array.from({ length: count }, (_, i) => {
      const isNear = i % 5 === 4;
      const scale = isNear ? 0.98 : 0.74 + this.random() * 0.08;
      const sprite = scene.add.sprite(0, 0, 'people', `walk${i % LOOKS}-0`).setScale(PEOPLE_SCALE * scale);
      return { sprite, look: i % LOOKS, scale, isNear, side: 1, standAt: 0, arrived: false, settled: 0, patience: 0, sinceStep: this.random(), pose: '' };
    });
  }

  /** Starts a scene with people already on their way, and some already praying. */
  scatter(view: View, chariotX: number): void {
    this.mood = 'calm';
    this.people.forEach((person, i) => {
      this.enter(person, view, i % 2 === 0 ? -1 : 1);
      const progress = i % 3 === 0 ? 1 : this.random() * 0.8;
      person.sprite.x += (chariotX + person.side * person.standAt - person.sprite.x) * progress;
    });
  }

  /** How many people have joined the crowd since this was last asked. */
  takeArrivals(): number {
    const { arrivals } = this;
    this.arrivals = 0;
    return arrivals;
  }

  setMood(mood: Mood): void {
    this.mood = mood;
  }

  /** Shows fewer people on slow devices. */
  limit(count: number): void {
    this.shown = count;
    this.refreshVisibility();
  }

  /** Keeps the street in front of the chariot free while playing. */
  showNear(visible: boolean): void {
    this.nearShown = visible;
    this.refreshVisibility();
  }

  /** @param chariotSpeed in world units per second */
  update(dt: number, view: View, chariotX: number, chariotSpeed: number): void {
    this.sinceStepSound += dt;
    for (const person of this.people) {
      const { sprite } = person;
      if (!sprite.visible) continue;
      if (person.arrived) {
        person.settled += dt;
        if (sprite.x < view.left - MARGIN || sprite.x > view.right + MARGIN) this.enter(person, view, this.chooseSide(chariotSpeed));
      } else this.approachChariot(person, dt, view, chariotX, chariotSpeed);

      if (person.arrived) this.face(person, chariotX);
      sprite.setTint(this.air.peopleTint);
      sprite.setRotation(person.arrived ? this.air.sway(0.035, person.standAt) : 0);
      this.cloth.dress(sprite, person.scale, OUTFITS[person.look]!);
    }
  }

  private approachChariot(person: Devotee, dt: number, view: View, chariotX: number, chariotSpeed: number): void {
    const { sprite, scale } = person;
    const distance = chariotX - sprite.x;
    const direction = Math.sign(distance);
    const normalSpeed = (STRIDE * scale) / STRIDE_SECONDS;

    // People behind the chariot jog to catch up with it; frightened people run.
    const wanted = person.side === -1 ? (chariotSpeed + 45) / normalSpeed : this.mood === 'alarm' ? 2 : 1;
    const hurry = clamp(wanted, 1, FASTEST * LONGEST_STEP);
    const cadence = Math.min(FASTEST, hurry);
    const speed = normalSpeed * hurry;
    sprite.x += direction * speed * dt;
    sprite.setFlipX(direction === -1);
    this.play(person, `walk${person.look}`);
    sprite.anims.timeScale = cadence;

    const isFallingBehind = person.side === -1 && chariotSpeed > speed;
    if (isFallingBehind) person.patience -= dt;
    if (Math.abs(distance) <= person.standAt || person.patience <= 0) {
      person.arrived = true;
      if (Math.abs(view.across(sprite.x)) < 1) this.arrivals++;
      person.settled = 0;
    }

    person.sinceStep += (dt * cadence) / (STRIDE_SECONDS / 2);
    if (person.sinceStep < 1) return;
    person.sinceStep %= 1;
    if (this.sinceStepSound < STEP_GAP || Math.abs(view.across(sprite.x)) > 1.1) return;
    this.sinceStepSound = 0;
    const splashes = this.air.wetness > 0.4;
    this.sound.play(`footstep${(person.look % 3) as 0 | 1 | 2}`, {
      x: view.across(sprite.x),
      depth: person.isNear ? 0.1 : 0.45,
      gain: person.isNear ? 0.4 : 0.24,
      rate: (splashes ? 1.35 : 0.92) + this.random() * 0.16,
      echo: 0.35,
    });
  }

  /** Turns to the chariot, takes a moment to look up at it, then prays. */
  private face(person: Devotee, chariotX: number): void {
    const { look, sprite, settled } = person;
    sprite.setFlipX(sprite.x > chariotX);
    const calmPose = settled < 0.7 ? 'watch' : 'pray';
    const joy = CELEBRATIONS[look % CELEBRATIONS.length]!;
    this.play(person, `${this.mood === 'calm' ? calmPose : this.mood === 'joy' ? joy : this.mood}${look}`);
    sprite.anims.timeScale = 1;
  }

  private play(person: Devotee, pose: string): void {
    if (person.pose === pose) return;
    person.pose = pose;
    person.sprite.play(pose);
  }

  /** Nobody can catch a fast chariot from behind, so then people wait for it ahead. */
  private chooseSide(chariotSpeed: number): -1 | 1 {
    return chariotSpeed < 125 && this.random() < 0.55 ? -1 : 1;
  }

  private enter(person: Devotee, view: View, side: -1 | 1): void {
    const y = person.isNear ? GROUND + 86 + this.random() * 16 : GROUND + 10 + this.random() * 12;
    person.side = side;
    person.arrived = false;
    person.patience = 1 + this.random() * 2;
    person.standAt = person.isNear ? 230 + this.random() * 200 : 130 + this.random() * 330;
    person.sprite.setPosition((side === -1 ? view.left : view.right) + side * (MARGIN - 2) * this.random(), y);
    person.sprite.setDepth((person.isNear ? DEPTH.foreground : DEPTH.backWalkers) + y / 1e4);
  }

  private refreshVisibility(): void {
    this.people.forEach(({ sprite, isNear }, i) => {
      const visible = i < this.shown && (!isNear || this.nearShown);
      sprite.setVisible(visible).setActive(visible);
    });
  }
}
