import Phaser from 'phaser';
import type { SoundEngine } from '../audio/SoundEngine';
import { LEVELS } from '../core/levels';
import type { Session } from '../core/Session';
import type { GameEvent } from '../core/types';
import { Ambience } from './Ambience';
import { Atmosphere } from './Atmosphere';
import { Backdrop } from './Backdrop';
import { ChariotView } from './ChariotView';
import { Devotees } from './Devotees';
import { Diyas } from './Diyas';
import { Effects } from './Effects';
import { DEPTH, GROUND, PEOPLE_SCALE, TEAM_LINE, TOWN_SCALE, UNITS_PER_METRE, WHEEL_LINE } from './layout';
import { Sky } from './Sky';
import { TeamsView } from './TeamsView';
import { THEMES, type RathDesign, type ThemeId } from './themes';
import { createAnimations, loadTextures } from './textures';
import { Town, type Mood } from './Town';
import { planTown } from './townPlan';
import { View } from './View';
import { StreetShine } from './WetStreet';
import { isDarkSky } from './weather';
import { WindCloth } from './WindCloth';
import { WiresView } from './WiresView';

export interface Framing {
  /** Where the chariot stands across the screen, from 0 (left) to 1 (right). */
  focus: number;
  /** CSS pixels at the bottom covered by controls. */
  controlsHeight: number;
}

export interface Detail {
  walkers: number;
  reflections: boolean;
}

/**
 * Draws one Session: the street, the people and the chariot.
 * It only reads the session, and reacts to the events it is given.
 */
export class TownScene extends Phaser.Scene {
  view!: View;
  private readonly air = new Atmosphere();
  private backdrop!: Backdrop;
  private cloth!: WindCloth;
  private diyas!: Diyas;
  private town!: Town;
  private devotees!: Devotees;
  private chariot!: ChariotView;
  private teams!: TeamsView;
  private wires!: WiresView;
  private effects!: Effects;
  private sky!: Sky;
  private shine!: StreetShine;
  private ambience!: Ambience;
  private bhoto!: { holder: Phaser.GameObjects.Image; vest: Phaser.GameObjects.Image };
  private moodLeft = 0;
  private untilThunder = 5;

  constructor(
    private readonly sound3d: SoundEngine,
    private readonly walkerCount: number,
    private readonly calmMotion: boolean,
    private readonly onReady: () => void,
    private readonly onFrame: (seconds: number) => void,
  ) {
    super('town');
  }

  async create(): Promise<void> {
    await loadTextures(this.textures);
    createAnimations(this.anims);
    this.view = new View(this.cameras.main);
    this.backdrop = new Backdrop(this);
    this.effects = new Effects(this, this.air);
    this.cloth = new WindCloth(this, this.air);
    this.diyas = new Diyas(this, this.air, this.effects);
    this.town = new Town(this, this.air, this.cloth, this.diyas);
    this.chariot = new ChariotView(this, this.air, this.diyas);
    this.teams = new TeamsView(this, this.chariot, this.air, this.cloth);
    this.wires = new WiresView(this);
    this.sky = new Sky(this, this.air);
    this.shine = new StreetShine(this, this.air, this.view, this.chariot);
    this.devotees = new Devotees(this, this.sound3d, this.air, this.cloth, this.walkerCount);
    this.ambience = new Ambience(this.town, this.devotees, this.sky, this.sound3d, this.effects, this.air);
    this.bhoto = {
      holder: this.add.image(0, 0, 'crew', 'bhotoholder-0').setScale(PEOPLE_SCALE * 0.84).setDepth(DEPTH.chariot + 0.45).setVisible(false),
      vest: this.add.image(0, 0, 'town', 'bhoto').setScale(TOWN_SCALE * 0.84).setDepth(DEPTH.chariot + 0.46).setVisible(false),
    };
    this.onReady();
  }

  /** Words over the sky must turn pale. */
  get hasDarkSky(): boolean {
    return isDarkSky(this.air.look);
  }

  /** True while the town dances at the end of the journey. */
  get isDancing(): boolean {
    return this.ambience.isCelebrating;
  }

  setStyle(theme: ThemeId, design: RathDesign): void {
    this.air.setTheme(THEMES[theme]);
    this.diyas.brightness = THEMES[theme].lamps;
    this.chariot.setDesign(design);
  }

  /** Builds the street for a session's level. */
  showLevel(session: Session): void {
    this.air.begin(session);
    this.effects.clear();
    this.backdrop.showLevel(session.level);
    this.town.build(planTown(session.level));
    this.wires.build(session.level);
    this.bhoto.holder.setVisible(false);
    this.bhoto.vest.setVisible(false);
    this.setMood('calm');
    this.ambience.begin();
  }

  /** @param playing shows the balance gauge and clears the street in front of the chariot */
  setFraming({ focus, controlsHeight }: Framing, playing: boolean): void {
    this.view.setFraming(focus, controlsHeight);
    this.chariot.showGauge(playing);
    this.devotees.showNear(!playing);
  }

  resizeView(width: number, height: number, pixelRatio: number): void {
    this.view.setScreen(width, height, pixelRatio);
  }

