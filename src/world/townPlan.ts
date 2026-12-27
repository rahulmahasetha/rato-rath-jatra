import facts from '../assets/facts.json';
import { LEVELS } from '../core/levels';
import { createRandom } from '../core/math';
import type { Level } from '../core/types';
import type { Exposure } from './flame';
import { GROUND, UNITS_PER_METRE } from './layout';
import { placesAround, type Landmark, type Place } from './places';

/** Something standing in the town. The plan is plain data; Town turns the visible part into sprites. */
export interface Fixture {
  x: number;
  y: number;
  sheet: 'town' | 'people' | 'crew';
  /** A single frame, or an animation when `animated` is set. */
  look: string;
  animated: boolean;
  scale: number;
  flip: boolean;
  /** Stretches the drawing to this width. */
  width?: number;
  /** In radians. */
  rotation?: number;
  layer: 'town' | 'detail' | 'shade' | 'bystander' | 'mark' | 'foreground';
  /** One of the eight townspeople. They face the chariot, pray as it nears, and share its joys and frights. */
  onlooker?: number;
  /** How an onlooker celebrates on the festival ground. */
  joy?: 'dance' | 'clap' | 'cheer' | 'pray';
  /** Comes out only once the journey is over, so nobody stands in the player's way. */
  atTheEnd?: boolean;
  /** Always turns to face the chariot. */
  facesChariot?: boolean;
  /** Lights a clay lamp here instead of placing a drawing. */
  lamp?: Exposure;
  /** Has a flame on each of the lamp stand's wicks. */
  wicks?: boolean;
  /** How it moves in the wind. */
  sways?: 'tree' | 'flags';
  /** Makes this sound from where it stands. */
  sound?: 'water' | 'chant' | 'roofBell' | 'templeBell' | 'incense' | 'conch' | 'vendor' | 'metalwork' | 'teaGlasses';
}

/** Everyone else is part of the crew: rope teams, priests and musicians. */
const TOWNSPEOPLE = /^(walk|watch|pray|cheer|alarm|window|plate|dance|clap)/;

/** The festival ground stretches this far on both sides of the last stop. */
const FESTIVAL_REACH = 900;

/** Lays out one level's street. The same level always gets the same town. */
export function planTown(level: Level): Fixture[] {
  const planner = new Planner(createRandom(hash(level.id)));
  const { before, here, after } = placesAround(level);
  const goal = level.length * UNITS_PER_METRE;
  const end = goal + 1500;

  let x = -1400;
  const landmarksUsed = new Map<Place, number>();
  const isLast = level === LEVELS[LEVELS.length - 1];
  while (x < end) {
    if (isLast && x > goal - FESTIVAL_REACH - 320 && x < goal + FESTIVAL_REACH) x = goal + FESTIVAL_REACH;
    const place = x < -320 ? before : x < goal ? here : after;
    const used = landmarksUsed.get(place) ?? 0;
    landmarksUsed.set(place, used + 1);
    x += planner.landmark(place.landmarks[used % place.landmarks.length]!, x);
    const [least, most] = place.buildingsBetween;
    const count = least + Math.floor(planner.random() * (most - least + 1));
    for (let i = 0; i < count; i++) x += planner.random() < place.treeShare ? planner.tree(place, x) : planner.building(place, x);
  }
  if (isLast) {
    planner.bystanders(-1400, goal - FESTIVAL_REACH);
    planner.festivalGround(goal);
    planner.bystanders(goal + FESTIVAL_REACH, end);
  } else planner.bystanders(-1400, end);

  for (const hazard of level.hazards) {
    const at = hazard.at * UNITS_PER_METRE;
    if (hazard.kind === 'pothole') planner.add({ x: at, y: GROUND + 22, look: 'pothole', layer: 'mark', scale: 1.15 });
    if (hazard.kind === 'shrine') planner.blessing(here.shrine, at, (hazard.length ?? 0) * UNITS_PER_METRE);
  }
  return planner.fixtures.sort((a, b) => a.x - b.x);
}

class Planner {
  readonly fixtures: Fixture[] = [];
  private lastKind = 0;

  constructor(readonly random: () => number) {}

