import type Phaser from 'phaser';
import animations from '../assets/animations.json';
import cloudsUrl from '../assets/clouds.webp';
import crewAtlas from '../assets/crew.json';
import crewUrl from '../assets/crew.webp';
import farHillsUrl from '../assets/far-hills.webp';
import nearHillsUrl from '../assets/near-hills.webp';
import pavingUrl from '../assets/paving.webp';
import peopleAtlas from '../assets/people.json';
import peopleUrl from '../assets/people.webp';
import drizzleUrl from '../assets/drizzle.webp';
import rainUrl from '../assets/rain.webp';
import townAtlas from '../assets/town.json';
import townUrl from '../assets/town.webp';

interface AnimationFact {
  name: string;
  sheet: string;
  frames: number;
  rate: number;
  yoyo?: boolean;
}

const TILES = { clouds: cloudsUrl, 'far-hills': farHillsUrl, 'near-hills': nearHillsUrl, paving: pavingUrl, rain: rainUrl, drizzle: drizzleUrl };

/** Decodes all pictures in parallel and hands them to Phaser. */
export async function loadTextures(textures: Phaser.Textures.TextureManager): Promise<void> {
  const [people, crew, town, ...tiles] = await Promise.all([peopleUrl, crewUrl, townUrl, ...Object.values(TILES)].map(loadImage));
  textures.addAtlas('people', people!, peopleAtlas);
  textures.addAtlas('crew', crew!, crewAtlas);
  textures.addAtlas('town', town!, townAtlas);
  Object.keys(TILES).forEach((name, i) => textures.addImage(name, tiles[i]!));
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export function createAnimations(manager: Phaser.Animations.AnimationManager): void {
  for (const { name, sheet, frames, rate, yoyo = false } of animations as AnimationFact[]) {
    manager.create({
      key: name,
      frames: Array.from({ length: frames }, (_, i) => ({ key: sheet, frame: `${name}-${i}` })),
      frameRate: rate,
      repeat: -1,
      yoyo,
    });
  }
}
