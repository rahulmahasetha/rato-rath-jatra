import { describe, expect, it } from 'vitest';
import { BeatClock } from '../src/core/BeatClock';
import { Chariot } from '../src/core/Chariot';
import { RopeTeam } from '../src/core/RopeTeam';
import { Scoring } from '../src/core/Scoring';
import { Session } from '../src/core/Session';
import { TUNING } from '../src/core/tuning';
import { NO_INPUT, type GameEvent, type Level } from '../src/core/types';

const STEP = TUNING.step;
const repeat = (seconds: number, action: () => void) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) action();
};

const quietStreet: Level = { id: 'test', from: 'A', to: 'B', length: 100, weather: ['clear', 'cloudy'], breeze: 0.1, instability: 1, hazards: [], gusts: [] };

describe('Chariot', () => {
  it('stays upright when nothing disturbs it', () => {
    const chariot = new Chariot(1);
    repeat(5, () => chariot.step(STEP, 0));
    expect(chariot.lean).toBe(0);
  });

  it('falls faster the further it leans', () => {
    const slight = new Chariot(1);
    const steep = new Chariot(1);
    slight.lean = 4;
    steep.lean = 12;
    repeat(0.5, () => [slight, steep].forEach((chariot) => chariot.step(STEP, 0)));
    expect(steep.lean - 12).toBeGreaterThan(slight.lean - 4);
  });

  it('is less stable at speed', () => {
    const parked = new Chariot(1);
    const rolling = new Chariot(1);
    parked.lean = rolling.lean = 5;
    rolling.speed = TUNING.drive.maxSpeed;
    repeat(0.5, () => [parked, rolling].forEach((chariot) => chariot.step(STEP, 0)));
    expect(rolling.lean).toBeGreaterThan(parked.lean);
  });
});

describe('RopeTeam', () => {
  it('tires while pulling and recovers at rest', () => {
    const team = new RopeTeam();
    repeat(3, () => team.step(STEP, true));
    const tired = team.stamina;
    expect(tired).toBeLessThan(0.6);
    repeat(2, () => team.step(STEP, false));
    expect(team.stamina).toBeGreaterThan(tired);
  });

  it('pulls less hard when worn out, but never gives up', () => {
    const team = new RopeTeam();
    repeat(1, () => team.step(STEP, true));
    const fresh = team.force;
    repeat(10, () => team.step(STEP, true));
    expect(team.force).toBeLessThan(fresh * 0.5);
    expect(team.force).toBeGreaterThan(0);
  });
});

describe('BeatClock', () => {
  it('alternates big and small strokes', () => {
    const clock = new BeatClock();
    const strokes: string[] = [];
    repeat(TUNING.beat.period * 2 + 0.05, () => {
      const stroke = clock.step(STEP);
      if (stroke) strokes.push(stroke);
    });
    expect(strokes).toEqual(['small', 'big', 'small', 'big']);
  });
});

describe('Scoring', () => {
  it('raises the multiplier for standing straight and drops it in danger', () => {
    const scoring = new Scoring();
    repeat(TUNING.score.steadyStep * 2 + 0.1, () => scoring.watchLean(STEP, 0));
    expect(scoring.multiplier).toBe(3);
    scoring.watchLean(STEP, TUNING.lean.danger);
    expect(scoring.multiplier).toBe(1);
  });

  it('rewards a near fall once, after the chariot is straight again', () => {
    const scoring = new Scoring();
    expect(scoring.watchLean(STEP, -20)).toBe('near-fall');
    expect(scoring.watchLean(STEP, -12)).toBeNull();
    expect(scoring.watchLean(STEP, -2)).toBe('saved');
    expect(scoring.watchLean(STEP, 0)).toBeNull();
    expect(scoring.saves).toBe(1);
  });
});

describe('Penalties', () => {
  it('never push the score below zero', () => {
    const scoring = new Scoring(20);
    scoring.award(TUNING.score.snaggedWire);
    expect(scoring.score).toBe(0);
  });
});

