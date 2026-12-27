import type { SoundEngine } from '../audio/SoundEngine';
import type { Session } from '../core/Session';
import type { Atmosphere } from './Atmosphere';
import type { Devotees } from './Devotees';
import type { Effects } from './Effects';
import { placeOf, type Place } from './places';
import type { Sky } from './Sky';
import { Gathering, isGust, soundscape } from './soundscape';
import type { Placed, Town } from './Town';
import type { Fixture } from './townPlan';
import type { View } from './View';

type CallName = 'templeBell' | 'conch' | 'vendor' | 'metalwork' | 'teaGlasses';

interface Call {
  /** The chariot must be this near, in world units. */
  reach: number;
  /** Seconds before it may sound again while the chariot is still near and moving. */
  again: number;
}

const CALLS: Record<CallName, Call> = {
  templeBell: { reach: 340, again: 5 },
  conch: { reach: 260, again: Infinity },
  vendor: { reach: 240, again: Infinity },
  metalwork: { reach: 230, again: Infinity },
  teaGlasses: { reach: 240, again: Infinity },
};
/** Calls wait for each other, so a bell, a conch and a trader never start together. */
const BETWEEN_CALLS = 3;
const RITUAL_REACH = 400;
const WATER_REACH = 520;
/** An onlooker notices the chariot at this distance. */
const NOTICED = 330;
const MOVING = 0.25;
const FEAST_SECONDS = 60;
const TICK = 0.25;

/**
 * Gives the visible town its voices. Nothing plays by itself: each sound is started by something the
 * player can see, such as people gathering, the chariot reaching a bell, or a gust.
 */
export class Ambience {
  private time = 0;
  private sinceCheck = 0;
  private quietUntil = 0;
  /** When each bell, conch or trader last sounded, and who has noticed the chariot. */
  private sounded = new Map<Fixture, number>();
  private noticed = new Set<Fixture>();
  private gathering = new Gathering();
  private feastLeft = 0;
  private untilApplause = 0;

  constructor(
    private readonly town: Town,
    private readonly devotees: Devotees,
    private readonly sky: Sky,
    private readonly sound: SoundEngine,
    private readonly effects: Effects,
    private readonly air: Atmosphere,
  ) {}

  /** A new street starts in silence. */
  begin(): void {
    this.sounded = new Map();
    this.noticed = new Set();
    this.gathering = new Gathering();
    this.quietUntil = this.feastLeft = 0;
    this.sinceCheck = TICK;
  }

  /** Starts the feast at the end of the journey. */
  celebrate(): void {
    this.feastLeft = FEAST_SECONDS;
    this.untilApplause = 0.6;
  }

  get isCelebrating(): boolean {
    return this.feastLeft > 0;
  }

  update(dt: number, view: View, chariotX: number, session: Session): void {
    this.time += dt;
    const isMoving = session.state === 'pulling' && session.chariot.speed > MOVING;
    for (const placed of this.town.visible) if (placed.fixture.sound === 'templeBell') this.swingBell(placed);
    if (this.isCelebrating) this.feast(dt);

    // Everything else can wait for a slower tick.
    this.sinceCheck += dt;
    if (this.sinceCheck < TICK) return;
    this.listen(view, chariotX, placeOf(session.level), isMoving);
    this.sinceCheck = 0;
  }

  private listen(view: View, chariotX: number, place: Place, isMoving: boolean): void {
    let newcomers = this.devotees.takeArrivals();
    const water = { nearness: 0, x: 0 };
    const ritual = { nearness: 0, x: 0 };
    for (const { fixture, sprite } of this.town.visible) {
      const across = view.across(fixture.x);
      const distance = Math.abs(fixture.x - chariotX);
      if (Math.abs(across) < 1.1) this.detail(fixture, distance);
      if (fixture.onlooker !== undefined && distance < NOTICED && !this.noticed.has(fixture)) {
        this.noticed.add(fixture);
        newcomers++;
      }
      // The ringer lets go of the rope when there is nobody to ring for.
      if (fixture.look === 'ringer') sprite.anims.timeScale = distance < CALLS.templeBell.reach && isMoving ? 1 : 0;

      switch (fixture.sound) {
        case undefined:
          break;
        case 'water':
          keepNearest(water, 1 - distance / WATER_REACH, across);
          break;
        case 'chant':
          keepNearest(ritual, 1.3 * (1 - distance / RITUAL_REACH), across);
          break;
        case 'roofBell':
          if (isGust(this.air.strength) && Math.abs(across) < 1.1 && Math.random() < 0.5) this.sound.play('roofBell', { x: across, depth: 0.6, height: 1, gain: 0.1, rate: 0.9 + Math.random() * 0.2, echo: 0.6 });
          break;
        case 'incense':
          if (Math.abs(across) < 1.1) this.effects.smoke(fixture.x, fixture.y - 30);
          break;
        default:
          if (isMoving && distance < CALLS[fixture.sound].reach) this.call(fixture, fixture.sound, across);
      }
    }

    const gathering = this.gathering.update(this.sinceCheck, newcomers, ritual.nearness > 0.3);
    const levels = soundscape({ gathering, crowd: place.crowd, ritual: ritual.nearness, water: water.nearness, wind: this.air.strength, rain: this.air.look.rain });
    this.sound.setLoop('murmur0', levels.murmur0);
    this.sound.setLoop('murmur1', levels.murmur1);
    this.sound.setLoop('chant', levels.chant, ritual.x);
    this.sound.setLoop('water', levels.water, water.x);
    this.sound.setLoop('rain', levels.rain);
    this.sound.setLoop('wind', levels.wind, -this.air.direction * 0.8);
    this.sound.setWindPitch(this.air.strength);

    const flock = this.sky.flockAcross(view);
    if (flock !== null && Math.random() < 0.14) this.sound.play(`bird${Math.floor(Math.random() * 3) as 0 | 1 | 2}`, { x: flock, height: 1, depth: 0.7, gain: 0.16 });
  }

