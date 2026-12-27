import type { PlayOptions, SoundEngine } from '../audio/SoundEngine';
import type { SoundName } from '../audio/synth/library';
import type { GameEvent } from '../core/types';

interface Cue extends PlayOptions {
  name: SoundName;
}

/** Which sounds belong to an event. `at` is the chariot's place across the screen. */
function cuesFor(event: GameEvent, at: number, isMoving: boolean): readonly Cue[] {
  switch (event.type) {
    case 'beat':
      // The beat is the player's cue, so it stays while the chariot waits, but softly and without cymbals.
      if (!isMoving) return event.big ? [{ name: 'drumBig', x: -0.75, gain: 0.4, echo: 0.15 }] : [];
      return event.big ? [{ name: 'drumBig', x: -0.75, gain: 0.7, echo: 0.25 }, { name: 'cymbal', x: -0.6, gain: 0.08 }] : [{ name: 'drumSmall', x: -0.75, gain: 0.3, echo: 0.2 }];
    case 'heave':
      // The ropes themselves are played by RopeTension.
      return [{ name: 'heave', x: at + 0.3, gain: event.perfect ? 0.5 : 0.3, rate: 0.96 + Math.random() * 0.1, echo: 0.4 }];
    case 'pothole':
      return [{ name: 'drumBig', x: at, gain: 0.6, rate: 0.6 }, { name: 'creak', x: at, gain: 0.5, rate: 1.3 }];
    case 'wire':
      return event.clear ? [] : [{ name: 'twang', x: at, height: 1, gain: 0.7, echo: 0.5 }];
    case 'near-fall':
      return [{ name: 'gasp', x: at, depth: 0.6, gain: 0.6, echo: 0.5 }];
    case 'saved':
      return [{ name: 'cheer', x: at, depth: 0.6, gain: 0.6, echo: 0.6 }];
    case 'blessing':
      return [
        { name: 'templeBell', x: at, gain: 0.6, echo: 0.7 },
        { name: 'handBell', x: at - 0.2, gain: 0.25, delay: 0.25 },
        { name: 'cheer', x: at + 0.3, depth: 0.7, gain: 0.4, echo: 0.6, delay: 0.4 },
      ];
    case 'fallen':
      return [{ name: 'creak', x: at, gain: 0.9, rate: 0.55 }, { name: 'wail', x: at, depth: 0.6, gain: 0.6, echo: 0.6, delay: 0.2 }];
    case 'arrived':
      return [{ name: 'conch', x: at - 0.4, gain: 0.5, echo: 0.8 }, { name: 'cheer', x: 0.4, depth: 0.6, gain: 0.7, echo: 0.6, delay: 0.3 }, { name: 'templeBell', x: -0.5, gain: 0.5, echo: 0.7, delay: 0.7 }];
    default:
      return [];
  }
}

export function playCues(sound: SoundEngine, event: GameEvent, at: number, isMoving: boolean): void {
  for (const { name, ...options } of cuesFor(event, at, isMoving)) sound.play(name, options);
}
