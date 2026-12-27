import { describe, expect, it } from 'vitest';
import { Autopilot, type AutopilotSkill } from '../src/core/Autopilot';
import { LEVELS } from '../src/core/levels';
import { Session } from '../src/core/Session';
import { NO_INPUT, type GameEvent, type Level } from '../src/core/types';

const FRAME = 1 / 60;

function playThrough(level: Level, skill: AutopilotSkill, maxSeconds = 240) {
  const session = new Session(level);
  const pilot = new Autopilot(skill);
  const events: GameEvent[] = [];
  let time = 0;
  let maxLean = 0;
  while (session.state === 'pulling' && time < maxSeconds) {
    session.advance(FRAME, pilot.play(session, FRAME));
    events.push(...session.drainEvents());
    maxLean = Math.max(maxLean, Math.abs(session.chariot.lean));
    time += FRAME;
  }
  return { session, events, time, maxLean };
}

describe('every level', () => {
  it.each(LEVELS)('can be won by a careful player: $from to $to', (level) => {
    const run = playThrough(level, { reaction: 0.25, cruise: 2.6, tolerance: 2.5 });
    expect(run.session.state).toBe('arrived');
    expect(run.time).toBeLessThan(150);
    if (process.env.TUNE) console.log(level.id, run.time.toFixed(0) + 's', 'max lean', run.maxLean.toFixed(1), run.session.scoring.summary);
  });

  it.each(LEVELS)('is lost when nobody pulls: $from to $to', (level) => {
    const session = new Session(level);
    for (let t = 0; t < 60 && session.state === 'pulling'; t += FRAME) session.advance(FRAME, { ...NO_INPUT, heave: true });
    expect(session.state).toBe('falling');
  });

  it.each(LEVELS)('lists its hazards in order and inside the street: $from', (level) => {
    const places = level.hazards.map((hazard) => hazard.at);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    for (const hazard of level.hazards) expect(hazard.at + (hazard.length ?? 0)).toBeLessThan(level.length);
  });
});
