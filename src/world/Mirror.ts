import Phaser from 'phaser';
import { GROUND, WHEEL_LINE } from './layout';
import type { View } from './View';

const KEY = 'street-mirror';
const WIDTH = 1024;
const HEIGHT = 232;
/** How far above the street the mirror sees, in world units. */
export const MIRROR_REACH = 290;
/** One unit further down the street shows this many units further up the town. */
export const MIRROR_STRETCH = 2.4;
/** The chariot stands in front of the houses, so its picture is raised until it meets its own wheels. */
const CHARIOT_LIFT = (WHEEL_LINE - GROUND) * (1 + MIRROR_STRETCH);

export type Drawn = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

/**
 * A small picture of what a wet street reflects: sky, hills, houses and the chariot.
 * People are left out. Mirrored whole, a crowd turns into dark broken shapes at its own feet.
 */
export class Mirror {
  private readonly picture: Phaser.Textures.DynamicTexture;

  constructor(
    scene: Phaser.Scene,
    private readonly renderer: Phaser.Renderer.WebGL.WebGLRenderer,
  ) {
    this.picture = scene.textures.addDynamicTexture(KEY, WIDTH, HEIGHT)!;
    this.picture.camera.setOrigin(0, 0);
  }

  get texture(): Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper {
    return this.picture.renderTarget!.texture;
  }

  /** Each list is drawn in order, from back to front. */
  draw(view: View, sky: number, town: Iterable<Drawn>, chariot: Iterable<Drawn>, lights: Iterable<Drawn>): void {
    const { picture } = this;
    picture.camera.setZoom(WIDTH / view.width, HEIGHT / MIRROR_REACH).setScroll(view.left, GROUND - MIRROR_REACH);
    picture.fill(sky);
    picture.beginDraw();
    for (const thing of town) picture.batchDraw(thing, thing.x, thing.y);
    for (const thing of chariot) picture.batchDraw(thing, thing.x, thing.y - CHARIOT_LIFT);
    for (const thing of lights) picture.batchDraw(thing, thing.x, thing.y);
    // The lights add to what is below them. The finished picture must not.
    this.renderer.setBlendMode(Phaser.BlendModes.NORMAL);
    picture.endDraw();
  }
}
