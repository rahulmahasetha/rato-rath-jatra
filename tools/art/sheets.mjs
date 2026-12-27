// Decides what goes on each sprite sheet and how large it is drawn.
import * as chariot from './chariot.mjs';
import * as festival from './festival.mjs';
import * as props from './props.mjs';
import { rope, ROPE_LENGTH } from './rope.mjs';
import * as quarters from './quarters.mjs';
import * as town from './town.mjs';
import { outfits, peopleSheets } from './people.mjs';

/** Pixels per world unit. People are the most detailed, so they get the most. */
const PEOPLE_SCALE = 1.45;
const TOWN_SCALE = 1.5;

/** box = [left, top, right, bottom] around the drawing's origin, before empty edges are trimmed. */
const PERSON_BOX = [-52, -142, 66, 8];

const still = (name, box, draw) => ({ name, box, draw: () => draw });
const animated = (name, count, box, draw) => Array.from({ length: count }, (_, frame) => ({ name: `${name}-${frame}`, box, draw: () => draw(frame) }));

export const sheets = [
  ...Object.entries(peopleSheets).map(([name, list]) => ({
    name,
    scale: PEOPLE_SCALE,
    frames: list.flatMap(({ name: look, frames, box = PERSON_BOX, draw }) => animated(look, frames, box, draw)),
  })),
  {
    name: 'town',
    scale: TOWN_SCALE,
    frames: [
      still('wheel', [-40, -40, 40, 40], chariot.wheel()),
      ...Object.keys(chariot.DESIGNS).flatMap((design) => [
        still(`chariot-${design}`, [-112, -196, 220, -30], chariot.body(design)),
        ...Array.from({ length: chariot.SPIRE_SEGMENTS }, (_, i) => still(`spire-${design}-${i}`, [-72, -40, 72, 34], chariot.spireSegment(design, i))),
      ]),
      still('collar', [-46, -20, 46, 48], chariot.collar()),
      // Kept whole, because the game bends it along its length.
      { ...still('rope', [0, -8, ROPE_LENGTH, 8], rope()), trim: false },
      ...animated('finial', 6, [-22, -60, 98, 8], chariot.finial),
      ...town.HOUSES.map((house, i) => still(`house-${i}`, [-20, -260, 196, 2], town.house(house))),
      ...quarters.SHOPS.map((shop, i) => still(`shop-${i}`, [-22, -256, 156, 2], quarters.shop(shop))),
      ...quarters.OLD_HOUSES.map((house, i) => still(`old-${i}`, [-28, -210, 220, 2], quarters.oldHouse(house))),
      ...quarters.MODERN_HOUSES.map((house, i) => still(`modern-${i}`, [-12, -268, 170, 2], quarters.modernHouse(house))),
      still('gate', [-98, -186, 98, 2], quarters.courtyardGate()),
      still('chaitya', [-46, -116, 46, 2], quarters.chaitya()),
      still('garland', [-6, -8, 166, 70], quarters.garland()),
      still('stall', [-52, -106, 60, 2], quarters.marketStall()),
      still('stonetemple', [-106, -268, 106, 2], quarters.stoneTemple()),
      still('resthouse', [-114, -136, 114, 2], quarters.restHouse()),
      still('treeseat', [-70, -42, 70, 2], quarters.treeSeat()),
      still('jars', [-52, -36, 56, 2], quarters.waterJars()),
      still('pottery', [-58, -46, 60, 2], quarters.pottery()),
      still('mound', [-136, -168, 136, 2], quarters.grassMound()),
      still('teastall', [-66, -90, 66, 2], quarters.teaStall()),
      still('streetlamp', [-14, -200, 54, 2], quarters.streetLamp()),
      ...[3, 8].map((seed, i) => still(`bloom-${i}`, [-100, -240, 100, 2], quarters.floweringTree(seed))),
      ...festival.BANNERS.flatMap((colors, i) => animated(`banner${i}`, 4, [-8, -232, 46, 2], (frame) => festival.banner(colors, frame))),
      still('bunting', [-4, -4, 246, 52], festival.bunting()),
      still('arch', [-124, -212, 124, 2], festival.welcomeArch()),
      still('parasol', [-42, -188, 42, 2], festival.parasol()),
      still('temple-0', [-112, -272, 112, 2], town.temple(0)),
      still('temple-1', [-112, -272, 112, 2], town.temple(1)),
      still('stupa', [-124, -208, 124, 2], town.stupa()),
      ...animated('spout', 4, [-92, -98, 92, 12], town.waterSpout),
      ...[2, 5, 9].map((seed, i) => still(`tree-${i}`, [-110, -230, 110, 2], town.tree(seed))),
      still('pole', [-30, -334, 30, 2], town.wirePole()),
      ...[town.roadsideShrine, quarters.nicheShrine, quarters.waterShrine, quarters.roadShrine].map((draw, i) => still(`shrine-${i}`, [-56, -144, 56, 2], draw())),
      still('pavilion', [-66, -146, 66, 2], props.bellPavilion()),
      still('bell', [-32, -6, 32, 70], props.bigBell()),
      ...Array.from({ length: props.FLAG_STAGES }, (_, stage) => animated(`flags${stage}`, 4, [-6, -6, 230, 70], (frame) => props.flagLine(200, 22, 11, stage, frame))).flat(),
      ...animated('cloth', 6, [-2, -12, 38, 12], props.looseCloth),
      still('diya', [-14, -12, 16, 3], props.diya()),
      ...animated('flame', 8, [-10, -28, 10, 4], props.diyaFlame),
      still('glow', [-60, -60, 60, 60], props.glow()),
      { ...still('shade', [-120, 0, 120, 34], props.shade()), trim: false },
      still('shelter', [-22, -38, 22, 5], props.lampShelter()),
      still('lampstand', [-28, -76, 28, 2], props.lampStand()),
      still('ledge', [-60, -18, 60, 4], town.ledge()),
      ...animated('bird', 4, [-18, -14, 18, 12], props.bird),
      ...animated('pigeon', 4, [-24, -26, 24, 4], props.pigeon),
      still('incense', [-18, -36, 18, 6], props.incenseBowl()),
      still('offering', [-26, -20, 26, 6], props.offering()),
      still('bhoto', [-40, -40, 40, 30], props.bhoto()),
      still('pothole', [-52, -16, 52, 16], props.pothole()),
      still('petal', [-8, -8, 9, 8], props.petal()),
      still('leaf', [-10, -8, 11, 8], props.leaf()),
      still('drop', [-4, -7, 4, 6], props.drop()),
      still('puff', [-18, -18, 18, 18], props.puff()),
      still('splash', [-11, -5, 11, 5], props.splash()),
    ],
  },
];

