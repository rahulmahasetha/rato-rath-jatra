import Phaser from 'phaser';
import { smoothstep } from '../core/math';
import type { Atmosphere } from './Atmosphere';
import type { Effects } from './Effects';
import { burn, type Exposure } from './flame';
import { DEPTH, TOWN_SCALE } from './layout';
import type { Drawn } from './Mirror';

const GLOW_COLOR = 0xff9638;
/** From the foot of the lamp to its wick, at full size. */
const WICK_X = 10;
const WICK_Y = -9;

/** Reuses sprites from frame to frame: ask for as many as needed, and the rest are hidden. */
class SpritePool {
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];
  private used = 0;

  constructor(private readonly create: (index: number) => Phaser.GameObjects.Sprite) {}

  begin(): void {
    this.used = 0;
  }

  take(): Phaser.GameObjects.Sprite {
    const sprite = (this.sprites[this.used] ??= this.create(this.used));
    this.used++;
    if (!sprite.visible) sprite.setVisible(true).setActive(true);
    return sprite;
  }

  shown(): Phaser.GameObjects.Sprite[] {
    return this.sprites.slice(0, this.used);
  }

  end(): void {
    for (let i = this.used; i < this.sprites.length && this.sprites[i]!.visible; i++) this.sprites[i]!.setVisible(false).setActive(false);
  }
}

/** The live part of every lamp in the town: flame, golden glow, smoke, and the shelter over window lamps. */
export class Diyas {
  /** How bright lamps look against the scene: higher at night. */
  brightness = 1;
  private readonly bowls: SpritePool;
  private readonly flames: SpritePool;
  private readonly glows: SpritePool;
  private readonly shelters: SpritePool;

  constructor(
    scene: Phaser.Scene,
    private readonly air: Atmosphere,
    private readonly effects: Effects,
  ) {
    const still = (frame: string) => () => scene.add.sprite(0, 0, 'town', frame);
    this.bowls = new SpritePool(still('diya'));
    this.shelters = new SpritePool(still('shelter'));
    this.flames = new SpritePool((i) => scene.add.sprite(0, 0, 'town', 'flame-0').play({ key: 'flame', startFrame: i % 8 }));
    // All glows share one layer, so the brighter blending is switched on only once a frame.
    this.glows = new SpritePool(() => scene.add.sprite(0, 0, 'town', 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(GLOW_COLOR).setDepth(DEPTH.glow));
  }

  begin(): void {
    for (const pool of [this.bowls, this.flames, this.glows, this.shelters]) pool.begin();
  }

  /** The light a wet street reflects. */
  reflected(): Drawn[] {
    return this.glows.shown();
  }

  end(): void {
    for (const pool of [this.bowls, this.flames, this.glows, this.shelters]) pool.end();
  }

  /**
   * A clay lamp standing at (x, y).
   * @param glow less than 1 where lamps stand close together, or in front of a face
   */
  lamp(x: number, y: number, size: number, depth: number, phase: number, exposure: Exposure, glow = 1): void {
    this.bowls.take().setPosition(x, y).setScale(TOWN_SCALE * size).setDepth(depth);
    this.flame(x + WICK_X * size, y + WICK_Y * size, size, depth, phase, exposure, glow);
    const cover = exposure === 'window' ? smoothstep(0.12, 0.4, this.air.wetness) : 0;
    if (cover > 0) this.shelters.take().setPosition(x, y).setScale(TOWN_SCALE * size).setDepth(depth + 2e-4).setAlpha(cover);
  }

  /** Just the flame, for a wick at (x, y). */
  flame(x: number, y: number, size: number, depth: number, phase: number, exposure: Exposure, glow = 1): void {
    const { size: height, tilt, pace, isSmoking } = burn(this.air, phase, exposure);
    if (isSmoking && Math.random() < 0.035) this.effects.wisp(x, y - 4 * size);
    if (height === 0) return;

    const flame = this.flames.take();
    flame.setPosition(x, y).setRotation(tilt).setDepth(depth + 1e-4);
    flame.setScale(TOWN_SCALE * size * (0.75 + height * 0.25), TOWN_SCALE * size * height);
    flame.anims.timeScale = pace;

    const pulse = 0.88 + 0.12 * Math.sin(this.air.time * 7 * pace + phase * 3);
    this.glows
      .take()
      .setPosition(x + Math.sin(tilt) * 8 * size, y - 9 * size * height)
      .setScale(TOWN_SCALE * size * (0.7 + this.brightness * 0.45) * (0.6 + height * 0.4))
      .setAlpha(Math.min(1, 0.42 * this.brightness * height * pulse * glow));
  }
}