  /** The town claps and cheers in turn, for as long as the feast lasts. */
  private feast(dt: number): void {
    this.feastLeft -= dt;
    if ((this.untilApplause -= dt) > 0) return;
    this.untilApplause = 5.5 + Math.random() * 3;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.sound.play('applause', { x: side * 0.5, depth: 0.5, gain: 0.5, echo: 0.35 });
    this.sound.play('cheer', { x: -side * 0.4, depth: 0.6, gain: 0.4, rate: 0.92 + Math.random() * 0.2, echo: 0.5, delay: 1.2 + Math.random() });
    if (Math.random() < 0.4) this.sound.play('templeBell', { x: side * 0.8, depth: 0.6, gain: 0.35, echo: 0.7, delay: 2.6 });
  }

  /** Petals from the windows as the chariot passes, and water dripping from wet people. */
  private detail(fixture: Fixture, distance: number): void {
    if (fixture.look.startsWith('window') && distance < 300 && Math.random() < 0.05) this.effects.tossPetals(fixture.x, fixture.y - 24);
    if (fixture.onlooker !== undefined && Math.random() < this.air.wetness * 0.45) this.effects.drip(fixture.x, fixture.y - 60 * fixture.scale);
  }

  private call(fixture: Fixture, name: CallName, x: number): void {
    const last = this.sounded.get(fixture) ?? -Infinity;
    if (this.time < this.quietUntil || this.time - last < CALLS[name].again) return;
    this.sounded.set(fixture, this.time);
    this.quietUntil = this.time + BETWEEN_CALLS;
    const { sound } = this;
    switch (name) {
      case 'templeBell':
        // The clapper strikes on the first two swings.
        sound.play('templeBell', { x, depth: 0.5, echo: 0.6, gain: 0.6, delay: 0.34 });
        sound.play('templeBell', { x, depth: 0.5, echo: 0.6, gain: 0.3, delay: 1.02 });
        break;
      case 'conch':
        sound.play('conch', { x, depth: 0.5, gain: 0.32, echo: 0.8 });
        break;
      case 'vendor':
        sound.play('vendor', { x, depth: 0.4, gain: 0.34, rate: 0.92 + Math.random() * 0.2, echo: 0.25 });
        break;
      case 'metalwork':
        for (const [i, delay] of [0, 0.3, 0.6, 1.05].entries()) sound.play('hammer', { x, depth: 0.5, gain: i === 3 ? 0.2 : 0.13, rate: 1 + (i % 2) * 0.06, echo: 0.3, delay });
        break;
      case 'teaGlasses':
        for (const delay of [0, 0.16, 0.7]) sound.play('hammer', { x, depth: 0.4, gain: 0.07, rate: 2.3 + Math.random() * 0.3, echo: 0.1, delay });
        break;
    }
  }

  /** Swings to rest after each pull of the rope. */
  private swingBell({ fixture, sprite }: Placed): void {
    const t = this.time - (this.sounded.get(fixture) ?? -Infinity);
    sprite.setRotation(t < 10 ? Math.sin(t * 4.6) * 0.34 * Math.exp(-t * 0.55) : 0);
  }
}

function keepNearest(best: { nearness: number; x: number }, nearness: number, x: number): void {
  if (nearness <= best.nearness) return;
  best.nearness = Math.min(1, nearness);
  best.x = x;
}
