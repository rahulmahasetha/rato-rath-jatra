import { lerp } from '../core/math';
import type { Weather } from '../core/types';

export interface WeatherLook {
  sky: number;
  clouds: number;
  farHills: number;
  nearHills: number;
  farTown: number;
  /** Colour and strength of the light over everything. */
  light: number;
  lightAlpha: number;
  /** 0 is dry, 1 is the hardest rain. */
  rain: number;
  /** How soaked the street, the walls and the people are. */
  wet: number;
}

/** Rain belongs to one stretch only, from Sundhara to Lagankhel. Everywhere else is completely dry. */
export const WEATHER: Record<Weather, WeatherLook> = {
  clear: { sky: 0xbfd8cf, clouds: 0x8fafb3, farHills: 0xa3c2bc, nearHills: 0x7fa59b, farTown: 0x6d9189, light: 0x223a55, lightAlpha: 0, rain: 0, wet: 0 },
  cloudy: { sky: 0xb5cccb, clouds: 0x809ea7, farHills: 0x99b6b5, nearHills: 0x759992, farTown: 0x658782, light: 0x223a55, lightAlpha: 0.04, rain: 0, wet: 0 },
  drizzle: { sky: 0xafc7c8, clouds: 0x7b99a3, farHills: 0x95b2b2, nearHills: 0x719690, farTown: 0x628480, light: 0x223a55, lightAlpha: 0.05, rain: 0.07, wet: 0.08 },
  downpour: { sky: 0x829da7, clouds: 0x5b7888, farHills: 0x728d96, nearHills: 0x56767a, farTown: 0x4b676e, light: 0x1b2d4a, lightAlpha: 0.21, rain: 1, wet: 1 },
  golden: { sky: 0xf6d6a8, clouds: 0xe2a688, farHills: 0xcfa99a, nearHills: 0xa28f86, farTown: 0x8f7a78, light: 0xd9682b, lightAlpha: 0.07, rain: 0, wet: 0 },
};

/** Mixes two 0xrrggbb colours. */
export function mixColors(from: number, to: number, t: number): number {
  const channel = (shift: number) => Math.round(lerp((from >> shift) & 255, (to >> shift) & 255, t)) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** Whether pale words read better than dark ones against this sky. */
export function isDarkSky({ clouds, light, lightAlpha }: WeatherLook): boolean {
  const seen = mixColors(clouds, light, lightAlpha);
  const channel = (shift: number) => (((seen >> shift) & 255) / 255) ** 2.2;
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0) < 0.215;
}

export function blendLooks(from: WeatherLook, to: WeatherLook, t: number): WeatherLook {
  const color = (key: 'sky' | 'clouds' | 'farHills' | 'nearHills' | 'farTown' | 'light') => mixColors(from[key], to[key], t);
  const amount = (key: 'lightAlpha' | 'rain' | 'wet') => lerp(from[key], to[key], t);
  return {
    sky: color('sky'),
    clouds: color('clouds'),
    farHills: color('farHills'),
    nearHills: color('nearHills'),
    farTown: color('farTown'),
    light: color('light'),
    lightAlpha: amount('lightAlpha'),
    rain: amount('rain'),
    wet: amount('wet'),
  };
}