describe('Session', () => {
  it('rewards a heave on the beat with more speed and less sway', () => {
    const onBeat = new Session(quietStreet);
    onBeat.advance(STEP, { ...NO_INPUT, heave: true });

    const offBeat = new Session(quietStreet);
    repeat(TUNING.beat.period / 2, () => offBeat.advance(STEP, NO_INPUT));
    offBeat.advance(STEP, { ...NO_INPUT, heave: true });

    expect(onBeat.chariot.speed).toBeGreaterThan(offBeat.chariot.speed);
    expect(Math.abs(onBeat.chariot.leanSpeed)).toBeLessThan(Math.abs(offBeat.chariot.leanSpeed));
  });

  it('plays the same at any frame rate', () => {
    const run = (frames: number) => {
      const session = new Session({ ...quietStreet, gusts: [{ at: 1, duration: 1, direction: 1, force: 6 }] });
      session.advance(1 / frames, { ...NO_INPUT, heave: true });
      for (let i = 1; i < frames * 2; i++) session.advance(1 / frames, NO_INPUT);
      return session.chariot;
    };
    const [slow, fast] = [run(30), run(120)];
    expect(slow.lean).toBeCloseTo(fast.lean, 1);
    expect(slow.distance).toBeCloseTo(fast.distance, 1);
  });

  it('warns about wind before it blows, and blames it for the fall', () => {
    const session = new Session({ ...quietStreet, gusts: [{ at: 3, duration: 8, direction: 1, force: 20 }] });
    const events: GameEvent[] = [];
    repeat(8, () => {
      session.advance(STEP, NO_INPUT);
      events.push(...session.drainEvents());
    });
    const order = events.map((event) => event.type).filter((type) => type !== 'beat');
    expect(order.slice(0, 2)).toEqual(['gust-warning', 'gust-start']);
    expect(events).toContainEqual({ type: 'fallen', cause: 'wind' });
  });

  it('lets the wind build up and die down without jumping', () => {
    const session = new Session({ ...quietStreet, gusts: [{ at: 4, duration: 1.5, direction: -1, force: 1 }] });
    let before = session.wind;
    let strongest = 0;
    repeat(9, () => {
      session.advance(STEP, NO_INPUT);
      expect(Math.abs(session.wind - before)).toBeLessThan(0.03);
      before = session.wind;
      strongest = Math.min(strongest, session.wind);
    });
    expect(strongest).toBeLessThan(-0.85);
    expect(Math.abs(session.wind)).toBeLessThan(0.2);
  });

  it.each([
    { speed: 1.5, points: TUNING.score.gentlePothole },
    { speed: 4, points: TUNING.score.roughPothole },
  ])('scores a pothole at $speed metres per second as $points', ({ speed, points }) => {
    const session = new Session({ ...quietStreet, hazards: [{ kind: 'pothole', at: 0.1 }] }, 1000);
    session.chariot.speed = speed;
    repeat(0.1, () => session.advance(STEP, NO_INPUT));
    const travelled = session.chariot.distance * TUNING.score.perMetre;
    expect(session.scoring.score).toBe(Math.floor(1000 + points + travelled));
  });

  it('blesses a chariot that passes a shrine upright', () => {
    const session = new Session({ ...quietStreet, hazards: [{ kind: 'shrine', at: 2, length: 3 }] });
    session.chariot.speed = 4;
    repeat(3, () => session.advance(STEP, NO_INPUT));
    expect(session.scoring.blessings).toBe(1);
  });

  it('lets a leaning chariot catch on the wires', () => {
    const session = new Session({ ...quietStreet, hazards: [{ kind: 'wire', at: 0.5 }] });
    session.chariot.lean = 12;
    session.chariot.speed = 4;
    repeat(0.3, () => session.advance(STEP, NO_INPUT));
    expect(session.drainEvents()).toContainEqual({ type: 'wire', clear: false });
  });
});
