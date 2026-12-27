import type Phaser from 'phaser';
import facts from '../assets/facts.json';
import { TUNING } from '../core/tuning';
import type { Atmosphere } from './Atmosphere';
import type { Diyas } from './Diyas';
import type { Exposure } from './flame';
import type { Point } from './HangingRope';
import { CHARIOT, DEPTH, GROUND, TOWN_SCALE, UNITS_PER_METRE, WHEEL_LINE } from './layout';
import type { Drawn } from './Mirror';
import type { RathDesign } from './themes';

const RADIANS = Math.PI / 180;
const GAUGE_RADIUS = 545 * CHARIOT.scale + 14;
const GAUGE_ZONES: readonly [from: number, to: number, color: number][] = [
  [-TUNING.lean.fall, -TUNING.lean.danger, 0xe0402f],
  [-TUNING.lean.danger, -TUNING.lean.safe, 0xf2a51e],
  [-TUNING.lean.safe, TUNING.lean.safe, 0xffffff],
  [TUNING.lean.safe, TUNING.lean.danger, 0xf2a51e],
  [TUNING.lean.danger, TUNING.lean.fall, 0xe0402f],
];

const SHADE_COLOR = 0x1c0e1a;
/** Soft shade under the chariot: broad below the platform, and darker where each wheel touches the street. */
const SHADES: readonly { x: number; width: number; height: number; alpha: number }[] = [
  { x: 14, width: 430, height: 74, alpha: 0.6 },
  { x: -CHARIOT.wheelX * CHARIOT.scale, width: 120, height: 24, alpha: 0.7 },
  { x: CHARIOT.wheelX * CHARIOT.scale, width: 120, height: 24, alpha: 0.7 },
];

/** Lamps on the chariot, from its foot: two beside the deity, the rest along its ledges. */
const LAMPS: readonly (readonly [x: number, y: number, exposure: Exposure])[] = [
  [-34, -85, 'indoors'],
  [30, -85, 'indoors'],
  [-70, -84, 'open'],
  [64, -84, 'open'],
  [102, -53, 'open'],
  [132, -54, 'open'],
];

/**
 * Draws the chariot from parts. The body tilts a little, and the spire is a stack
 * of overlapping slices placed along a curve, so it bends without any mesh work.
 */
export class ChariotView {
  private readonly body: Phaser.GameObjects.Image;
  readonly wheels: Phaser.GameObjects.Image[];
  private readonly segments: Phaser.GameObjects.Image[];
  private readonly finial: Phaser.GameObjects.Sprite;
  private readonly collar: Phaser.GameObjects.Image;
  private readonly gauge: Phaser.GameObjects.Graphics;
  private readonly shades: Phaser.GameObjects.Image[];
  private bounce = 0;
  private bounceSpeed = 0;
  private readonly pieces: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
  private readonly point = { x: 0, y: 0 };

  constructor(
    scene: Phaser.Scene,
    private readonly air: Atmosphere,
    private readonly diyas: Diyas,
  ) {
    const part = (frame: string, depth: number) => scene.add.image(0, 0, 'town', frame).setScale(TOWN_SCALE * CHARIOT.scale).setDepth(depth);
    this.gauge = drawGauge(scene);
    this.segments = Array.from({ length: CHARIOT.segments }, (_, i) => part(`spire-evergreen-${i}`, DEPTH.chariot + i * 0.01));
    this.finial = scene.add.sprite(0, 0, 'town', 'finial-0').setScale(TOWN_SCALE * CHARIOT.scale).setDepth(DEPTH.chariot + 0.3).play('finial');
    this.collar = part('collar', DEPTH.chariot + 0.35);
    this.body = part('chariot-evergreen', DEPTH.chariot + 0.4);
    this.wheels = [-CHARIOT.wheelX, CHARIOT.wheelX].map(() => part('wheel', DEPTH.chariot + 0.5));
    this.pieces = [...this.segments, this.finial, this.collar, this.body, ...this.wheels];
    this.shades = SHADES.map(({ width, height, alpha }) => {
      const shade = scene.add.image(0, 0, 'town', 'glow').setDepth(DEPTH.shade).setTint(SHADE_COLOR).setAlpha(alpha).setDisplaySize(width, height);
      // The street starts at the foot of the houses, so the shade is cut off there.
      const above = Math.max(0, height / 2 - (WHEEL_LINE - GROUND)) / shade.scaleY;
      return shade.setCrop(0, above, shade.width, shade.height - above);
    });
  }

  setDesign(design: RathDesign): void {
    this.body.setFrame(`chariot-${design}`);
    this.segments.forEach((segment, i) => segment.setFrame(`spire-${design}-${i}`));
  }

  /** The parts a wet street reflects, from back to front. */
  reflected(): readonly Drawn[] {
    return this.pieces;
  }

  showGauge(visible: boolean): void {
    this.gauge.setVisible(visible);
  }

  /** A knock from the street makes the whole chariot hop. */
  knock(strength: number): void {
    this.bounceSpeed -= strength;
  }

