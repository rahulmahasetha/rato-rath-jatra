import { TUNING } from '../core/tuning';
import type { FallCause, GameEvent, Level } from '../core/types';

export interface Notice {
  text: string;
  urgent: boolean;
}

/** What the player is told when something is about to happen. */
export function noticeFor(event: GameEvent): Notice | null {
  switch (event.type) {
    case 'gust-warning':
      return { text: `Wind coming: pull ${event.direction === 1 ? 'left' : 'right'} soon`, urgent: false };
    case 'gust-start':
      return { text: `Strong wind: pull ${event.direction === 1 ? 'left' : 'right'}`, urgent: true };
    case 'corner':
      return event.entering ? { text: `Sharp turn: pull ${event.direction === 1 ? 'left' : 'right'}`, urgent: true } : null;
    case 'team-tired':
      return { text: `Let your ${event.side} team rest`, urgent: true };
    case 'hazard-ahead':
      switch (event.hazard.kind) {
        case 'pothole':
          return { text: 'Pothole ahead: slow down', urgent: false };
        case 'wire':
          return { text: 'Low wires: stand straight', urgent: false };
        case 'corner':
          return { text: 'Sharp turn ahead: slow down', urgent: false };
        case 'shrine':
          return { text: 'Shrine: pass upright to be blessed', urgent: false };
      }
      return null;
    default:
      return null;
  }
}

export interface PointsMessage {
  text: string;
  isPenalty: boolean;
}

/** The points that float up after something good or bad. */
export function pointsFor(event: GameEvent): PointsMessage | null {
  const { gentlePothole, roughPothole, clearWire, snaggedWire } = TUNING.score;
  const message = (words: string, points: number): PointsMessage => ({ text: `${words} ${points > 0 ? '+' : '−'}${Math.abs(points)}`, isPenalty: points < 0 });
  switch (event.type) {
    case 'saved':
      return message('Saved it!', event.points);
    case 'blessing':
      return message('Blessed!', event.points);
    case 'pothole':
      return event.gentle ? message('Gently done', gentlePothole) : message('Too fast', roughPothole);
    case 'wire':
      return event.clear ? message('Under the wire', clearWire) : message('Caught the wire', snaggedWire);
    default:
      return null;
  }
}

const FALL_REASONS: Record<FallCause, string> = {
  wind: 'A bad omen for the valley. The wind caught the spire: lean on the rope as soon as you see the warning.',
  pothole: 'A bad omen for the valley. A pothole threw the spire: roll over them slowly.',
  wire: 'A bad omen for the valley. The spire caught the wires: stand straight before you reach them.',
  corner: 'A bad omen for the valley. You took the turn too fast.',
  tired: 'A bad omen for the valley. Your team was worn out when you needed them.',
  sway: 'The Rath fell—bad luck for the valley! Pull earlier with quick, short tugs.',
};

export const fallReason = (cause: FallCause): string => FALL_REASONS[cause];

/** Shown once each, on the first stretch, as the chariot rolls. */
export const TUTORIAL: readonly { at: number; keys: string; touch: string }[] = [
  { at: 0.3, keys: 'Press Space on the drumbeat', touch: 'Tap Pull Force on the drumbeat' },
  { at: 7, keys: 'Leaning right? Hold the left arrow', touch: 'Leaning right? Hold Pull left' },
  { at: 14, keys: 'Keep the tip in the white', touch: 'Keep the tip in the white' },
];

export function arrivalText(level: Level, isLast: boolean): { title: string; text: string } {
  return isLast
    ? { title: 'You reached Jawalakhel', text: 'The jewelled bhoto is held up for everyone to see, and the whole town is dancing.' }
    : { title: `You reached ${level.to}`, text: 'The Rath rests here tonight. The town will feast, and your teams can sleep.' };
}
