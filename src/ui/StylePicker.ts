import { RATH_DESIGNS, THEMES, type RathDesign, type ThemeId } from '../world/themes';

export interface Style {
  theme: ThemeId;
  rath: RathDesign;
}

/** Small pictures of each choice: a sky over a street, and a spire over its shrine. */
const THEME_COLORS: Record<ThemeId, readonly [sky: string, hills: string, town: string]> = {
  festival: ['#bfd8cf', '#7fa59b', '#a5483a'],
  night: ['#1b2452', '#2b3770', '#50305c'],
  dusk: ['#f6cf9b', '#cf9a86', '#a4533f'],
  painting: ['#e9c46a', '#2f8577', '#b3392f'],
};
const RATH_COLORS: Record<RathDesign, readonly [spire: string, detail: string, roof: string]> = {
  evergreen: ['#2e6b3f', '#5c9e4e', '#f2a51e'],
  marigold: ['#f7931e', '#ffd24a', '#e2701a'],
  silk: ['#b01e3c', '#f0c35a', '#8e1430'],
  gilded: ['#d69a2a', '#f3cb66', '#1f4e79'],
};

const themePicture = (id: ThemeId): string => {
  const [sky, hills, town] = THEME_COLORS[id];
  const lamp = id === 'night' ? '<circle cx="19" cy="31" r="7" fill="#ffb04a" opacity=".45"/><circle cx="19" cy="31" r="2.4" fill="#ffd873"/>' : '';
  return `<svg aria-hidden="true" viewBox="0 0 56 44"><path fill="${sky}" d="M0 0h56v44H0z"/><path fill="${hills}" d="M0 26l14-9 13 7 15-11 14 9v22H0z"/><path fill="${town}" d="M8 26l5-5h12l5 5v11H8zM34 23l5-5h9l5 5v14H34z"/><path fill="#70404a" d="M0 37h56v7H0z"/>${lamp}</svg>`;
};

const rathPicture = (id: RathDesign): string => {
  const [spire, detail, roof] = RATH_COLORS[id];
  return `<svg aria-hidden="true" viewBox="0 0 56 44"><path fill="${spire}" d="M20 27L26.5 3h3L36 27z"/><path stroke="${detail}" stroke-width="1.8" d="M22 22h12M23.5 17h9M25 12h6M26 8h4"/><path fill="${roof}" d="M14 31l5-5h18l5 5z"/><path fill="#5a1420" d="M19 31h18v6H19z"/><circle cx="28" cy="34" r="2.4" fill="#d6202b"/><path fill="${roof}" d="M16 37h24v3H16z"/><g fill="#5b2a33"><circle cx="20" cy="41" r="3"/><circle cx="36" cy="41" r="3"/></g></svg>`;
};

/** Lets the player choose a theme and a chariot, and shows each choice at once in the street behind. */
export class StylePicker {
  private readonly groups = {
    theme: document.querySelector<HTMLElement>('[data-choices="theme"]')!,
    rath: document.querySelector<HTMLElement>('[data-choices="rath"]')!,
  };

  constructor(
    private style: Style,
    private readonly onChange: (style: Style) => void,
  ) {
    this.groups.theme.innerHTML = Object.entries(THEMES).map(([id, { name, about }]) => choice(id, name, about, themePicture(id as ThemeId))).join('');
    this.groups.rath.innerHTML = Object.entries(RATH_DESIGNS).map(([id, { name, about }]) => choice(id, name, about, rathPicture(id as RathDesign))).join('');
    for (const [kind, group] of Object.entries(this.groups)) {
      group.addEventListener('click', (event) => {
        const button = (event.target as Element).closest<HTMLElement>('[data-choice]');
        if (button) this.choose({ ...this.style, [kind]: button.dataset.choice });
      });
    }
    this.mark();
  }

  /** Where the panel lies: along the bottom, or down the right side on a phone held sideways. */
  get place(): { side: 'bottom' | 'right'; height: number } {
    const { offsetHeight, offsetWidth } = document.querySelector<HTMLElement>('.styles')!;
    return { side: offsetWidth < window.innerWidth * 0.8 ? 'right' : 'bottom', height: offsetHeight };
  }

  private choose(style: Style): void {
    this.style = style;
    this.mark();
    this.onChange(style);
  }

  private mark(): void {
    document.body.dataset.theme = this.style.theme;
    for (const [kind, group] of Object.entries(this.groups)) {
      for (const button of group.querySelectorAll<HTMLElement>('[data-choice]')) {
        button.setAttribute('aria-pressed', String(button.dataset.choice === this.style[kind as keyof Style]));
      }
    }
  }
}

const choice = (id: string, name: string, about: string, picture: string): string =>
  `<button type="button" data-choice="${id}">${picture}<span><strong>${name}</strong><small>${about}</small></span></button>`;
