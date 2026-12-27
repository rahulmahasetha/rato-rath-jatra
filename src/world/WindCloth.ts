import type Phaser from 'phaser';
import { lerp } from '../core/math';
import type { Atmosphere } from './Atmosphere';
import { TOWN_SCALE } from './layout';

const HANGING = Math.PI / 2;

export interface Outfit {
  scarf: number;
  hem: number;
}

/** Where the loose clothes are fixed, from the feet, for a person facing right. */
export interface Stance {
  neck: readonly [x: number, y: number];
  hip: readonly [x: number, y: number];
}

export const STANDING: Stance = { neck: [-4, -93], hip: [-3, -52] };

/**
 * Scarves and hems that lift as the wind rises. One pool of sprites serves everybody:
 * each frame, people ask for cloth again and the sprites are simply moved.
 */
export class WindCloth {
  private readonly pool: Phaser.GameObjects.Sprite[] = [];
  private used = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly air: Atmosphere,
  ) {}

  begin(): void {
    this.used = 0;
  }

  /** @param size the person's scale, where 1 is full size */
  dress(person: Phaser.GameObjects.Sprite, size: number, outfit: Outfit, stance: Stance = STANDING): void {
    const facing = person.flipX ? -1 : 1;
    const phase = person.x * 0.13;
    this.hang(person, person.x + stance.neck[0] * size * facing, person.y + stance.neck[1] * size, size, outfit.scarf, phase, 0);
    // Heavier cloth stays down until the wind is strong.
    if (this.air.strength > 0.3) this.hang(person, person.x + stance.hip[0] * size * facing, person.y + stance.hip[1] * size, size * 0.92, outfit.hem, phase + 2, 0.24);
  }

  end(): void {
    for (let i = this.used; i < this.pool.length && this.pool[i]!.visible; i++) this.pool[i]!.setVisible(false).setActive(false);
  }

  private hang(person: Phaser.GameObjects.Sprite, x: number, y: number, size: number, color: number, phase: number, weight: number): void {
    const { strength, direction, time } = this.air;
    const lift = 1 - Math.exp(-2.7 * Math.max(0, strength - weight));
    const flutter = Math.sin(time * (3 + strength * 11) + phase) * (0.05 + strength * 0.2);
    const angle = lerp(HANGING, 0.08, lift) + flutter;

    const cloth = this.take();
    cloth.setPosition(x, y).setRotation(direction === 1 ? angle : Math.PI - angle);
    cloth.setScale(TOWN_SCALE * size * lerp(0.8, 1.15, lift), TOWN_SCALE * size).setDepth(person.depth - 1e-5).setTint(color);
    cloth.anims.timeScale = 0.4 + strength * 1.8;
  }

  private take(): Phaser.GameObjects.Sprite {
    let cloth = this.pool[this.used++];
    if (!cloth) {
      cloth = this.scene.add.sprite(0, 0, 'town', 'cloth-0').play({ key: 'cloth', startFrame: this.used % 6 });
      this.pool.push(cloth);
    } else if (!cloth.visible) cloth.setVisible(true).setActive(true);
    return cloth;
  }
}

/** Reads the "#rrggbb" colours in facts.json, darkened when wet. */
export const parseOutfit = ({ scarf, hem }: { scarf: string; hem: string }): Outfit => ({ scarf: parseInt(scarf.slice(1), 16), hem: parseInt(hem.slice(1), 16) });
