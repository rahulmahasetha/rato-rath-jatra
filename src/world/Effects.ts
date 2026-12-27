import type Phaser from 'phaser';
import type { Atmosphere } from './Atmosphere';
import { DEPTH, TEAM_LINE, TOWN_SCALE } from './layout';
import type { View } from './View';

/** Dust, smoke, petals, leaves and drops of water. Each kind is one emitter with a fixed limit of particles. */
export class Effects {
  private readonly dustEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly smokeEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly petalEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly splashEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly leafEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly dripEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly wispEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private petalsLeft = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly air: Atmosphere,
  ) {
    const emitter = (frame: string, depth: number, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) =>
      scene.add.particles(0, 0, 'town', { frame, emitting: false, ...config }).setDepth(depth);

    this.dustEmitter = emitter('puff', DEPTH.effects, {
      lifespan: { min: 450, max: 900 },
      speedX: { min: -110, max: 40 },
      speedY: { min: -60, max: -8 },
      scale: { start: 0.35, end: 1.1 },
      alpha: { start: 0.75, end: 0 },
      tint: [0xd9bfa8, 0xc9a890, 0xe6d3bf],
      maxParticles: 90,
    });
    this.smokeEmitter = emitter('puff', DEPTH.effects, {
      lifespan: 3200,
      speedX: { min: 2, max: 14 },
      speedY: { min: -34, max: -22 },
      scale: { start: 0.12, end: 0.75 },
      alpha: { start: 0.38, end: 0 },
      maxParticles: 60,
    });
    this.wispEmitter = emitter('puff', DEPTH.effects, {
      lifespan: { min: 900, max: 1700 },
      speedX: { onEmit: () => air.wind * 38 + (Math.random() - 0.5) * 8 },
      speedY: { min: -30, max: -18 },
      scale: { start: 0.05, end: 0.26 },
      alpha: { start: 0.55, end: 0 },
      tint: 0xe8edf2,
      maxParticles: 50,
    });
    this.petalEmitter = emitter('petal', DEPTH.effects, {
      lifespan: { min: 4200, max: 6500 },
      speedX: { min: -25, max: 45 },
      speedY: { min: 70, max: 130 },
      rotate: { start: 0, end: 540 },
      scale: TOWN_SCALE * 1.2,
      tint: [0xf2a51e, 0xffd873, 0xcf2e2e, 0xf2a51e],
      maxParticles: 130,
    });
    this.splashEmitter = emitter('splash', DEPTH.streetMarks, {
      lifespan: 260,
      scale: { start: 0.25, end: 0.8 },
      alpha: { start: 0.7, end: 0 },
      maxParticles: 50,
    });
    this.leafEmitter = emitter('leaf', DEPTH.effects, {
      lifespan: { min: 2600, max: 4200 },
      speedX: { onEmit: () => air.wind * (330 + Math.random() * 260) },
      speedY: { min: -30, max: 60 },
      rotate: { start: 0, end: 900 },
      scale: TOWN_SCALE,
      tint: [0x5c9e4e, 0x3f8449, 0xb98a2e, 0x8fae4a],
      maxParticles: 70,
    });
    this.dripEmitter = emitter('drop', DEPTH.effects, {
      lifespan: 520,
      speedX: { onEmit: () => air.wind * 40 },
      speedY: { min: 40, max: 70 },
      gravityY: 420,
      scale: TOWN_SCALE * 0.8,
      alpha: { start: 0.9, end: 0.4 },
      tint: 0xd8ecf6,
      maxParticles: 60,
    });
  }

  dust(x: number, y: number, amount: number): void {
    this.dustEmitter.emitParticleAt(x, y, amount);
  }

  smoke(x: number, y: number): void {
    this.smokeEmitter.emitParticleAt(x, y, 1);
  }

  /** Marigold petals fall for a while. */
  petals(seconds: number): void {
    this.petalsLeft = Math.max(this.petalsLeft, seconds);
  }

  /** A thread of smoke from a lamp that has gone out. */
  wisp(x: number, y: number): void {
    this.wispEmitter.emitParticleAt(x, y, 1);
  }

  /** A few petals thrown from a window. */
  tossPetals(x: number, y: number): void {
    this.petalEmitter.emitParticleAt(x, y, 3);
  }

  /** Water running off somebody's clothes. */
  drip(x: number, y: number): void {
    this.dripEmitter.emitParticleAt(x + (Math.random() - 0.5) * 20, y, 1);
  }

  clear(): void {
    this.petalsLeft = 0;
    for (const emitter of [this.dustEmitter, this.smokeEmitter, this.petalEmitter, this.leafEmitter, this.dripEmitter, this.splashEmitter, this.wispEmitter]) emitter.killAll();
  }

  update(dt: number, view: View): void {
    if (this.petalsLeft > 0) {
      this.petalsLeft -= dt;
      if (Math.random() < dt * 22) this.petalEmitter.emitParticleAt(view.left + Math.random() * view.width, Math.max(view.top, -80) - 10, 1);
    }
    const { strength, direction, wind, look } = this.air;
    this.smokeEmitter.setParticleGravity(wind * 55, 0);
    this.petalEmitter.setParticleGravity(wind * 60, 0);
    if (Math.random() < dt * 26 * Math.max(0, strength - 0.22)) {
      const upwind = direction === 1 ? view.left - 20 : view.right + 20;
      this.leafEmitter.emitParticleAt(upwind + direction * Math.random() * view.width * 0.6, TEAM_LINE - 60 - Math.random() * 300, 1);
    }
    if (look.rain > 0.05 && Math.random() < dt * 60 * look.rain) {
      this.splashEmitter.emitParticleAt(view.left + Math.random() * view.width, TEAM_LINE - 30 + Math.random() * 90, 1);
    }
  }
}
