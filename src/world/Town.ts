import type Phaser from 'phaser';
import facts from '../assets/facts.json';
import type { Atmosphere } from './Atmosphere';
import type { Diyas } from './Diyas';
import { DEPTH, PEOPLE_SCALE, TOWN_SCALE } from './layout';
import type { Drawn } from './Mirror';
import type { Fixture } from './townPlan';
import type { View } from './View';
import { parseOutfit, type WindCloth } from './WindCloth';

const MARGIN = 260;
const FLAG_LINE_LENGTH = 200;
const FLAG_STAGES = 4;
const LAYERS: Record<Fixture['layer'], number> = {
  town: DEPTH.town,
  detail: DEPTH.townDetail,
  shade: DEPTH.shade,
  bystander: DEPTH.street + 0.5,
  mark: DEPTH.streetMarks,
  foreground: DEPTH.foreground,
};
const OUTFITS = facts.outfits.townspeople.map(parseOutfit);

/** `joy` is for the end of the journey, when everyone celebrates in their own way. */
export type Mood = 'calm' | 'cheer' | 'alarm' | 'joy';

export interface Placed {
  fixture: Fixture;
  sprite: Phaser.GameObjects.Sprite;
  look: string;
  /** Keeps neighbours from moving in step. */
  phase: number;
}

