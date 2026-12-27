const POINTS = 18;
const STEP = 1 / 120;
const MOST_STEPS = 8;
const GRAVITY = 1200;
const DAMPING = 0.984;
/** More passes make a stiffer rope. */
const PASSES = 28;
/** If an end jumps further than this, the scene has changed and the rope starts afresh. */
const JUMP = 160;

export interface Point {
  x: number;
  y: number;
}

/**
 * A rope fixed at both ends, as a chain of points with weight (Verlet integration).
 * It sags, swings in the wind, and snaps straight with a shiver when it is pulled tight.
 */
export class HangingRope {
  readonly points: Point[] = Array.from({ length: POINTS }, () => ({ x: 0, y: 0 }));
  private readonly before: Point[] = this.points.map((point) => ({ ...point }));
  private carried = 0;
  private isPlaced = false;

  /**
   * @param slack how much longer the rope is than the gap it spans: 0 is taut
   * @param wind from -1 to 1
   */
  update(dt: number, from: Point, to: Point, slack: number, wind: number): void {
    const [first, last] = [this.points[0]!, this.points[POINTS - 1]!];
    const jumped = Math.hypot(first.x - from.x, first.y - from.y) > JUMP || Math.hypot(last.x - to.x, last.y - to.y) > JUMP;
    if (!this.isPlaced || jumped) this.place(from, to);

    this.carried = Math.min(this.carried + dt, STEP * MOST_STEPS);
    const link = (Math.hypot(to.x - from.x, to.y - from.y) * (1 + slack)) / (POINTS - 1);
    while (this.carried >= STEP) {
      this.carried -= STEP;
      this.fall(wind);
      this.hold(from, to, link);
    }
    // The ends always meet the knot and the hands exactly.
    Object.assign(first, from);
    Object.assign(last, to);
  }

  private place(from: Point, to: Point): void {
    this.isPlaced = true;
    this.points.forEach((point, i) => {
      const t = i / (POINTS - 1);
      point.x = from.x + (to.x - from.x) * t;
      point.y = from.y + (to.y - from.y) * t;
      Object.assign(this.before[i]!, point);
    });
  }

  /** Every free point keeps moving as it was, pulled down by its weight and along by the wind. */
  private fall(wind: number): void {
    for (let i = 1; i < POINTS - 1; i++) {
      const point = this.points[i]!;
      const old = this.before[i]!;
      const [speedX, speedY] = [(point.x - old.x) * DAMPING, (point.y - old.y) * DAMPING];
      old.x = point.x;
      old.y = point.y;
      point.x += speedX + wind * 420 * STEP * STEP;
      point.y += speedY + GRAVITY * STEP * STEP;
    }
  }

  /** Moves neighbours until every link is the right length again. */
  private hold(from: Point, to: Point, link: number): void {
    for (let pass = 0; pass < PASSES; pass++) {
      Object.assign(this.points[0]!, from);
      Object.assign(this.points[POINTS - 1]!, to);
      for (let i = 0; i < POINTS - 1; i++) {
        const [a, b] = [this.points[i]!, this.points[i + 1]!];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const length = Math.hypot(dx, dy) || 1e-6;
        const correction = (0.5 * (length - link)) / length;
        a.x += dx * correction;
        a.y += dy * correction;
        b.x -= dx * correction;
        b.y -= dy * correction;
      }
    }
  }
}

/** Spaces points evenly along a line of points, so a pattern drawn on it is not stretched in places. */
export function resample(line: readonly Point[], result: Point[]): void {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.y - line[i - 1]!.y);

  let index = 1;
  let passed = 0;
  let length = Math.hypot(line[1]!.x - line[0]!.x, line[1]!.y - line[0]!.y);
  result.forEach((point, i) => {
    const wanted = (total * i) / (result.length - 1);
    while (index < line.length - 1 && passed + length < wanted) {
      passed += length;
      index++;
      length = Math.hypot(line[index]!.x - line[index - 1]!.x, line[index]!.y - line[index - 1]!.y);
    }
    const t = length ? Math.min(1, (wanted - passed) / length) : 0;
    const [a, b] = [line[index - 1]!, line[index]!];
    point.x = a.x + (b.x - a.x) * t;
    point.y = a.y + (b.y - a.y) * t;
  });
}
