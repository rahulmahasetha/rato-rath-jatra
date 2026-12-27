/**
 * Every number that decides how the game feels, in one place.
 * Angles are in degrees (positive = leaning right), distances in metres, times in seconds.
 */
export const TUNING = {
  /** Physics runs at a fixed rate, so the game plays the same on every screen. */
  step: 1 / 120,

  lean: {
    /** Inside this angle the chariot counts as upright. */
    safe: 7,
    /** Past this angle the crowd gasps: recovering from here is a "near fall saved". */
    danger: 16,
    /** Past this angle nothing can stop it. */
    fall: 24,
    /** Air and rope friction that calms the sway. */
    damping: 0.95,
    /** How much harder the spire falls at full speed. */
    speedInstability: 0.3,
  },

  rope: {
    /** Strongest turning force of a fresh team, in degrees per second squared. */
    strength: 34,
    /** Seconds for a team to take up the slack. */
    response: 0.13,
    drain: 0.17,
    recover: 0.2,
    /** A worn-out team still pulls with this share of its strength. */
    tiredStrength: 0.4,
    /** Below this stamina the strength starts to fade. */
    tiredBelow: 0.3,
  },

  drive: {
    maxSpeed: 5,
    /** Share of speed lost each second when nobody heaves. */
    friction: 0.34,
    heave: 0.95,
    perfectHeave: 1.45,
    cooldown: 0.42,
    /** A heave jerks the spire backwards; one on the beat hardly does. */
    jerk: 5.5,
    perfectJerk: 1.2,
    staminaCost: 0.025,
  },

  beat: {
    /** Seconds between the big drum strokes the crowd heaves on. */
    period: 1.25,
    /** How far from the stroke a heave still counts as perfect. */
    window: 0.17,
  },

  hazards: {
    /** Seconds of warning before the wind hits. */
    gustWarning: 2.4,
    /** Metres before a hazard at which the player is told about it. */
    lookAhead: 13,
    /** Rolling over a pothole slower than this, in metres per second, counts as careful. */
    gentleSpeed: 2,
    potholeJolt: 3.4,
    potholeJoltPerSpeed: 3.1,
    /** The spire must be this straight to slip under a wire. */
    wireClearance: 9,
    wireSnag: 11,
    cornerForcePerSpeed: 3.1,
  },

  score: {
    perMetre: 10,
    perfectHeave: 40,
    nearFallSaved: 250,
    blessing: 400,
    /** Passing a pothole slowly, or under a wire standing straight. */
    gentlePothole: 60,
    clearWire: 120,
    /** Penalties. */
    roughPothole: -60,
    snaggedWire: -150,
    /** Seconds upright to raise the steadiness multiplier by one. */
    steadyStep: 6,
    maxMultiplier: 4,
  },
} as const;