/** Shows only the part of the street that is on screen, reusing the same few dozen sprites. */
export class Town {
  /** What is on screen now. */
  readonly visible = new Set<Placed>();
  private plan: readonly Fixture[] = [];
  private readonly spare: Phaser.GameObjects.Sprite[] = [];
  private first = 0;
  private last = 0;
  private mood: Mood = 'calm';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly air: Atmosphere,
    private readonly cloth: WindCloth,
    private readonly diyas: Diyas,
  ) {}

  /** @param plan fixtures sorted by x */
  build(plan: readonly Fixture[]): void {
    for (const placed of this.visible) this.recycle(placed);
    this.plan = plan;
    this.first = this.last = 0;
    this.mood = 'calm';
  }

  setMood(mood: Mood): void {
    this.mood = mood;
  }

  update(view: View, chariotX: number): void {
    for (const placed of this.visible) {
      const { x } = placed.fixture;
      if (x < view.left - MARGIN || x > view.right + MARGIN) this.recycle(placed);
    }
    // The plan is sorted, so only its two ends need checking.
    while (this.first > 0 && this.plan[this.first - 1]!.x >= view.left - MARGIN) this.place(this.plan[--this.first]!);
    while (this.first < this.last && this.plan[this.first]!.x < view.left - MARGIN) this.first++;
    while (this.last < this.plan.length && this.plan[this.last]!.x <= view.right + MARGIN) {
      const fixture = this.plan[this.last++]!;
      if (fixture.x >= view.left - MARGIN) this.place(fixture);
      else this.first = this.last;
    }
    while (this.last > this.first && this.plan[this.last - 1]!.x > view.right + MARGIN) this.last--;

    for (const placed of this.visible) this.animate(placed, chariotX);
  }

  /** What a wet street reflects, from back to front: everything built, and nobody. */
  reflected(): Drawn[] {
    const built = [...this.visible].filter(({ fixture }) => fixture.sheet === 'town' && !fixture.lamp && (fixture.layer === 'town' || fixture.layer === 'detail'));
    return built.map(({ sprite }) => sprite).sort((a, b) => a.depth - b.depth);
  }

  private animate(placed: Placed, chariotX: number): void {
    const { fixture, sprite, phase } = placed;
    if (fixture.atTheEnd) sprite.setVisible(this.mood === 'joy');
    if (!sprite.visible && !fixture.lamp) return;
    if (fixture.lamp) return this.diyas.lamp(fixture.x, fixture.y, fixture.scale, sprite.depth, fixture.x * 0.37, fixture.lamp);
    if (fixture.wicks) {
      facts.lampStandWicks.forEach((wick, i) => this.diyas.flame(fixture.x + wick.x * fixture.scale, fixture.y + wick.y * fixture.scale, fixture.scale * 0.62, sprite.depth, fixture.x + i * 1.7, 'open', 0.35));
    }
    sprite.setTint(fixture.sheet === 'town' ? this.air.wallTint : this.air.peopleTint);
    if (fixture.facesChariot) sprite.setFlipX(fixture.x > chariotX);
    if (fixture.sways === 'tree') sprite.setRotation(this.air.sway(0.075, phase));
    if (fixture.sways === 'flags') this.blowFlags(placed);

    if (fixture.onlooker === undefined) return;
    this.show(placed, `${this.poseOf(fixture, Math.abs(fixture.x - chariotX), phase)}${fixture.onlooker}`);
    sprite.setRotation(this.air.sway(0.035, phase));
    this.cloth.dress(sprite, fixture.scale, OUTFITS[fixture.onlooker]!);
  }

  /** People look up as the chariot comes, and fold their hands when it is close. On the festival ground they celebrate. */
  private poseOf({ joy }: Fixture, distance: number, phase: number): string {
    const { mood } = this;
    if (mood === 'alarm') return 'alarm';
    if (joy && (mood !== 'calm' || distance < 760)) return joy;
    if (mood !== 'calm') return 'cheer';
    return distance < 330 + phase * 45 ? 'pray' : 'watch';
  }

  /** Flags are drawn streaming to the right. In a left wind the line is hung the other way round. */
  private blowFlags(placed: Placed): void {
    const { fixture, sprite } = placed;
    const { strength, direction } = this.air;
    this.show(placed, `flags${Math.min(FLAG_STAGES - 1, Math.floor(strength * FLAG_STAGES))}`);
    sprite.anims.timeScale = 0.6 + strength * 1.2;

    const flip = direction === -1;
    const natural = fixture.flip;
    const slope = fixture.rotation ?? 0;
    const far = flip === natural ? 0 : FLAG_LINE_LENGTH * fixture.scale * (natural ? -1 : 1);
    sprite.setFlipX(flip).setPosition(fixture.x + Math.cos(slope) * far, fixture.y + Math.sin(slope) * far);
  }

  private place(fixture: Fixture): void {
    const sprite = this.spare.pop() ?? this.scene.add.sprite(0, 0, 'town');
    const base = fixture.sheet === 'town' ? TOWN_SCALE : PEOPLE_SCALE;
    // Lamps are drawn by Diyas; the sprite only marks their place in the drawing order.
    sprite.setActive(true).setVisible(!fixture.lamp).setPosition(fixture.x, fixture.y).setRotation(fixture.rotation ?? 0);
    sprite.setScale(base * fixture.scale).setFlipX(fixture.flip).setDepth(LAYERS[fixture.layer] + fixture.y / 1e4);
    if (fixture.width) sprite.setFrame(fixture.look).setDisplaySize(fixture.width, sprite.height * base);
    sprite.anims.timeScale = 1;
    const placed: Placed = { fixture, sprite, look: '', phase: Math.abs(fixture.x) % 6.28 };
    this.show(placed, fixture.look);
    this.visible.add(placed);
  }

  private show(placed: Placed, look: string): void {
    if (placed.look === look) return;
    placed.look = look;
    const { fixture, sprite, phase } = placed;
    if (!fixture.animated) {
      sprite.anims.stop();
      sprite.setTexture(fixture.sheet, look);
      return;
    }
    // Everyone starts at a different moment, so the crowd never moves as one.
    sprite.play(look).anims.setProgress((phase / 6.28) % 1);
  }

  private recycle(placed: Placed): void {
    this.visible.delete(placed);
    placed.sprite.anims.stop();
    placed.sprite.setActive(false).setVisible(false);
    this.spare.push(placed.sprite);
  }
}
