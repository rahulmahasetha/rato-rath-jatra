import { mixColors, type WeatherLook } from './weather';

export type ThemeId = 'festival' | 'night' | 'dusk' | 'painting';
export type RathDesign = 'evergreen' | 'marigold' | 'silk' | 'gilded';

type Colors = Pick<WeatherLook, 'sky' | 'clouds' | 'farHills' | 'nearHills' | 'farTown'>;

export interface Theme {
  name: string;
  about: string;
  /** The theme's own colours, and how strongly they replace those of the weather. */
  colors: Colors | null;
  strength: number;
  walls: number;
  people: number;
  street: number;
  chariot: number;
  lamps: number;
}

export const THEMES: Record<ThemeId, Theme> = {
  festival: {
    name: 'Festival day',
    about: 'Follows the weather',
    colors: null,
    strength: 0,
    walls: 0xffffff,
    people: 0xffffff,
    street: 0xffffff,
    chariot: 0xffffff,
    lamps: 0.75,
  },
  night: {
    name: 'Night of lamps',
    about: 'Diyas light the street',
    colors: { sky: 0x1b2452, clouds: 0x2b3770, farHills: 0x2a3568, nearHills: 0x222c5a, farTown: 0x18204a },
    strength: 0.94,
    walls: 0x7c80b4,
    people: 0xa9aed8,
    street: 0x8287bd,
    chariot: 0xe6e2f4,
    lamps: 1.45,
  },
  dusk: {
    name: 'Golden dusk',
    about: 'Warm evening light',
    colors: { sky: 0xf6cf9b, clouds: 0xe08e6d, farHills: 0xcf9a86, nearHills: 0xa07a77, farTown: 0x8a5f66 },
    strength: 0.85,
    walls: 0xffdcc0,
    people: 0xffe6d0,
    street: 0xffd2b4,
    chariot: 0xfff2e2,
    lamps: 1.25,
  },
  painting: {
    name: 'Temple painting',
    about: 'Colours of a paubha scroll',
    colors: { sky: 0xe9c46a, clouds: 0xd9663b, farHills: 0x2f8577, nearHills: 0x1f5f63, farTown: 0x7e2a3a },
    strength: 0.88,
    walls: 0xfff0dc,
    people: 0xffffff,
    street: 0xe6c0c8,
    chariot: 0xffffff,
    lamps: 1,
  },
};

export const RATH_DESIGNS: Record<RathDesign, { name: string; about: string }> = {
  evergreen: { name: 'Evergreen', about: 'Green branches, as in Patan' },
  marigold: { name: 'Marigold', about: 'Garlands of fresh flowers' },
  silk: { name: 'Crimson silk', about: 'Red cloth with gold swags' },
  gilded: { name: 'Gilded', about: 'Golden temple scales' },
};

/** Dresses a weather look in a theme. The weather still shows through a little. */
export function applyTheme(look: WeatherLook, { colors, strength }: Theme): WeatherLook {
  if (!colors) return look;
  const themed = { ...look };
  for (const key of Object.keys(colors) as (keyof Colors)[]) themed[key] = mixColors(look[key], colors[key], strength);
  return themed;
}

/** Colours one tint by another, as light through coloured glass. */
export function multiplyColors(a: number, b: number): number {
  const channel = (shift: number) => Math.round((((a >> shift) & 255) * ((b >> shift) & 255)) / 255) << shift;
  return channel(16) | channel(8) | channel(0);
}