  add(fixture: Partial<Fixture> & Pick<Fixture, 'x' | 'look'>): void {
    this.fixtures.push({ y: GROUND, sheet: 'town', animated: false, scale: 1, flip: false, layer: 'town', ...fixture });
  }

  person(x: number, look: string, extra: Partial<Fixture> = {}): void {
    const sheet = TOWNSPEOPLE.test(look) ? 'people' : 'crew';
    this.add({ x, y: GROUND + 4, look, sheet, animated: true, layer: 'bystander', scale: 0.72, ...extra });
  }

  flags(place: Partial<Fixture> & Pick<Fixture, 'x'>): void {
    this.add({ look: 'flags0', animated: true, layer: 'detail', sways: 'flags', ...place });
  }

  /** Soft shade on the street at the foot of a building. */
  shade(x: number, width: number): void {
    this.add({ x, look: 'shade', layer: 'shade', width: width + 44 });
  }

  /** A clay oil lamp. `y` is where it stands. */
  diya(x: number, y: number, scale: number, lamp: Exposure, layer: Fixture['layer']): void {
    this.add({ x, y, look: 'diya', scale, lamp, layer });
  }

  /** A stone ledge with a row of lamps. */
  ledge(x: number): void {
    this.add({ x, y: GROUND + 1, look: 'ledge', layer: 'detail' });
    const lamps = 3 + Math.floor(this.random() * 2);
    for (let i = 0; i < lamps; i++) this.diya(x - 44 + (i * 88) / (lamps - 1), GROUND - 14, 0.72, 'open', 'detail');
  }

  /** Each of these returns how much street it used. */
  building(place: Place, x: number): number {
    const kinds = facts.buildings[place.buildings];
    // Never the same building twice in a row.
    this.lastKind = (this.lastKind + 1 + Math.floor(this.random() * (kinds.length - 1))) % kinds.length;
    const { width, windows } = kinds[this.lastKind]!;
    const left = x + place.gap / 2;
    const look = `${place.buildings}-${this.lastKind}`;
    // The brass shop is also the metalworker's.
    this.add({ x: left, look, ...(look === 'shop-0' && { sound: 'metalwork' }) });
    this.shade(left + width / 2, width);
    // Families lean out of their windows with folded hands.
    for (const sill of windows) {
      if (this.random() < 0.4) this.diya(left + sill.x + (this.random() < 0.5 ? -7 : 7), GROUND + sill.y, 0.62, 'window', 'detail');
      if (this.random() > 0.42) continue;
      this.person(left + sill.x, `window${Math.floor(this.random() * 8)}`, { y: GROUND + sill.y, scale: 0.56, layer: 'detail', facesChariot: true });
    }
    this.doorstep(place, left, width);
    if (place.overhead === 'garland' && this.random() < 0.6) this.add({ x: left + width / 2 - 40, y: GROUND - 118 - this.random() * 30, look: 'garland', layer: 'detail', scale: 0.9 + this.random() * 0.3 });
    return width + place.gap;
  }

  /** Lamps on a ledge outside a house, on a shop's counter, or along a porch. */
  private doorstep(place: Place, left: number, width: number): void {
    switch (place.buildings) {
      case 'shop':
        for (const at of [0.08, 0.92]) this.diya(left + width * at, GROUND - 17, 0.62, 'indoors', 'detail');
        break;
      case 'old':
        for (let at = 28; at < width - 14; at += 42) if (this.random() < 0.6) this.diya(left + at, GROUND - 10, 0.66, 'indoors', 'detail');
        break;
      default:
        if (this.random() < 0.55) this.ledge(left + width / 2);
    }
  }

  tree(place: Place, x: number): number {
    this.add({ x: x + 60, look: place.trees[Math.floor(this.random() * place.trees.length)]!, scale: 0.95 + this.random() * 0.25, sways: 'tree' });
    if (place.overhead === 'flags' && this.random() < 0.6) this.flags({ x: x - 40, y: GROUND - 170 });
    return 120;
  }

