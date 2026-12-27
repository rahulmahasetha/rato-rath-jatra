import type { RopeTeam } from '../core/RopeTeam';
import type { PlayerInput, Side } from '../core/types';

export type Screen = 'loading' | 'menu' | 'help' | 'styles' | 'playing' | 'paused' | 'fallen' | 'arrived';
export type Action = 'start' | 'continue' | 'help' | 'route-help' | 'close-help' | 'styles' | 'close-styles' | 'menu' | 'pause' | 'resume' | 'retry' | 'next' | 'sound';

const find = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing from index.html: ${selector}`);
  return element;
};

/** Everything in front of the canvas. It writes to the page only when a value really changes. */
export class Ui {
  readonly controls: Record<keyof PlayerInput, HTMLElement> = {
    left: find('[data-control="left"]'),
    right: find('[data-control="right"]'),
    heave: find('[data-control="heave"]'),
  };
  private readonly parts = [...document.querySelectorAll<HTMLElement>('[data-for]')];
  private readonly texts = new Map([...document.querySelectorAll<HTMLElement>('[data-text]')].map((element) => [element.dataset.text!, element]));
  private readonly bars: Record<Side, HTMLElement> = { left: find('[data-bar="left"]'), right: find('[data-bar="right"]') };
  private readonly ring = find('[data-ring]');
  private readonly written = new Map<string, string>();
  private noticeLeft = 0;
  private screen: Screen = 'loading';

  constructor(onAction: (action: Action) => void) {
    document.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-action]');
      if (button) onAction(button.dataset.action as Action);
    });
    const markTouch = (event: PointerEvent) => document.body.classList.toggle('touch', event.pointerType === 'touch');
    document.body.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);
    window.addEventListener('pointerdown', markTouch, { passive: true });
    this.show('loading');
  }

  /** Words that sit straight on the sky turn pale when it darkens. */
  setDarkSky(isDark: boolean): void {
    const sky = isDark ? 'dark' : 'light';
    if (document.body.dataset.sky !== sky) document.body.dataset.sky = sky;
  }

  show(screen: Screen): void {
    document.body.dataset.screen = screen;
    for (const part of this.parts) part.hidden = !part.dataset.for!.split(' ').includes(screen);
    this.setNotice(null);
    // Keyboard players can carry on with Enter.
    const isFirstScreen = this.screen === 'loading';
    this.screen = screen;
    const first = document.querySelector<HTMLElement>(`[data-for~="${screen}"] .primary`);
    if (first && !isFirstScreen) first.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }

  get controlsHeight(): number {
    return this.controls.heave.parentElement!.offsetHeight;
  }

  setText(name: string, value: string): void {
    if (this.written.get(name) === value) return;
    this.written.set(name, value);
    this.texts.get(name)!.textContent = value;
  }

  setBest(score: number): void {
    this.texts.get('menu-best')!.hidden = score === 0;
    this.setText('menu-best', `Best score: ${formatScore(score)}`);
  }

  labelAction(action: Action, label: string | null): void {
    const button = find(`button[data-action="${action}"]`);
    button.hidden = label === null;
    if (label) button.textContent = label;
  }

  setSound(on: boolean): void {
    find('[data-action="sound"]').setAttribute('aria-pressed', String(on));
  }

  setStops(stops: readonly string[], reached: number): void {
    const list = this.texts.get('stops')!;
    list.replaceChildren(
      ...stops.map((stop, i) => {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.textContent = stop;
        item.append(name);
        item.classList.toggle('reached', i <= reached);
        item.classList.toggle('next', i === reached + 1);
        return item;
      }),
    );
  }

  /** @param progress along the whole route, from 0 to 1 */
  setProgress(progress: number): void {
    this.style('progress', this.texts.get('stops')!, '--progress', progress.toFixed(3));
  }

  setDistance(metres: number): void {
    this.setText('distance', String(Math.floor(metres)));
  }

  setScore(score: number, multiplier: number): void {
    this.setText('score', formatScore(score));
    this.setText('multiplier', multiplier > 1 ? `x${multiplier}` : '');
  }

  setTeam(side: Side, team: RopeTeam): void {
    const bar = this.bars[side];
    this.style(`bar-${side}`, bar, 'transform', `scaleX(${team.stamina.toFixed(2)})`);
    if (this.changed(`tired-${side}`, String(team.isTired))) bar.classList.toggle('tired', team.isTired);
  }

  setHeld(action: keyof PlayerInput, held: boolean): void {
    this.controls[action].classList.toggle('held', held);
  }

  /** @param phase 0 on the drum stroke, 1 just before the next */
  setBeat(phase: number): void {
    this.ring.style.transform = `scale(${(1 + (1 - phase) * 0.18).toFixed(3)}, ${(1 + (1 - phase) * 0.45).toFixed(3)})`;
    this.ring.style.opacity = (0.15 + phase * 0.85).toFixed(2);
  }

  setNotice(text: string | null, urgent = false, seconds = 2.4): void {
    const notice = this.texts.get('notice')!;
    notice.hidden = text === null;
    this.noticeLeft = text === null ? 0 : seconds;
    if (text === null) return;
    this.setText('notice', text);
    notice.classList.toggle('urgent', urgent);
  }

  /** A short word of praise, or of blame, that floats away. */
  praise(text: string, isPenalty = false): void {
    const praise = this.texts.get('praise')!;
    this.setText('praise', text);
    praise.classList.toggle('bad', isPenalty);
    praise.classList.remove('show');
    void praise.offsetWidth; // Restarts the animation.
    praise.classList.add('show');
  }

  update(dt: number): void {
    if (this.noticeLeft > 0 && (this.noticeLeft -= dt) <= 0) this.setNotice(null);
  }

  private style(key: string, element: HTMLElement, property: string, value: string): void {
    if (this.changed(key, value)) element.style.setProperty(property, value);
  }

  private changed(key: string, value: string): boolean {
    if (this.written.get(key) === value) return false;
    this.written.set(key, value);
    return true;
  }
}

export const formatScore = (score: number): string => score.toLocaleString('en');