/** Wide pictures that repeat sideways. Colours are added in the game, so one file suits every weather. */
export const tiles = [
  { name: 'far-hills', width: 1280, height: 300, art: town.farHills(1280, 300) },
  { name: 'near-hills', width: 1280, height: 220, art: town.nearHills(1280, 220) },
  { name: 'clouds', width: 1280, height: 160, art: town.clouds(1280) },
  { name: 'paving', width: 48, height: 34, scale: 2, art: town.paving(48, 34) },
  { name: 'rain', width: 256, height: 256, art: town.rain(256) },
  { name: 'drizzle', width: 512, height: 512, art: town.drizzle(512) },
];

/** Playback data the game needs, written next to the sheets. */
export const animations = [
  ...Object.entries(peopleSheets).flatMap(([sheet, list]) => list.map(({ name, frames, rate, yoyo }) => ({ name, sheet, frames, rate, yoyo }))),
  { name: 'finial', sheet: 'town', frames: 6, rate: 8 },
  { name: 'spout', sheet: 'town', frames: 4, rate: 9 },
  ...Array.from({ length: props.FLAG_STAGES }, (_, stage) => ({ name: `flags${stage}`, sheet: 'town', frames: 4, rate: 5 + stage * 3 })),
  ...festival.BANNERS.map((_, i) => ({ name: `banner${i}`, sheet: 'town', frames: 4, rate: 5 + i })),
  { name: 'cloth', sheet: 'town', frames: 6, rate: 10 },
  { name: 'flame', sheet: 'town', frames: 8, rate: 13 },
  { name: 'bird', sheet: 'town', frames: 4, rate: 11 },
  { name: 'pigeon', sheet: 'town', frames: 4, rate: 4 },
];

/** Facts about the drawings that the game needs in order to place things on them. */
export const facts = {
  buildings: Object.fromEntries(
    Object.entries({ house: town.HOUSES, shop: quarters.SHOPS, old: quarters.OLD_HOUSES, modern: quarters.MODERN_HOUSES }).map(([kind, list]) => [
      kind,
      list.map((building) => ({ width: building.width, windows: town.windowSills(building) })),
    ]),
  ),
  outfits,
  collarHalfWidth: chariot.COLLAR_HALF_WIDTH,
  rathDesigns: Object.keys(chariot.DESIGNS),
  lampStandWicks: props.LAMP_STAND_WICKS.map(([x, y]) => ({ x, y })),
};