  landmark(kind: Landmark, x: number): number {
    switch (kind) {
      case 'temple':
        this.add({ x: x + 130, look: `temple-${this.random() < 0.5 ? 0 : 1}`, scale: 1.05, sound: 'roofBell' });
        this.shade(x + 130, 190);
        this.person(x + 60, 'aarti', { y: GROUND + 14, scale: 0.8 });
        this.add({ x: x + 104, y: GROUND + 16, look: 'lampstand', layer: 'bystander', scale: 0.8, wicks: true });
        for (const step of [-78, -58, 58, 78]) this.diya(x + 130 + step, GROUND - 21, 0.7, 'open', 'detail');
        this.person(x + 190, 'pray4', { y: GROUND + 12, scale: 0.78, flip: true });
        this.person(x + 226, 'conch', { y: GROUND + 14, scale: 0.8, flip: true, sound: 'conch' });
        return 262;
      case 'stupa':
        this.add({ x: x + 160, look: 'stupa', scale: 1.15 });
        this.shade(x + 160, 270);
        this.flags({ x: x + 160, y: GROUND - 230, scale: 1.3, rotation: 0.95 });
        this.flags({ x: x + 160, y: GROUND - 230, scale: 1.3, rotation: -0.95, flip: true });
        this.person(x + 70, 'chant', { y: GROUND + 14, scale: 0.8, sound: 'chant' });
        this.add({ x: x + 116, y: GROUND + 16, look: 'incense', layer: 'bystander', sound: 'incense', scale: 0.9 });
        for (const step of [-104, -64, 64, 104]) this.diya(x + 160 + step, GROUND - 15, 0.72, 'open', 'detail');
        this.person(x + 170, 'pray2', { flip: true });
        this.person(x + 214, 'plate1', { flip: true });
        return 330;
      case 'spout':
        this.add({ x: x + 100, look: 'spout', animated: true, scale: 1.05, sound: 'water' });
        this.shade(x + 100, 186);
        this.person(x + 28, 'plate0', { y: GROUND + 12, scale: 0.76 });
        this.person(x + 176, 'pray5', { y: GROUND + 12, scale: 0.76, flip: true });
        this.add({ x: x + 236, y: GROUND + 8, look: 'jars', layer: 'bystander', scale: 0.84 });
        return 286;
      case 'pavilion':
        this.add({ x: x + 80, look: 'pavilion', scale: 0.95, y: GROUND + 4 });
        this.shade(x + 80, 110);
        this.add({ x: x + 80, y: GROUND + 4 - 108 * 0.95, look: 'bell', layer: 'detail', scale: 0.95, sound: 'templeBell' });
        this.person(x + 60, 'ringer', { y: GROUND + 8, scale: 0.8 });
        this.person(x + 150, 'drum', { y: GROUND + 12, scale: 0.78 });
        this.person(x + 206, 'cymbals', { y: GROUND + 12, scale: 0.78 });
        return 250;
      case 'gate':
        this.add({ x: x + 100, look: 'gate', sound: 'roofBell' });
        this.shade(x + 100, 160);
        for (const side of [-1, 1]) this.diya(x + 100 + side * 38, GROUND - 1, 0.8, 'indoors', 'detail');
        this.person(x + 18, 'pray1', { y: GROUND + 12, scale: 0.78 });
        this.person(x + 176, 'aarti', { y: GROUND + 14, scale: 0.8, flip: true });
        return 212;
      case 'chaitya':
        this.add({ x: x + 70, look: 'chaitya', scale: 1.15 });
        this.shade(x + 70, 84);
        for (const step of [-38, -20, 20, 38]) this.diya(x + 70 + step, GROUND - 11, 0.7, 'open', 'detail');
        this.person(x + 6, 'chant', { y: GROUND + 14, scale: 0.8, sound: 'chant' });
        this.add({ x: x + 34, y: GROUND + 16, look: 'incense', layer: 'bystander', sound: 'incense', scale: 0.8 });
        this.person(x + 134, 'pray6', { y: GROUND + 10, scale: 0.76, flip: true });
        return 160;
      case 'market':
        for (const at of [50, 164]) {
          this.person(x + at + 24, `watch${at === 50 ? 3 : 6}`, { y: GROUND - 2, scale: 0.68, layer: 'detail', facesChariot: true });
          this.add({ x: x + at, y: GROUND + 5, look: 'stall', layer: 'bystander', scale: 1.02, sound: 'vendor' });
          this.shade(x + at + 4, 84);
        }
        return 226;
      case 'stoneTemple':
        this.add({ x: x + 116, look: 'stonetemple', scale: 1.06, sound: 'roofBell' });
        this.shade(x + 116, 204);
        for (const step of [-80, -52, 52, 80]) this.diya(x + 116 + step, GROUND - 20, 0.7, 'open', 'detail');
        this.person(x + 48, 'conch', { y: GROUND + 14, scale: 0.8, sound: 'conch' });
        this.person(x + 172, 'pray2', { y: GROUND + 12, scale: 0.78, flip: true });
        return 236;
      case 'restHouse':
        this.add({ x: x + 120, look: 'resthouse' });
        this.shade(x + 120, 180);
        this.person(x + 78, 'drum', { y: GROUND - 18, scale: 0.62, layer: 'detail' });
        this.person(x + 120, 'cymbals', { y: GROUND - 18, scale: 0.62, layer: 'detail' });
        this.person(x + 160, 'chant', { y: GROUND - 18, scale: 0.66, layer: 'detail', flip: true, sound: 'chant' });
        for (const at of [44, 100, 140, 196]) this.diya(x + at, GROUND - 19, 0.66, 'indoors', 'detail');
        return 242;
      case 'sacredTree':
        this.add({ x: x + 84, y: GROUND - 20, look: 'tree-1', scale: 1.3, sways: 'tree' });
        this.add({ x: x + 84, look: 'treeseat', scale: 1.05, layer: 'detail' });
        this.shade(x + 84, 132);
        for (const at of [-48, -28, 28, 48]) this.diya(x + 84 + at, GROUND - 26, 0.68, 'open', 'detail');
        this.person(x + 10, 'pray3', { y: GROUND + 10, scale: 0.76 });
        return 176;
      case 'potter':
        this.person(x + 66, 'watch4', { y: GROUND - 2, scale: 0.7, layer: 'detail', facesChariot: true });
        this.add({ x: x + 62, y: GROUND + 6, look: 'pottery', layer: 'bystander', scale: 1.05 });
        this.shade(x + 62, 100);
        return 130;
      case 'mound':
        this.add({ x: x + 150, look: 'mound', scale: 1.08 });
        this.shade(x + 150, 280);
        this.flags({ x: x + 150, y: GROUND - 172, scale: 0.95, rotation: 0.8 });
        this.flags({ x: x + 150, y: GROUND - 172, scale: 0.95, rotation: -0.8, flip: true });
        for (const step of [-90, -50, 50, 90]) this.diya(x + 150 + step, GROUND - 19, 0.72, 'open', 'detail');
        this.person(x + 60, 'chant', { y: GROUND + 14, scale: 0.8, sound: 'chant' });
        this.add({ x: x + 104, y: GROUND + 16, look: 'incense', layer: 'bystander', sound: 'incense', scale: 0.9 });
        this.person(x + 214, 'plate1', { y: GROUND + 8, flip: true });
        return 316;
      case 'teaStall':
        this.add({ x: x + 76, look: 'teastall', scale: 1.12, sound: 'teaGlasses' });
        this.shade(x + 76, 112);
        this.diya(x + 118, GROUND - 38, 0.66, 'indoors', 'detail');
        this.person(x + 14, 'watch0', { y: GROUND + 8, facesChariot: true });
        this.person(x + 146, 'watch5', { y: GROUND + 8, facesChariot: true });
        return 168;
      case 'streetLamp':
        this.add({ x: x + 14, y: GROUND + 2, look: 'streetlamp', scale: 1.1 });
        return 70;
    }
  }

