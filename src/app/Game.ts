import Phaser from 'phaser';
import { RopeTension } from '../audio/RopeTension';
import type { SoundEngine } from '../audio/SoundEngine';
import { Autopilot } from '../core/Autopilot';
import { distanceBefore, JOURNEY_LENGTH, LEVELS, STOPS } from '../core/levels';
import { RESTING_LEAN, Session } from '../core/Session';
import { NO_INPUT, type FallCause, type GameEvent, type PlayerInput } from '../core/types';
import { Controls } from '../input/Controls';
import { Help, type Topic } from '../ui/Help';
import { StylePicker } from '../ui/StylePicker';
import { loadSaved, save } from '../ui/storage';
import { formatScore, Ui, type Action, type Screen } from '../ui/Ui';
import { UNITS_PER_METRE } from '../world/layout';
import { TownScene } from '../world/TownScene';
import { playCues } from './cues';
import { arrivalText, fallReason, noticeFor, pointsFor, TUTORIAL } from './messages';
import { MOST_WALKERS, Quality } from './Quality';

/** Time runs slower while the spire falls, so the player can see what happened. */
const FALL_TIME_SCALE = 0.75;
const REACTION_DELAY = 1.1;

/** Runs the game: moves between screens and connects input, rules, picture and sound. */
export class Game {
  private readonly scene: TownScene;
  private readonly phaser: Phaser.Game;
  private readonly controls: Controls;
  private readonly ropes: RopeTension;
  private readonly help = new Help();
  private readonly styles = new StylePicker(loadSaved(), ({ theme, rath }) => {
    save({ theme, rath });
    this.scene.setStyle(theme, rath);
  });
  private readonly quality = new Quality((step) => {
    this.resize();
    this.scene.setDetail(step);
  });

  private screen: Screen = 'loading';
  private levelIndex = 0;
  private session = new Session(LEVELS[0]!);
  private autopilot: Autopilot | null = new Autopilot();
  private levelStartScore = 0;
  private savesBefore = 0;
  private bestCombo = 0;
  private fallCause: FallCause = 'sway';
  private endingLeft = 0;
  private crashed = false;
  private tutorialStep = 0;
  /** The screen that Help or Styles was opened from, to go back to. */
  private returnTo: Screen = 'menu';

