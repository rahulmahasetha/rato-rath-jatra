import { describe, expect, it } from 'vitest';
import { burn } from '../src/world/flame';
import { LEVELS } from '../src/core/levels';
import { UNITS_PER_METRE } from '../src/world/layout';
import { planTown } from '../src/world/townPlan';
import { WEATHER, type WeatherLook } from '../src/world/weather';
import { HangingRope, resample, type Point } from '../src/world/HangingRope';

const KNOT = { x: 0, y: -400 };
const HANDS = { x: 200, y: -60 };

/** The furthest the rope hangs below the straight line between its ends. */
function sagOf(rope: HangingRope): number {
  const slope = (HANDS.y - KNOT.y) / (HANDS.x - KNOT.x);
  return Math.max(...rope.points.map(({ x, y }) => y - (KNOT.y + (x - KNOT.x) * slope)));
}

const settle = (rope: HangingRope, slack: number, wind = 0) => {
  for (let i = 0; i < 360; i++) rope.update(1 / 60, KNOT, HANDS, slack, wind);
};

describe('HangingRope', () => {
  it('sags when loose and straightens when pulled', () => {
    const rope = new HangingRope();
    settle(rope, 0.05);
    const loose = sagOf(rope);
    settle(rope, 0.0025);
    expect(loose).toBeGreaterThan(60);
    expect(sagOf(rope)).toBeLessThan(loose * 0.45);
  });

  it('always meets the knot and the hands', () => {
    const rope = new HangingRope();
    settle(rope, 0.05, 1);
    expect(rope.points[0]).toMatchObject(KNOT);
    expect(rope.points.at(-1)).toMatchObject(HANDS);
  });

  it('comes to rest', () => {
    const rope = new HangingRope();
    settle(rope, 0.05);
    const before = sagOf(rope);
    rope.update(1 / 60, KNOT, HANDS, 0.05, 0);
    expect(sagOf(rope)).toBeCloseTo(before, 1);
  });
});

describe('resample', () => {
  it('spaces points evenly and keeps both ends', () => {
    const result: Point[] = Array.from({ length: 5 }, () => ({ x: 0, y: 0 }));
    resample([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 100, y: 0 }], result);
    expect(result.map(({ x }) => Math.round(x))).toEqual([0, 25, 50, 75, 100]);
  });
});

describe('burn', () => {
  const phases = Array.from({ length: 200 }, (_, i) => i * 0.37);
  const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

  it('leans with the wind and flickers faster', () => {
    const calm = burn({ wind: 0, wetness: 0, time: 0 }, 0, 'open');
    const gale = burn({ wind: 1, wetness: 0, time: 0 }, 0, 'open');
    expect(gale.tilt).toBeGreaterThan(calm.tilt + 0.5);
    expect(burn({ wind: -1, wetness: 0, time: 0 }, 0, 'open').tilt).toBeLessThan(-0.5);
    expect(gale.pace).toBeGreaterThan(calm.pace * 2);
  });

  it('puts out many lamps in the open, but none behind a window', () => {
    const storm = { wind: 0.5, wetness: 1, time: 3 };
    const out = (exposure: 'open' | 'window') => phases.filter((phase) => burn(storm, phase, exposure).size === 0).length;
    expect(out('open')).toBeGreaterThan(phases.length / 2);
    expect(out('open')).toBeLessThan(phases.length);
    expect(out('window')).toBe(0);
  });

  it('dims lamps before they go out, and leaves the wicks smoking', () => {
    const size = (wetness: number) => average(phases.map((phase) => burn({ wind: 0, wetness, time: 5 }, phase, 'open').size));
    expect(size(0.25)).toBeLessThan(size(0));
    expect(size(0.7)).toBeLessThan(size(0.25));
    expect(phases.some((phase) => burn({ wind: 0, wetness: 0.7, time: 5 }, phase, 'open').isSmoking)).toBe(true);
  });
});

/** Everything that stands on the street and is big enough to shade it. */
const BUILT = /^(house|shop|old|modern|temple|stupa|spout|pavilion|shrine|gate|chaitya|stall|stonetemple|resthouse|treeseat|pottery|mound|teastall|arch)/;

describe('planTown', () => {
  it('gives every stretch buildings and shrines of its own', () => {
    const streets = LEVELS.map((level) => {
      const onTheWay = planTown(level).filter(({ x, look }) => x > 0 && x < level.length * 40 && /^(house|shop|old|modern|shrine)/.test(look));
      return new Set(onTheWay.map(({ look }) => look));
    });
    streets.forEach((street, i) => {
      expect(street.size).toBeGreaterThan(3);
      for (const other of streets.slice(i + 1)) expect([...street].filter((look) => other.has(look))).toEqual([]);
    });
  });

  it('puts soft shade under every building, and none under people', () => {
    for (const level of LEVELS) {
      const plan = planTown(level);
      const buildings = plan.filter(({ look }) => BUILT.test(look));
      expect(buildings.length).toBeGreaterThan(5);
      expect(plan.filter(({ layer }) => layer === 'shade')).toHaveLength(buildings.length);
    }
  });
});

describe('the weather', () => {
  it('rains between Sundhara and Lagankhel, and is completely dry everywhere else', () => {
    for (const { id, weather } of LEVELS) {
      const [start, end] = weather.map((name) => WEATHER[name]) as [WeatherLook, WeatherLook];
      if (id === 'sundhara') {
        expect(start.rain).toBeGreaterThan(0);
        expect(end.rain).toBeGreaterThan(start.rain);
      } else expect([start.rain, end.rain, start.wet, end.wet]).toEqual([0, 0, 0, 0]);
    }
  });
});

describe('the festival ground', () => {
  it('surrounds the last stop, and only the last, with temples, banners and a celebrating crowd', () => {
    LEVELS.forEach((level, i) => {
      const goal = level.length * UNITS_PER_METRE;
      const near = planTown(level).filter(({ x }) => Math.abs(x - goal) < 900);
      const isLast = i === LEVELS.length - 1;
      expect(near.some(({ look }) => look.startsWith('banner'))).toBe(isLast);
      for (const joy of ['dance', 'clap', 'cheer', 'pray']) expect(near.some((fixture) => fixture.joy === joy)).toBe(isLast);
      if (isLast) expect(near.filter(({ look }) => /temple|shrine|chaitya/.test(look)).length).toBeGreaterThan(6);
    });
  });
});
