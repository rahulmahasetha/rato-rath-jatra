/** Steps from best-looking to fastest. */
const STEPS = [
  { pixelRatio: 2, walkers: 16, reflections: true },
  { pixelRatio: 1.5, walkers: 16, reflections: true },
  { pixelRatio: 1.25, walkers: 11, reflections: false },
  { pixelRatio: 1, walkers: 7, reflections: false },
] as const;

const SAMPLE_FRAMES = 90;
/** Slower than about 45 frames a second. */
const TOO_SLOW = 1 / 45;

export type QualityStep = (typeof STEPS)[number];
export const MOST_WALKERS = STEPS[0].walkers;

/** Watches the frame rate and lowers the detail until the game runs smoothly. */
export class Quality {
  private index = 0;
  private frames = 0;
  private time = 0;

  constructor(private readonly onChange: (step: QualityStep) => void) {}

  get step(): QualityStep {
    return STEPS[this.index]!;
  }

  get pixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, this.step.pixelRatio);
  }

  measure(dt: number): void {
    // Long gaps come from switching tabs, not from slow drawing.
    if (dt > 0.25) return;
    this.time += dt;
    if (++this.frames < SAMPLE_FRAMES) return;
    const average = this.time / this.frames;
    this.frames = this.time = 0;
    if (average <= TOO_SLOW || this.index === STEPS.length - 1) return;
    const before = this.pixelRatio;
    // Skip steps that would change nothing on this screen.
    do this.index++;
    while (this.index < STEPS.length - 1 && this.pixelRatio === before && this.step.walkers === STEPS[this.index - 1]!.walkers && this.step.reflections === STEPS[this.index - 1]!.reflections);
    this.onChange(this.step);
  }
}
