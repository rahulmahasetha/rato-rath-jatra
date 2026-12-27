import { describe, expect, it } from 'vitest';
import { RopeTension, ropeVoice } from '../src/audio/RopeTension';
import type { SoundEngine } from '../src/audio/SoundEngine';
import { LEVELS } from '../src/core/levels';
import { placeOf } from '../src/world/places';
import { Gathering, soundscape, type Scene } from '../src/world/soundscape';
import { planTown } from '../src/world/townPlan';
import { WEATHER } from '../src/world/weather';

const quiet: Scene = { gathering: 0, crowd: 0.3, ritual: 0, water: 0, wind: 0, rain: 0 };

describe('soundscape', () => {
  it('is silent when nothing is happening', () => {
    expect(Object.values(soundscape(quiet)).every((level) => level === 0)).toBe(true);
  });

  it('gives each sound one cause', () => {
    const heard = (change: Partial<Scene>) =>
      Object.entries(soundscape({ ...quiet, ...change }))
        .filter(([, level]) => level > 0)
        .map(([name]) => name);
    expect(heard({ gathering: 1 })).toEqual(['murmur0', 'murmur1']);
    expect(heard({ ritual: 1 })).toEqual(['chant']);
    expect(heard({ water: 1 })).toEqual(['water']);
    expect(heard({ wind: 1 })).toEqual(['wind']);
    expect(heard({ rain: 1 })).toEqual(['rain']);
  });

  it('keeps the wind silent in every breeze between gusts', () => {
    for (const { breeze } of LEVELS) expect(soundscape({ ...quiet, wind: breeze }).wind).toBe(0);
  });

  it('has rain noise on one stretch only', () => {
    const rainAt = (stop: keyof typeof WEATHER) => soundscape({ ...quiet, rain: WEATHER[stop].rain }).rain;
    for (const { id, weather } of LEVELS) expect(Math.max(...weather.map(rainAt)) > 0).toBe(id === 'sundhara');
  });

  it('hushes the crowd during a ritual', () => {
    expect(soundscape({ ...quiet, gathering: 1, ritual: 1 }).murmur0).toBeLessThan(soundscape({ ...quiet, gathering: 1 }).murmur0 / 2);
  });
});

describe('Gathering', () => {
  /** Share of a minute in which people talk. */
  const talking = (newcomersPerSecond: number, isRitual = false) => {
    const crowd = new Gathering();
    let heard = 0;
    for (let i = 0; i < 240; i++) if (crowd.update(0.25, newcomersPerSecond / 4, isRitual) > 0) heard++;
    return heard / 240;
  };

  it('murmurs in waves when groups arrive, and never all the time', () => {
    expect(talking(1)).toBeGreaterThan(0.2);
    expect(talking(20)).toBeLessThan(0.5);
  });

  it('stays quiet when nobody comes, and during a ritual', () => {
    expect(talking(0)).toBe(0);
    expect(talking(5, true)).toBe(0);
  });
});

describe('the sounds of each place', () => {
  it('differ from stretch to stretch', () => {
    const voices = LEVELS.map((level) => new Set(planTown(level).filter(({ x }) => x > 0 && x < level.length * 40).map(({ sound }) => sound)));
    expect(voices[0]!.has('templeBell')).toBe(true);
    expect(voices[1]!.has('vendor') && voices[1]!.has('metalwork')).toBe(true);
    expect(voices[2]!.has('water')).toBe(true);
    expect(voices[3]!.has('teaGlasses')).toBe(true);
    for (const only of ['vendor', 'metalwork', 'water', 'teaGlasses'] as const) expect(voices.filter((heard) => heard.has(only))).toHaveLength(1);
    expect(new Set(LEVELS.map((level) => placeOf(level).crowd)).size).toBe(LEVELS.length);
  });
});

describe('the ropes', () => {
  it('grow from a soft stretch to a loud, higher groan', () => {
    const [soft, middle, tight] = [0.15, 0.5, 1].map(ropeVoice) as [ReturnType<typeof ropeVoice>, ReturnType<typeof ropeVoice>, ReturnType<typeof ropeVoice>];
    expect(soft.fibres).toBeGreaterThan(0);
    expect(soft.creak).toBe(0);
    expect(middle.creak).toBeGreaterThan(middle.groan);
    expect(tight.creak).toBeGreaterThan(middle.creak);
    expect(tight.groan).toBeGreaterThan(0.5);
    expect(tight.rate).toBeGreaterThan(soft.rate);
  });

  /** The level of every rope layer, as the engine was last told. */
  const rig = () => {
    const levels = new Map<string, number>();
    const ropes = new RopeTension({ setLoop: (name: string, level: number) => levels.set(name, level) } as unknown as SoundEngine);
    const total = (side: 0 | 1) => [...levels].filter(([name]) => name.endsWith(String(side))).reduce((sum, [, level]) => sum + level, 0);
    return { ropes, total };
  };
  const slack = { left: 0, right: 0, holdsForce: false };

  it('sound only on the side being pulled, and stop at once when let go', () => {
    const { ropes, total } = rig();
    ropes.update(1 / 60, slack);
    expect(total(0) + total(1)).toBe(0);
    ropes.update(1 / 60, { ...slack, left: 0.9 });
    const atFirst = total(0);
    expect(atFirst).toBeGreaterThan(0);
    for (let t = 0; t < 1.5; t += 1 / 60) ropes.update(1 / 60, { ...slack, left: 0.9 });
    expect(total(0)).toBeGreaterThan(atFirst * 3);
    expect(total(1)).toBe(0);
    ropes.update(1 / 60, slack);
    expect(total(0)).toBe(0);
  });

  it('strain harder for a stroke on the beat, and end with the stroke', () => {
    const loudest = (perfect: boolean, seconds: number, holdsForce: boolean) => {
      const { ropes, total } = rig();
      ropes.stroke(perfect, 3);
      let peak = 0;
      for (let t = 0; t < seconds; t += 1 / 60) {
        ropes.update(1 / 60, { ...slack, holdsForce });
        peak = Math.max(peak, total(0));
      }
      return { peak, last: total(0) };
    };
    expect(loudest(true, 0.15, true).peak).toBeGreaterThan(loudest(false, 0.15, true).peak);
    expect(loudest(true, 0.3, false).last).toBe(0);
    expect(loudest(true, 1.2, true).last).toBe(0);
  });
});