  constructor(
    private readonly ui: Ui,
    private readonly sound: SoundEngine,
    canvas: HTMLCanvasElement,
  ) {
    this.ropes = new RopeTension(sound);
    this.controls = new Controls((action, down) => ui.setHeld(action, down));
    for (const [action, button] of Object.entries(ui.controls)) this.controls.bindButton(button, action as keyof typeof ui.controls);

    const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene = new TownScene(sound, MOST_WALKERS, calmMotion, () => this.ready(), (dt) => this.frame(dt));
    this.phaser = new Phaser.Game({
      type: hasWebGl() ? Phaser.WEBGL : Phaser.CANVAS,
      canvas,
      scene: this.scene,
      scale: { mode: Phaser.Scale.NONE, width: window.innerWidth, height: window.innerHeight },
      render: { powerPreference: 'high-performance', antialias: true },
      // The page handles input and sound, so Phaser only has to draw.
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      audio: { noAudio: true },
      banner: false,
    });

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (event) => {
      if (event.code !== 'Escape' && event.code !== 'KeyP') return;
      if (this.screen === 'help' || this.screen === 'styles') return this.goBack();
      if (this.screen === 'playing') this.act('pause');
      else if (this.screen === 'paused') this.act('resume');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.screen === 'playing') this.act('pause');
      if (!this.isFrozen) sound.setPaused(document.hidden);
    });
  }

  act(action: Action): void {
    switch (action) {
      case 'start':
        return this.startLevel(0, 0);
      case 'continue':
        return this.startLevel(loadSaved().furthestLevel, 0);
      case 'retry':
        return this.startLevel(this.levelIndex, this.levelStartScore);
      case 'next':
        return this.levelIndex + 1 < LEVELS.length ? this.startLevel(this.levelIndex + 1, this.session.scoring.score) : this.startLevel(0, 0);
      case 'help':
        return this.openHelp('play');
      case 'route-help':
        return this.openHelp('route');
      case 'close-help':
        return this.goBack();
      case 'styles':
        this.leaveFor('styles');
        return this.show('styles');
      case 'close-styles':
        return this.goBack();
      case 'menu':
        return this.showMenu();
      case 'pause':
        this.controls.releaseAll();
        this.sound.setPaused(true);
        return this.show('paused');
      case 'resume':
        this.sound.setPaused(false);
        return this.show('playing');
      case 'sound': {
        const { muted } = save({ muted: !this.sound.isMuted });
        this.sound.setMuted(muted);
        return this.ui.setSound(!muted);
      }
    }
  }

  /** True while the game behind the screen stands still. */
  private get isFrozen(): boolean {
    const isAside = this.screen === 'help' || this.screen === 'styles';
    return this.screen === 'paused' || (isAside && (this.returnTo === 'playing' || this.returnTo === 'paused'));
  }

  private openHelp(topic: Topic): void {
    this.leaveFor('help');
    this.help.open(topic, this.returnTo === 'menu' ? null : this.levelIndex);
    this.show('help');
  }

  /** Remembers where to come back to, and stops the game's sound if it was being played. */
  private leaveFor(screen: 'help' | 'styles'): void {
    if (this.screen === screen) return;
    this.returnTo = this.screen;
    if (this.screen === 'playing') this.sound.setPaused(true);
  }

  private goBack(): void {
    if (this.returnTo === 'playing') this.sound.setPaused(false);
    this.show(this.returnTo);
  }

  private ready(): void {
    const { theme, rath } = loadSaved();
    this.scene.setStyle(theme, rath);
    this.resize();
    this.showMenu();
  }

  /** The menu shows the real game being played by the autopilot. */
  private showMenu(): void {
    this.sound.setPaused(false);
    const { bestScore, furthestLevel } = loadSaved();
    this.ui.setBest(bestScore);
    this.ui.labelAction('continue', furthestLevel > 0 ? `Continue from ${LEVELS[furthestLevel]!.from}` : null);
    this.show('menu');
    this.restartAttract();
  }

  /** Starts the autopilot again without disturbing whatever screen is in front. */
  private restartAttract(): void {
    this.beginSession(0, 0);
    this.autopilot = new Autopilot();
    this.scene.settle(this.session);
  }

  private startLevel(index: number, score: number): void {
    if (index === 0 && score === 0) this.savesBefore = this.bestCombo = 0;
    this.beginSession(index, score);
    this.autopilot = null;
    this.tutorialStep = index === 0 && loadSaved().furthestLevel === 0 ? 0 : TUTORIAL.length;
    this.ui.setStops(STOPS, index);
    this.ui.setText('journey', `of ${JOURNEY_LENGTH} m`);
    this.ui.setText('stretch', `${this.session.level.from} to ${this.session.level.to}`);
    this.show('playing');
    this.scene.settle(this.session);
    this.ui.praise(this.session.level.from);
  }

  private beginSession(index: number, score: number): void {
    this.levelIndex = index;
    this.levelStartScore = score;
    this.session = new Session(LEVELS[index]!, score);
    this.crashed = false;
    this.endingLeft = 0;
    this.scene.showLevel(this.session);
  }

  private show(screen: Screen): void {
    this.screen = screen;
    this.controls.enabled = screen === 'playing';
    if (screen !== 'playing') this.controls.releaseAll();
    this.ui.show(screen);
    this.frameScene();
  }

  /** Chooses where the chariot stands, so it never hides behind the words. */
  private frameScene(): void {
    // These cover the town, which stays as it was.
    if (this.screen === 'paused' || this.screen === 'help') return;
    const isWide = window.innerWidth > window.innerHeight * 1.2;
    const playing = this.screen === 'playing';
    const panel = this.screen === 'styles' ? this.styles.place : null;
    const controlsHeight = playing ? this.ui.controlsHeight : panel?.side === 'bottom' ? panel.height : 0;
    let focus = 0.5;
    if (panel?.side === 'right') focus = 0.24;
    else if (this.screen === 'fallen') focus = this.session.chariot.lean < 0 ? 0.7 : isWide ? 0.5 : 0.32;
    else if (isWide && (this.screen === 'menu' || this.screen === 'arrived')) focus = 0.75;
    this.scene.setFraming({ focus, controlsHeight }, playing);
  }

  private frame(dt: number): void {
    if (this.screen === 'loading') return;
    if (this.isFrozen) {
      // The street stays alive behind Styles, so a choice can be seen, but the chariot waits.
      if (this.screen === 'styles') {
        this.scene.draw(this.session, Math.min(dt, 0.1));
        this.ui.setDarkSky(this.scene.hasDarkSky);
      }
      return;
    }
    this.quality.measure(dt);

    const { session } = this;
    const timeScale = session.state === 'falling' ? FALL_TIME_SCALE : 1;
    const input = this.screen === 'playing' ? this.controls.read() : (this.autopilot?.play(session, dt) ?? NO_INPUT);
    session.advance(dt * timeScale, input);

    for (const event of session.drainEvents()) this.handle(event);
    this.playRopes(dt, input);
    this.scene.draw(session, Math.min(dt, 0.1) * timeScale);
    this.ui.setDarkSky(this.scene.hasDarkSky);
    if (this.screen === 'playing') this.updateHud(dt);
    this.finishLevel(dt);
  }

  /** Ropes are heard only while the player pulls them. */
  private playRopes(dt: number, input: PlayerInput): void {
    const { left, right } = this.session.teams;
    if (this.screen !== 'playing' || this.session.state !== 'pulling') this.ropes.release();
    else this.ropes.update(dt, { left: input.left ? left.tension : 0, right: input.right ? right.tension : 0, holdsForce: this.controls.holdsForce });
  }

  private handle(event: GameEvent): void {
    const { session, scene, ui } = this;
    const inAttract = this.autopilot !== null;
    // Nobody is playing behind the menu, and the drums stop with the chariot, unless there is dancing.
    const isOver = event.type === 'beat' && session.state !== 'pulling' && !scene.isDancing;
    if (!inAttract && !isOver) playCues(this.sound, event, scene.view.across(session.chariot.distance * UNITS_PER_METRE), session.chariot.speed > 0.25 || scene.isDancing);
    if (!inAttract && event.type === 'heave') this.ropes.stroke(event.perfect, event.combo);
    scene.react(event, session);

    if (event.type === 'fallen') {
      this.fallCause = event.cause;
      this.endingLeft = 3.4;
    }
    if (event.type === 'arrived') this.endingLeft = 1.8;
    if (inAttract) return;

    const notice = noticeFor(event);
    if (notice) ui.setNotice(notice.text, notice.urgent);
    if (event.type === 'heave' && event.perfect && (event.combo === 1 || event.combo % 5 === 0)) ui.praise(event.combo === 1 ? 'Perfect Pull Force' : `${event.combo} in a row`);
    const points = pointsFor(event);
    if (points) ui.praise(points.text, points.isPenalty);
  }

  private updateHud(dt: number): void {
    const { session, ui } = this;
    ui.update(dt);
    ui.setDistance(distanceBefore(this.levelIndex) + Math.min(session.chariot.distance, session.level.length));
    ui.setScore(session.scoring.score, session.scoring.multiplier);
    ui.setProgress((this.levelIndex + session.progress) / LEVELS.length);
    ui.setTeam('left', session.teams.left);
    ui.setTeam('right', session.teams.right);
    ui.setBeat(session.beat.phase);

    const tip = TUTORIAL[this.tutorialStep];
    if (tip && session.chariot.distance >= tip.at - 0.3) {
      this.tutorialStep++;
      ui.setNotice(document.body.classList.contains('touch') ? tip.touch : tip.keys, false, 5);
    }
  }

  /** Waits for the fall or the celebration to play out, then shows the result. */
  private finishLevel(dt: number): void {
    const { session } = this;
    if (session.state === 'falling' && !this.crashed && Math.abs(session.chariot.lean) >= RESTING_LEAN) {
      this.crashed = true;
      this.endingLeft = REACTION_DELAY;
      this.scene.showCrash(session);
      this.sound.play('crash', { x: Math.sign(session.chariot.lean) * 0.5, gain: 1, echo: 0.6 });
    }
    if (this.endingLeft <= 0 || (this.endingLeft -= dt) > 0) return;
    if (this.autopilot) return this.restartAttract();
    if (session.state === 'falling') this.showFallen();
    else this.showArrived();
  }

  private showFallen(): void {
    const { ui, session } = this;
    const { score } = session.scoring;
    const { bestScore } = save({ bestScore: Math.max(score, loadSaved().bestScore) });
    ui.setText('fall-reason', fallReason(this.fallCause));
    ui.setText('fallen-score', formatScore(score));
    ui.setText('fallen-best', formatScore(bestScore));
    ui.labelAction('retry', `Try again from ${session.level.from}`);
    this.show('fallen');
  }

  private showArrived(): void {
    const { ui, session } = this;
    const { score, saves, bestCombo } = session.scoring.summary;
    this.savesBefore += saves;
    this.bestCombo = Math.max(this.bestCombo, bestCombo);
    const isLast = this.levelIndex === LEVELS.length - 1;
    const saved = loadSaved();
    save({ bestScore: Math.max(score, saved.bestScore), furthestLevel: Math.max(saved.furthestLevel, Math.min(this.levelIndex + 1, LEVELS.length - 1)) });

    const { title, text } = arrivalText(session.level, isLast);
    ui.setText('arrived-title', title);
    ui.setText('arrived-text', text);
    ui.setText('arrived-score', formatScore(score));
    ui.setText('arrived-saves', String(this.savesBefore));
    ui.setText('arrived-combo', String(this.bestCombo));
    ui.labelAction('next', isLast ? 'Play again' : `On to ${LEVELS[this.levelIndex + 1]!.to}`);
    if (isLast) this.scene.showBhoto();
    this.show('arrived');
  }

  private resize(): void {
    const { innerWidth: width, innerHeight: height } = window;
    const ratio = this.quality.pixelRatio;
    this.phaser.scale.resize(Math.round(width * ratio), Math.round(height * ratio));
    this.phaser.canvas.style.width = `${width}px`;
    this.phaser.canvas.style.height = `${height}px`;
    if (this.screen !== 'loading') this.frameScene();
    this.scene.resizeView(width, height, ratio);
  }
}

const hasWebGl = (): boolean => document.createElement('canvas').getContext('webgl') !== null;