  /** Puts the camera and the people in place at once, for the start of a level. */
  settle(session: Session): void {
    const x = session.chariot.distance * UNITS_PER_METRE;
    this.view.snap();
    this.view.follow(0, x);
    this.devotees.scatter(this.view, x);
  }

  setDetail({ walkers, reflections }: Detail): void {
    this.devotees.limit(walkers);
    this.shine.allowed = reflections;
  }

  draw(session: Session, dt: number): void {
    const { chariot } = session;
    const x = chariot.distance * UNITS_PER_METRE;
    const { view, air } = this;
    view.follow(dt, x);
    air.update(dt, session);
    if (this.moodLeft > 0 && (this.moodLeft -= dt) <= 0) this.setMood('calm');

    if (air.takeLookChange()) this.backdrop.setWeather(air.look, air.streetTint);
    this.backdrop.resize(view);
    this.backdrop.update(dt, view);
    this.sky.update(dt, view);

    this.cloth.begin();
    this.diyas.begin();
    this.town.update(view, x);
    this.devotees.update(dt, view, x, chariot.speed * UNITS_PER_METRE);
    this.chariot.update(dt, x, chariot.lean, chariot.distance);
    this.teams.update(dt, x, session);
    this.cloth.end();
    this.diyas.end();

    const mirror = this.shine.update();
    mirror?.draw(view, air.look.sky, [...this.backdrop.reflected(), ...this.town.reflected()], this.chariot.reflected(), this.diyas.reflected());

    this.wires.update(x, view);
    this.effects.update(dt, view);
    this.ambience.update(dt, view, x, session);
    this.updateThunder(dt);
    if (this.bhoto.holder.visible) this.showVest(x);
  }

  react(event: GameEvent, session: Session): void {
    const x = session.chariot.distance * UNITS_PER_METRE;
    switch (event.type) {
      case 'heave':
        // Wet streets do not give off dust.
        if (this.air.wetness < 0.3) this.effects.dust(x - 70, WHEEL_LINE, event.perfect ? 9 : 4);
        break;
      case 'pothole':
        this.chariot.knock(90 + event.speed * 45);
        this.effects.dust(x, WHEEL_LINE, 12);
        this.shake(120, 0.004);
        break;
      case 'wire':
        if (!event.clear) {
          this.wires.snag(x);
          this.shake(140, 0.004);
        }
        break;
      case 'near-fall':
        this.setMood('alarm', 3);
        break;
      case 'saved':
      case 'blessing':
        this.setMood('cheer', 3.5);
        this.effects.petals(event.type === 'blessing' ? 3 : 1);
        break;
      case 'fallen':
        this.setMood('alarm');
        break;
      case 'arrived': {
        const isJourneysEnd = session.level === LEVELS[LEVELS.length - 1];
        this.setMood(isJourneysEnd ? 'joy' : 'cheer');
        if (isJourneysEnd) this.ambience.celebrate();
        this.effects.petals(20);
        break;
      }
    }
  }

  /** The moment the falling spire reaches the street. */
  showCrash(session: Session): void {
    const side = Math.sign(session.chariot.lean);
    const x = session.chariot.distance * UNITS_PER_METRE;
    for (let i = 0; i < 5; i++) this.effects.dust(x + side * (240 + i * 60), TEAM_LINE - 10, 9);
    this.chariot.knock(260);
    this.shake(420, 0.011);
  }

  /** Bhoto Jatra: an official on the chariot holds up the jewelled vest. */
  showBhoto(): void {
    this.bhoto.holder.setVisible(true);
    this.bhoto.vest.setVisible(true);
    this.effects.petals(600);
  }

  update(_time: number, milliseconds: number): void {
    if (this.view) this.onFrame(milliseconds / 1000);
  }

  /** Changes how the crowd behaves, for a few seconds or until told otherwise. */
  private setMood(mood: Mood, seconds = 0): void {
    this.moodLeft = seconds;
    this.town.setMood(mood);
    this.devotees.setMood(mood);
  }

  /** Lightning, then its thunder, and only in heavy rain. */
  private updateThunder(dt: number): void {
    const { look } = this.air;
    if (look.rain < 0.6 || (this.untilThunder -= dt) > 0) return;
    this.untilThunder = 18 - look.rain * 10 + Math.random() * 9;
    if (!this.calmMotion) this.sky.strike();
    this.sound3d.play('thunder', { x: Math.random() * 2 - 1, height: 1, depth: 0.8, gain: 0.8, echo: 0.2, delay: 0.5 + Math.random() });
  }

  private showVest(x: number): void {
    const sway = Math.sin(this.time.now * 0.0022);
    this.bhoto.holder.setPosition(x + 112, GROUND - 32);
    this.bhoto.vest.setPosition(x + 113 + sway * 3, GROUND - 158).setRotation(sway * 0.05 + this.air.sway(0.06, 1));
  }

  private shake(milliseconds: number, strength: number): void {
    if (!this.calmMotion) this.cameras.main.shake(milliseconds, strength);
  }
}
