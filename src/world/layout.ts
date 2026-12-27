/** World units: the design is drawn 720 units tall, whatever the screen size. */
export const GROUND = 606;
/** The line the chariot's wheels roll on. */
export const WHEEL_LINE = GROUND + 14;
/** The pulling teams stand a little closer to the viewer. */
export const TEAM_LINE = GROUND + 46;

/** How many world units the street moves for one metre. */
export const UNITS_PER_METRE = 46;

/** Pixels per unit in the sprite sheets. Must match tools/art/sheets.mjs. */
export const PEOPLE_SCALE = 1 / 1.45;
export const TOWN_SCALE = 1 / 1.5;

/** The chariot's proportions. Must match tools/art/chariot.mjs. */
export const CHARIOT = {
  scale: 0.92,
  spireBase: 186,
  spireTop: 512,
  segments: 12,
  ropeHeight: 440,
  wheelX: 58,
  wheelY: -36,
  wheelRadius: 38,
} as const;

/** Drawing order, back to front. */
export const DEPTH = {
  clouds: 0,
  farHills: 1,
  nearHills: 2,
  birds: 3,
  farTown: 4,
  town: 5,
  townDetail: 6,
  bystanders: 7,
  street: 8,
  shade: 8.2,
  streetMarks: 9,
  backWalkers: 10,
  gauge: 11,
  chariot: 12,
  ropes: 14,
  teams: 15,
  foreground: 16,
  glow: 17,
  effects: 18,
  weather: 20,
} as const;
