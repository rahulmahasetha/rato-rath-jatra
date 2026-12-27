import Phaser from 'phaser';
import { createRandom } from '../core/math';
import type { Level } from '../core/types';
import { DEPTH, GROUND, TOWN_SCALE } from './layout';
import type { Drawn } from './Mirror';
import { placeOf } from './places';
import type { View } from './View';
import type { WeatherLook } from './weather';

const FAR_TOWN_SPEED = 0.45;
const FAR_TOWN_WIDTH = 2600;

/** Sky, clouds, hills and a hazy row of distant roofs. Only texture offsets move, so it costs almost nothing. */
export class Backdrop {
  private readonly clouds: Phaser.GameObjects.TileSprite;
  private readonly farHills: Phaser.GameObjects.TileSprite;
  private readonly nearHills: Phaser.GameObjects.TileSprite;
  private readonly street: Phaser.GameObjects.TileSprite;
  private readonly farTown: { image: Phaser.GameObjects.Image; home: number }[];
  private drift = 0;

  constructor(private readonly scene: Phaser.Scene) {
    const strip = (texture: string, depth: number) => scene.add.tileSprite(0, 0, 16, 16, texture).setOrigin(0, 0).setDepth(depth);
    this.clouds = strip('clouds', DEPTH.clouds);
    this.farHills = strip('far-hills', DEPTH.farHills);
    this.nearHills = strip('near-hills', DEPTH.nearHills);
    this.street = strip('paving', DEPTH.street).setTileScale(0.5);

    const random = createRandom(12);
    this.farTown = Array.from({ length: 18 }, (_, i) => {
      const image = scene.add.image(0, GROUND, 'town', 'house-0').setDepth(DEPTH.farTown).setScale(TOWN_SCALE * (0.55 + random() * 0.12));
      return { image, home: (i / 18) * FAR_TOWN_WIDTH + random() * 40 };
    });
  }

  /** Each part of the town has its own skyline. */
  showLevel(level: Level): void {
    const { skyline } = placeOf(level);
    this.farTown.forEach(({ image }, i) => image.setFrame(skyline[(i * 5 + Math.floor(i / 6)) % skyline.length]!));
  }

  /** What a wet street can reflect, from back to front. */
  *reflected(): Generator<Drawn> {
    yield this.farHills;
    yield this.nearHills;
    for (const { image } of this.farTown) if (image.visible) yield image;
  }

  setWeather(look: WeatherLook, street: number): void {
    this.street.setTint(street);
    this.scene.cameras.main.setBackgroundColor(look.sky);
    this.clouds.setTint(look.clouds);
    this.farHills.setTint(look.farHills);
    this.nearHills.setTint(look.nearHills);
    // A flat fill turns the bricks into a hazy silhouette.
    for (const { image } of this.farTown) image.setTintFill(look.farTown);
  }

  resize(view: View): void {
    this.clouds.setSize(view.width, 160);
    this.farHills.setSize(view.width, 300);
    this.nearHills.setSize(view.width, 220);
    this.street.setSize(view.width, Math.max(16, view.bottom - GROUND));
  }

  update(dt: number, view: View): void {
    this.drift += dt * 6;
    this.clouds.setPosition(view.left, view.top - 5).tilePositionX = view.left * 0.04 + this.drift;
    this.farHills.setPosition(view.left, GROUND - 300).tilePositionX = view.left * 0.1;
    this.nearHills.setPosition(view.left, GROUND - 200).tilePositionX = view.left * 0.22;
    // The street's tile is drawn at half size, so its offset is doubled.
    this.street.setPosition(view.left, GROUND).tilePositionX = view.left * 2;

    const shift = view.left * FAR_TOWN_SPEED;
    const margin = 180;
    for (const { image, home } of this.farTown) {
      const wrapped = Phaser.Math.Wrap(home - shift, -margin, FAR_TOWN_WIDTH - margin);
      image.setPosition(view.left + wrapped, GROUND);
      image.setVisible(wrapped < view.width + margin);
    }
  }
}
