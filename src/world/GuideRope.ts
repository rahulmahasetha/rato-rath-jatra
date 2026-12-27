import Phaser from 'phaser';
import type { Atmosphere } from './Atmosphere';
import { HangingRope, resample, type Point } from './HangingRope';
import { DEPTH, TOWN_SCALE, WHEEL_LINE } from './layout';
import { multiplyColors } from './themes';

const MESH_POINTS = 44;
const HELD_POINTS = 8;
/** Extra length of a rope nobody pulls, as a share of the gap it spans. */
const LOOSE = 0.036;
const TAUT = 0.0025;

/**
 * One thick jute rope from the spire to a team's hands. The hanging part is simulated;
 * the drawing of the rope is then bent along it as a strip of mesh.
 */
export class GuideRope {
  private readonly hanging = new HangingRope();
  private readonly line: Point[] = [];
  private readonly mesh: Phaser.GameObjects.Rope | null;
  /** Used only where the browser cannot draw meshes. */
  private readonly plain: Phaser.GameObjects.Graphics | null;
  private readonly bent: Phaser.Math.Vector2[] = Array.from({ length: MESH_POINTS }, (_, i) => new Phaser.Math.Vector2(i, 0));

  constructor(
    scene: Phaser.Scene,
    private readonly side: -1 | 1,
  ) {
    const canBend = scene.renderer.type === Phaser.WEBGL;
    this.mesh = canBend ? scene.add.rope(0, WHEEL_LINE, 'town', 'rope', this.bent, true).setScale(TOWN_SCALE).setDepth(DEPTH.ropes) : null;
    // Keeps the light on top of the rope, whichever way it runs.
    if (this.mesh) this.mesh.flipY = side === -1;
    this.plain = canBend ? null : scene.add.graphics().setDepth(DEPTH.ropes);
  }

  /**
   * All places are measured from the chariot's foot, so its rolling does not drag the rope.
   * @param heldLength how far the rope runs on through the team's hands
   * @param tension 0 when nobody pulls, 1 when everybody does
   */
  update(dt: number, x: number, knot: Point, hands: Point, heldLength: number, tension: number, air: Atmosphere): void {
    this.hanging.update(dt, knot, hands, TAUT + (1 - tension) ** 1.4 * LOOSE, air.wind);

    this.line.length = 0;
    this.line.push(...this.hanging.points);
    for (let i = 1; i <= HELD_POINTS; i++) {
      const t = i / HELD_POINTS;
      // It dips a little between one pair of hands and the next, and the loose end droops.
      const dip = Math.abs(Math.sin(t * Math.PI * 4)) * (1 - tension) * 5 + Math.max(0, t - 0.85) * 60;
      this.line.push({ x: hands.x + this.side * heldLength * t, y: hands.y + 2 + dip });
    }
    if (this.mesh) this.bend(this.mesh, x, air);
    else this.draw(x);
  }

  private bend(mesh: Phaser.GameObjects.Rope, x: number, air: Atmosphere): void {
    resample(this.line, this.bent);
    for (const point of this.bent) point.scale(1 / TOWN_SCALE);
    mesh.x = x;
    mesh.setColors(multiplyColors(air.theme.chariot, air.wetness > 0.4 ? 0xc4bdb4 : 0xffffff));
    mesh.setDirty();
  }

  private draw(x: number): void {
    const plain = this.plain!.clear().setPosition(x, WHEEL_LINE);
    for (const [width, color, lift] of [[10, 0x7c5426, 0], [7.6, 0xc99a55, -0.6], [2.4, 0xf0d49b, -2]] as const) {
      plain.lineStyle(width, color).beginPath().moveTo(this.line[0]!.x, this.line[0]!.y + lift);
      for (const point of this.line) plain.lineTo(point.x, point.y + lift);
      plain.strokePath();
    }
  }
}