  update(dt: number, x: number, lean: number, distance: number): void {
    this.settleBounce(dt);
    const y = WHEEL_LINE + this.bounce;
    const { scale, spireBase, spireTop, segments, wheelY, wheelX, wheelRadius } = CHARIOT;

    const tilt = lean * 0.3 * RADIANS;
    this.body.setPosition(x, y).setRotation(tilt);
    this.shades.forEach((shade, i) => shade.setPosition(x + SHADES[i]!.x, WHEEL_LINE));
    const roll = (distance * UNITS_PER_METRE) / (wheelRadius * scale);
    this.wheels.forEach((wheel, i) => {
      const side = i === 0 ? -wheelX : wheelX;
      wheel.setPosition(x + (side * Math.cos(tilt) - wheelY * Math.sin(tilt)) * scale, y + (side * Math.sin(tilt) + wheelY * Math.cos(tilt)) * scale);
      wheel.setRotation(roll);
    });

    const step = (spireTop - spireBase) / segments;
    let from = this.spireOffset(spireBase, lean);
    let [fromX, fromY] = [from.x, from.y];
    let rotation = 0;
    for (let i = 0; i < segments; i++) {
      const to = this.spireOffset(spireBase + step * (i + 1), lean);
      rotation = Math.atan2(to.x - fromX, fromY - to.y);
      // A bent spire is longer on the curve, so each slice stretches to meet the next.
      const stretch = Math.hypot(to.x - fromX, to.y - fromY) / (step * scale);
      this.segments[i]!.setPosition(x + fromX, y + fromY).setRotation(rotation).scaleY = TOWN_SCALE * scale * stretch;
      [fromX, fromY] = [to.x, to.y];
    }
    this.finial.setPosition(x + fromX, y + fromY).setRotation(rotation);
    this.gauge.setPosition(x, WHEEL_LINE);
    this.placeCollar(x, y, lean);
    this.lightLamps(x, y, tilt);
    for (const piece of this.pieces) piece.setTint(this.air.theme.chariot);
  }

  /** Where a guide rope leaves the spire: on its own side, so the ropes never cross in front. */
  ropeKnot(side: -1 | 1, lean: number): Point {
    const { x, y } = this.spireOffset(CHARIOT.ropeHeight, lean);
    const angle = this.collar.rotation;
    const reach = (facts.collarHalfWidth + 3) * CHARIOT.scale * side;
    return { x: x + Math.cos(angle) * reach, y: y + this.bounce + Math.sin(angle) * reach };
  }

  private placeCollar(x: number, y: number, lean: number): void {
    const below = { ...this.spireOffset(CHARIOT.ropeHeight - 14, lean) };
    const above = this.spireOffset(CHARIOT.ropeHeight + 14, lean);
    this.collar.setPosition(x + (below.x + above.x) / 2, y + (below.y + above.y) / 2);
    this.collar.setRotation(Math.atan2(above.x - below.x, below.y - above.y));
  }

  private lightLamps(x: number, y: number, tilt: number): void {
    const { scale } = CHARIOT;
    const [cos, sin] = [Math.cos(tilt) * scale, Math.sin(tilt) * scale];
    LAMPS.forEach(([lampX, lampY, exposure], i) => {
      this.diyas.lamp(x + lampX * cos - lampY * sin, y + lampX * sin + lampY * cos, 0.74, DEPTH.chariot + 0.42, i * 2.1 + 0.4, exposure, exposure === 'indoors' ? 0.35 : 0.6);
    });
  }

  /** A stiff spring. Small steps keep it stable when frames are slow. */
  private settleBounce(dt: number): void {
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps; i++) {
      this.bounceSpeed += ((-this.bounce * 420 - this.bounceSpeed * 13) * dt) / steps;
      this.bounce += (this.bounceSpeed * dt) / steps;
    }
  }

  /** A point on the bent centre line, in world units from the foot of the chariot. The object is reused. */
  spireOffset(height: number, lean: number): { x: number; y: number } {
    const { spireBase, spireTop, scale } = CHARIOT;
    const bend = Math.max(0, (height - spireBase) / (spireTop - spireBase)) ** 1.3;
    const angle = lean * (0.3 + 0.7 * bend) * RADIANS;
    this.point.x = height * Math.sin(angle) * scale;
    this.point.y = -height * Math.cos(angle) * scale;
    return this.point;
  }
}

/** The arc over the spire: its tip is the needle. */
function drawGauge(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const gauge = scene.add.graphics().setDepth(DEPTH.gauge);
  const arc = (from: number, to: number, width: number, color: number) => {
    gauge.lineStyle(width, color, 1).beginPath();
    gauge.arc(0, 0, GAUGE_RADIUS, (from - 90) * RADIANS, (to - 90) * RADIANS, false, 0.01).strokePath();
  };
  arc(-TUNING.lean.fall - 0.6, TUNING.lean.fall + 0.6, 19, 0x1f2a56);
  for (const [from, to, color] of GAUGE_ZONES) arc(from + 0.25, to - 0.25, 12, color);
  return gauge;
}
