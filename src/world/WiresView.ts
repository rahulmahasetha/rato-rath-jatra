import type Phaser from 'phaser';
import { smoothstep } from '../core/math';
import type { Level } from '../core/types';
import { DEPTH, GROUND, TOWN_SCALE, UNITS_PER_METRE } from './layout';
import type { View } from './View';

const LOW = 316;
const LIFTED = 74;
const POLE_GAP = 290;

interface Crossing {
  x: number;
  back: Phaser.GameObjects.Image;
  front: Phaser.GameObjects.Image;
  snagged: boolean;
}

/** Electric wires across the street. Helpers lift them as the chariot comes, just enough for a straight spire. */
export class WiresView {
  private crossings: Crossing[] = [];
  private readonly wires: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.wires = scene.add.graphics().setDepth(DEPTH.effects - 0.5);
  }

  build(level: Level): void {
    for (const { back, front } of this.crossings) {
      back.destroy();
      front.destroy();
    }
    this.crossings = level.hazards
      .filter((hazard) => hazard.kind === 'wire')
      .map((hazard) => {
        const x = hazard.at * UNITS_PER_METRE;
        const pole = (px: number, py: number, scale: number, depth: number) => this.scene.add.image(px, py, 'town', 'pole').setScale(TOWN_SCALE * scale).setDepth(depth);
        return { x, snagged: false, back: pole(x - POLE_GAP / 2, GROUND + 6, 1, DEPTH.town + 0.5), front: pole(x + POLE_GAP / 2, GROUND + 100, 1.12, DEPTH.foreground) };
      });
  }

  snag(x: number): void {
    for (const crossing of this.crossings) if (Math.abs(crossing.x - x) < UNITS_PER_METRE * 2) crossing.snagged = true;
  }

  update(chariotX: number, view: View): void {
    this.wires.clear();
    for (const { x, snagged } of this.crossings) {
      if (x < view.left - 200 || x > view.right + 200) continue;
      const distance = Math.abs(x - chariotX);
      const lift = snagged ? 0.72 : 1 - smoothstep(120, 360, distance);
      const middle = LOW + (LIFTED - LOW) * lift;
      this.wires.lineStyle(2.6, 0x2b2430, 0.9);
      for (const offset of [0, 13]) {
        const [fromX, fromY] = [x - POLE_GAP / 2, GROUND - 312 + offset];
        const [toX, toY] = [x + POLE_GAP / 2, GROUND - 250 + offset];
        const bendY = 2 * (middle + offset) - (fromY + toY) / 2;
        this.wires.beginPath().moveTo(fromX, fromY);
        for (let i = 1; i <= 14; i++) {
          const t = i / 14;
          this.wires.lineTo((1 - t) ** 2 * fromX + 2 * t * (1 - t) * x + t * t * toX, (1 - t) ** 2 * fromY + 2 * t * (1 - t) * bendY + t * t * toY);
        }
        this.wires.strokePath();
      }
    }
  }
}
