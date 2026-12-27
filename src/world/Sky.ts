import type Phaser from 'phaser';
import { smoothstep } from '../core/math';
import type { Atmosphere } from './Atmosphere';
import { DEPTH, TOWN_SCALE } from './layout';
import type { View } from './View';

const FLOCK_SIZE = 6;
const LIGHTNING_SECONDS = 0.5;

/**
 * Sheets of rain, from small scattered drops to a downpour. Each fades in, and most fade out again,
 * as the rain grows from 0 to 1, so there is never a moment when it visibly changes.
 */
const SHEETS: readonly { tile: 'drizzle' | 'rain'; size: number; scale: number; speed: number; alpha: number; grows: readonly [number, number]; fades?: readonly [number, number] }[] = [
  { tile: 'drizzle', size: 512, scale: 1, speed: 420, alpha: 0.8, grows: [0, 0.07], fades: [0.5, 0.7] },
  { tile: 'drizzle', size: 512, scale: 0.72, speed: 520, alpha: 0.8, grows: [0.09, 0.3], fades: [0.7, 0.9] },
  { tile: 'rain', size: 256, scale: 0.8, speed: 760, alpha: 0.75, grows: [0.22, 0.62] },
  { tile: 'rain', size: 256, scale: 1.35, speed: 1050, alpha: 0.6, grows: [0.58, 1] },
];

/** Rain, coloured light, lightning and birds. */
export class Sky {
  private readonly rain: Phaser.GameObjects.TileSprite[];
  private readonly light: Phaser.GameObjects.Rectangle;
  private readonly lightning: Phaser.GameObjects.Rectangle;
  private readonly birds: Phaser.GameObjects.Sprite[];
  private flock = -200;
  private flash = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly air: Atmosphere,
  ) {
    this.rain = SHEETS.map(({ tile, scale }) => scene.add.tileSprite(0, 0, 16, 16, tile).setTileScale(scale).setDepth(DEPTH.weather).setVisible(false));
    const sheet = (depth: number, color: number) => scene.add.rectangle(0, 0, 16, 16, color).setOrigin(0, 0).setDepth(depth).setVisible(false);
    this.light = sheet(DEPTH.weather + 1, 0xffffff);
    this.lightning = sheet(DEPTH.nearHills + 0.5, 0xf3f8ff);
    this.birds = Array.from({ length: FLOCK_SIZE }, (_, i) =>
      scene.add.sprite(0, 0, 'town', 'bird-0').play({ key: 'bird', startFrame: i % 4 }).setDepth(DEPTH.birds).setScale(TOWN_SCALE * (0.75 + (i % 3) * 0.13)),
    );
  }

  /** One soft flash behind the houses. */
  strike(): void {
    this.flash = LIGHTNING_SECONDS;
  }

  /** Where the birds are across the screen, or null while there are none to see. */
  flockAcross(view: View): number | null {
    const across = view.across(view.left + this.flock - 80);
    return this.birds[0]!.visible && Math.abs(across) < 1 ? across : null;
  }

  update(dt: number, view: View): void {
    const { look, wind, strength, time } = this.air;
    this.rain.forEach((sheet, i) => {
      const { size, speed, alpha, grows, fades } = SHEETS[i]!;
      const amount = smoothstep(...grows, look.rain) * (fades ? 1 - smoothstep(...fades, look.rain) : 1);
      sheet.setVisible(amount > 0.02);
      if (!sheet.visible) return;
      // Wider than the view, because the sheet of rain tilts with the wind.
      sheet.setSize(view.width * 1.5, view.height * 1.5).setPosition(view.left + view.width / 2, view.top + view.height / 2);
      sheet.setAlpha(alpha * amount).setRotation(0.35 - wind * 0.85);
      sheet.tilePositionY = -((time * speed * (1 + strength * 0.45)) % size);
      sheet.tilePositionX = (view.left + i * 97) % size;
    });

    this.light.setVisible(look.lightAlpha > 0.004);
    if (this.light.visible) this.light.setPosition(view.left, view.top).setSize(view.width, view.height).setFillStyle(look.light, look.lightAlpha);

    this.flash = Math.max(0, this.flash - dt);
    this.lightning.setVisible(this.flash > 0);
    if (this.flash > 0) this.lightning.setPosition(view.left, view.top).setSize(view.width, view.height).setAlpha((this.flash / LIGHTNING_SECONDS) * 0.6);

    this.flock += dt * (62 + wind * 40);
    if (this.flock > view.width + 300) this.flock = -260;
    this.birds.forEach((bird, i) => {
      // Birds shelter from heavy rain.
      bird.setVisible(look.rain < 0.3);
      bird.setPosition(view.left + this.flock - i * 34, 330 + Math.sin(i * 2.4) * 24 + Math.sin(time * 0.8 + i) * (5 + strength * 14));
    });
  }
}
