import { approach, lerp } from '../core/math';
import type { Session } from '../core/Session';
import { placeOf } from './places';
import { applyTheme, multiplyColors, THEMES, type Theme } from './themes';
import { blendLooks, mixColors, WEATHER, type WeatherLook } from './weather';

const WET_CLOTHES = 0x9babc2;
const WET_WALLS = 0xc0c9d3;

/** The wind, rain and wetness that every part of the town shares, changing smoothly. */
export class Atmosphere {
  /** -1 is a gale to the left, 1 a gale to the right. */
  wind = 0;
  /** 0 is dry, 1 is soaked. */
  wetness = 0;
  time = 0;
  look: WeatherLook = WEATHER.clear;
  theme: Theme = THEMES.festival;
  peopleTint = 0xffffff;
  wallTint = 0xffffff;
  /** Colours the paving: each part of the town has its own stone. */
  streetTint = 0xffffff;
  private lookChanged = true;
  private blend = -1;

  get strength(): number {
    return Math.abs(this.wind);
  }

  get direction(): 1 | -1 {
    return this.wind < 0 ? -1 : 1;
  }

  /** Changes the colours of the whole scene. They are applied on the next frame. */
  setTheme(theme: Theme): void {
    this.theme = theme;
    this.blend = -1;
  }

  /** Starts a level in the weather of its first stop. */
  begin(session: Session): void {
    this.blend = -1;
    this.wind = session.wind;
    this.update(0, session);
  }

  update(dt: number, session: Session): void {
    this.time += dt;
    this.wind += (session.wind - this.wind) * approach(dt, 0.12);

    // The weather changes a little with every metre.
    const blend = session.progress;
    if (this.blend < 0 || Math.abs(blend - this.blend) > 0.012 || (blend === 1 && this.blend !== 1)) {
      const [start, end] = session.level.weather;
      this.lookChanged = true;
      this.blend = blend;
      this.look = applyTheme(blendLooks(WEATHER[start], WEATHER[end], blend), this.theme);
      this.streetTint = multiplyColors(this.theme.street, placeOf(session.level).street);
    }

    this.wetness = this.look.wet;
    // Rounded to a few steps, so sprites are not recoloured on every frame.
    const wet = Math.round(this.wetness * 16) / 16;
    this.peopleTint = multiplyColors(this.theme.people, mixColors(0xffffff, WET_CLOTHES, wet));
    this.wallTint = multiplyColors(this.theme.walls, mixColors(0xffffff, WET_WALLS, wet));
  }

  /** True once after the sky's colours have moved, so they are applied only when needed. */
  takeLookChange(): boolean {
    const changed = this.lookChanged;
    this.lookChanged = false;
    return changed;
  }

  /** A swaying angle, in radians, for something `softness` flexible. Everything sways a little out of step. */
  sway(softness: number, phase: number): number {
    const flutter = Math.sin(this.time * lerp(1.3, 5.5, this.strength) + phase) * (0.12 + this.strength * 0.35);
    return (this.wind + flutter) * softness;
  }
}
