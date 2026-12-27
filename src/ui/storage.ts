import type { RathDesign, ThemeId } from '../world/themes';

/** Small things worth remembering between visits. Works, without remembering, if storage is blocked. */
interface Saved {
  bestScore: number;
  /** Index of the furthest level reached. */
  furthestLevel: number;
  muted: boolean;
  theme: ThemeId;
  rath: RathDesign;
}

const KEY = 'rato-rath';
const DEFAULTS: Saved = { bestScore: 0, furthestLevel: 0, muted: false, theme: 'festival', rath: 'evergreen' };

export function loadSaved(): Saved {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function save(changes: Partial<Saved>): Saved {
  const saved = { ...loadSaved(), ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Private browsing: the game still works, it just forgets.
  }
  return saved;
}
