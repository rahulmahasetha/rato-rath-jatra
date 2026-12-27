import { LEVELS } from '../core/levels';
import type { Level } from '../core/types';

export type Landmark = 'stupa' | 'temple' | 'pavilion' | 'gate' | 'chaitya' | 'market' | 'spout' | 'stoneTemple' | 'restHouse' | 'sacredTree' | 'potter' | 'mound' | 'teaStall' | 'streetLamp';

/** What one stretch of the route looks like. */
export interface Place {
  /** Which set of buildings lines the street. */
  buildings: 'house' | 'shop' | 'old' | 'modern';
  /** Space between buildings. */
  gap: number;
  trees: readonly string[];
  /** How often a tree stands where a building could. */
  treeShare: number;
  /** These come round in this order, with a few buildings between them. */
  landmarks: readonly Landmark[];
  buildingsBetween: readonly [least: number, most: number];
  /** What hangs over the street. */
  overhead: 'flags' | 'garland' | null;
  /** The drawing for the shrine that gives a blessing. */
  shrine: string;
  /** The hazy shapes behind the houses. */
  skyline: readonly string[];
  /** How loudly people talk as they gather. */
  crowd: number;
  /** Colours the paving. */
  street: number;
}

const PLACES: Record<string, Place> = {
  /** Brick family houses, trees and prayer flags around the stupa. */
  pulchowk: {
    buildings: 'house',
    gap: 30,
    trees: ['tree-0', 'tree-1', 'tree-2'],
    treeShare: 0.24,
    landmarks: ['stupa', 'temple', 'pavilion', 'temple'],
    buildingsBetween: [3, 5],
    overhead: 'flags',
    shrine: 'shrine-0',
    skyline: ['house-0', 'tree-1', 'house-3', 'temple-0', 'house-2', 'house-1'],
    crowd: 0.2,
    street: 0xffffff,
  },
  /** A crowded bazaar: tall, painted shop houses, courtyard gates and marigolds overhead. */
  gabahal: {
    buildings: 'shop',
    gap: 12,
    trees: [],
    treeShare: 0,
    landmarks: ['gate', 'market', 'chaitya', 'market'],
    buildingsBetween: [3, 4],
    overhead: 'garland',
    shrine: 'shrine-1',
    skyline: ['shop-0', 'shop-3', 'shop-2', 'gate', 'shop-4', 'shop-1'],
    crowd: 0.36,
    street: 0xffe8d4,
  },
  /** The old quarter: carved windows, pillared porches, stone taps, potters and a stone temple. */
  sundhara: {
    buildings: 'old',
    gap: 44,
    trees: ['tree-0', 'tree-2'],
    treeShare: 0.1,
    landmarks: ['spout', 'stoneTemple', 'potter', 'restHouse', 'sacredTree'],
    buildingsBetween: [2, 3],
    overhead: null,
    shrine: 'shrine-2',
    skyline: ['old-0', 'stonetemple', 'old-3', 'tree-1', 'old-1', 'old-2'],
    crowd: 0.18,
    street: 0xdcf0ea,
  },
  /** The wide road out of the old city: plastered houses, balconies, tea stalls and trees in flower. */
  lagankhel: {
    buildings: 'modern',
    gap: 52,
    trees: ['bloom-0', 'bloom-1'],
    treeShare: 0.34,
    landmarks: ['mound', 'streetLamp', 'teaStall', 'pavilion', 'streetLamp'],
    buildingsBetween: [2, 3],
    overhead: null,
    shrine: 'shrine-3',
    skyline: ['modern-0', 'bloom-0', 'modern-2', 'bloom-1', 'modern-1', 'tree-1'],
    crowd: 0.27,
    street: 0xc8ece8,
  },
};

export const placeOf = (level: Level | undefined): Place => PLACES[level?.id ?? ''] ?? PLACES.pulchowk!;

/** The street behind the start still belongs to the last stretch, and the street past the end to the next. */
export function placesAround(level: Level): { before: Place; here: Place; after: Place } {
  const index = LEVELS.indexOf(level);
  const here = placeOf(level);
  return { before: index > 0 ? placeOf(LEVELS[index - 1]) : here, here, after: LEVELS[index + 1] ? placeOf(LEVELS[index + 1]) : here };
}