  bystanders(from: number, to: number): void {
    for (let x = from; x < to; x += 62 + this.random() * 70) {
      const onlooker = Math.floor(this.random() * 8);
      this.person(x, `watch${onlooker}`, { onlooker, facesChariot: true, scale: 0.68 + this.random() * 0.1 });
    }
  }

  /** Jawalakhel: temples, shrines and banners all around the place where the chariot stops, and everybody dancing. */
  festivalGround(goal: number): void {
    const build = (offset: number, look: string, scale: number, width: number, extra: Partial<Fixture> = {}) => {
      this.add({ x: goal + offset, look, scale, ...extra });
      this.shade(goal + offset, width);
    };
    build(-790, 'temple-1', 1.05, 190, { sound: 'roofBell' });
    build(-600, 'shrine-1', 1.1, 100);
    build(-430, 'stonetemple', 1.08, 210);
    build(-216, 'temple-0', 1.22, 224, { sound: 'roofBell' });
    build(0, 'arch', 1.2, 60);
    build(222, 'temple-1', 1.22, 224, { sound: 'roofBell' });
    build(420, 'chaitya', 1.2, 90);
    build(590, 'stonetemple', 1.02, 200);
    build(770, 'shrine-3', 1.15, 100);
    for (const [temple, steps] of [[-790, 21], [-430, 20], [-216, 24], [222, 24], [590, 20]] as const) for (const step of [-84, -60, 60, 84]) this.diya(goal + temple + step, GROUND - steps, 0.7, 'open', 'detail');

    // Banners stand between the temples, with bunting and marigolds from pole to pole.
    [-880, -690, -520, -325, -120, 118, 328, 500, 690, 860].forEach((offset, i) => {
      this.add({ x: goal + offset, y: GROUND + 2, look: `banner${i % 3}`, animated: true, layer: 'detail', scale: 1.05 });
      if (i % 2 === 0) this.add({ x: goal + offset, y: GROUND - 196, look: 'bunting', layer: 'detail', scale: 0.84 });
      else this.add({ x: goal + offset, y: GROUND - 150, look: 'garland', layer: 'detail', scale: 1.2 });
    });
    for (const offset of [-150, 156]) this.add({ x: goal + offset, y: GROUND + 6, look: 'parasol', layer: 'bystander', scale: 1.05 });

    this.person(goal - 262, 'aarti', { y: GROUND + 14, scale: 0.8 });
    this.person(goal + 268, 'aarti', { y: GROUND + 14, scale: 0.8, flip: true });
    this.person(goal - 470, 'conch', { y: GROUND + 14, scale: 0.8, sound: 'conch' });
    this.person(goal - 560, 'drum', { y: GROUND + 14, scale: 0.8 });
    this.person(goal - 516, 'cymbals', { y: GROUND + 14, scale: 0.8 });
    this.person(goal + 470, 'drum', { y: GROUND + 14, scale: 0.8, flip: true });
    this.person(goal + 516, 'cymbals', { y: GROUND + 14, scale: 0.8, flip: true });

    const joys = ['dance', 'clap', 'cheer', 'dance', 'pray', 'clap', 'dance'] as const;
    const row = (gap: number, spread: number, place: Partial<Fixture>) => {
      for (let x = goal - FESTIVAL_REACH, i = 0; x < goal + FESTIVAL_REACH; x += gap + this.random() * spread, i++) {
        // Nobody in front stands before the chariot.
        if (place.atTheEnd && Math.abs(x - goal - 40) < 150) continue;
        const onlooker = Math.floor(this.random() * 8);
        this.person(x, `watch${onlooker}`, { onlooker, joy: joys[(i * 3 + onlooker) % joys.length], facesChariot: true, ...place, scale: (place.scale ?? 0.7) + this.random() * 0.07 });
      }
    };
    row(44, 34, { y: GROUND, scale: 0.6, layer: 'detail' });
    row(40, 32, { y: GROUND + 6, scale: 0.7 });
    row(74, 46, { y: GROUND + 98, scale: 0.92, layer: 'foreground', atTheEnd: true });
  }

  /** A roadside shrine with a row of lamps along the stretch to pass without wobbling. */
  blessing(shrine: string, x: number, length: number): void {
    const middle = x + length / 2;
    this.add({ x: middle, y: GROUND + 6, look: shrine, scale: 1.1 });
    this.shade(middle, 100);
    this.person(middle - 74, 'aarti', { y: GROUND + 14, scale: 0.8 });
    this.person(middle + 78, 'chant', { y: GROUND + 14, scale: 0.8, flip: true, sound: 'chant' });
    this.add({ x: middle + 44, y: GROUND + 14, look: 'offering', layer: 'bystander', scale: 0.9 });
    for (let lampX = x; lampX <= x + length; lampX += 46) this.diya(lampX, GROUND + 90, 0.95, 'open', 'foreground');
  }
}

const hash = (text: string): number => [...text].reduce((value, letter) => Math.imul(value ^ letter.charCodeAt(0), 16777619), 2166136261);
