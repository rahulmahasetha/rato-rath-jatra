import { LEVELS } from '../core/levels';
import { TUNING } from '../core/tuning';
import type { HazardKind, Level, Weather } from '../core/types';
import { WEATHER } from '../world/weather';

export type Topic = 'play' | 'points' | 'rules' | 'route';

/** What is special about each destination. */
const PLACES: Record<string, string> = {
  Gabahal: 'You leave Pulchowk, where the Rath is built each year, past its ancient stupa. Gabahal is the first resting place on the way.',
  Sundhara: 'A crowded bazaar of painted shop houses, with brass, cloth and spices for sale and marigolds and low wires overhead. Sundhara means “golden water spout”.',
  Lagankhel: 'The old quarter: carved windows, stone taps, potters and a tall stone temple. It is the only stretch with rain. In Lagankhel the real Rath circles a sacred tree, and a coconut is dropped from its top.',
  Jawalakhel: 'The last and longest pull, down a wide road of balconies, tea stalls and trees in flower, to a festival ground of temples and banners. Here the whole town dances, and the festival ends with Bhoto Jatra, when a jewelled vest is held up for the crowd to see.',
};

const WEATHER_NAMES: Record<Weather, string> = {
  clear: 'clear sky',
  cloudy: 'gathering clouds',
  drizzle: 'light drizzle',
  downpour: 'heavy rain and thunder',
  golden: 'golden evening light',
};

function describeWeather({ weather: [start, end] }: Level): string {
  const isDry = WEATHER[start].rain === 0 && WEATHER[end].rain === 0;
  const change = start === end ? WEATHER_NAMES[start] : `${WEATHER_NAMES[start]}, then ${WEATHER_NAMES[end]}`;
  return isDry ? `Dry: ${change}` : `Wet: ${change}`;
}

const HAZARD_NAMES: Record<HazardKind, readonly [one: string, many: string]> = {
  pothole: ['pothole', 'potholes'],
  wire: ['low wire', 'low wires'],
  corner: ['sharp turn', 'sharp turns'],
  shrine: ['shrine', 'shrines'],
};

const count = (amount: number, [one, many]: readonly [string, string]): string => `${amount} ${amount === 1 ? one : many}`;

function describeWind({ gusts, breeze }: Level): string {
  const strongest = Math.max(0, ...gusts.map((gust) => gust.force));
  const feel = breeze < 0.15 ? 'Light breeze' : breeze < 0.3 ? 'Steady breeze' : 'Strong wind';
  return `${feel}, ${count(gusts.length, [strongest >= 13 ? 'hard gust' : 'gust', strongest >= 13 ? 'hard gusts' : 'gusts'])}`;
}

function describeRoad({ hazards }: Level): string {
  const kinds = Object.keys(HAZARD_NAMES) as HazardKind[];
  const parts = kinds.map((kind) => [hazards.filter((hazard) => hazard.kind === kind).length, kind] as const).filter(([amount]) => amount > 0);
  return parts.map(([amount, kind]) => count(amount, HAZARD_NAMES[kind])).join(', ');
}

const describeBalance = ({ instability }: Level): string => (instability < 0.9 ? 'Gentle' : instability < 1.1 ? 'Steady hands needed' : instability < 1.25 ? 'Hard' : 'Hardest');

const HOW_TO_PLAY = `
  <p class="goal">Pull the Rath of Rato Machhindranath from Pulchowk to Jawalakhel without letting it fall.</p>
  <div class="lessons">
    <div>
      <h3>Pull against the lean</h3>
      <p>Two rope teams hold the tall spire. If it leans right, pull left. If it leans left, pull right. Keep its tip in the white part of the arc.</p>
    </div>
    <div>
      <h3>Pull Force on the drumbeat</h3>
      <p>Use Pull Force to move forward. When the ring closes on the button, you go faster and the spire stays calm.</p>
    </div>
    <div>
      <h3>Rest your teams</h3>
      <p>Pulling uses up the bar on each rope button, and tired teams pull weakly. Let go when the spire stands straight.</p>
    </div>
  </div>
  <h3>Controls</h3>
  <table>
    <tr><td>Pull left</td><td><kbd>←</kbd> or <kbd>A</kbd></td><td>Hold “Pull left”</td></tr>
    <tr><td>Pull right</td><td><kbd>→</kbd> or <kbd>D</kbd></td><td>Hold “Pull right”</td></tr>
    <tr><td>Pull Force (move forward)</td><td><kbd>Space</kbd> or <kbd>↑</kbd></td><td>Tap “Pull Force”</td></tr>
    <tr><td>Pause</td><td><kbd>Esc</kbd> or <kbd>P</kbd></td><td>Pause button</td></tr>
  </table>`;

const signed = (points: number): string => (points > 0 ? `+${points}` : `−${Math.abs(points)}`);
const row = (what: string, amount: string, isLoss = false): string => `<tr><td>${what}</td><td class="amount ${isLoss ? 'loss' : 'gain'}">${amount}</td></tr>`;

/** Reads the real numbers, so the guide can never disagree with the game. */
function pointsGuide(): string {
  const { score, lean, hazards } = TUNING;
  return `
  <div class="ledger">
  <section>
  <h3>You gain</h3>
  <table>
    ${row('Every metre you travel', `+${score.perMetre}`)}
    ${row(`Standing straight: every ${score.steadyStep} seconds in the white raises your distance points, up to ${score.maxMultiplier} times`, `x2 to x${score.maxMultiplier}`)}
    ${row('A Pull Force on the drumbeat. Each one in a row is worth more, up to five', `+${score.perfectHeave} to +${score.perfectHeave * 5}`)}
    ${row(`Saving a near fall: past ${lean.danger}° and back to the white`, signed(score.nearFallSaved))}
    ${row('Passing a shrine without leaving the white', signed(score.blessing))}
    ${row('Slipping under a wire', signed(score.clearWire))}
    ${row(`Rolling gently over a pothole, below ${hazards.gentleSpeed} metres a second`, signed(score.gentlePothole))}
  </table>
  </section>
  <section>
  <h3>You lose</h3>
  <table>
    ${row('Hitting a pothole too fast', signed(score.roughPothole), true)}
    ${row('Catching the spire on a wire', signed(score.snaggedWire), true)}
    ${row('Leaning into the red', 'Multiplier back to x1', true)}
    ${row('Pull Force off the beat', 'Streak back to zero', true)}
    ${row('Letting the Rath fall', 'All points from this stretch', true)}
  </table>
  </section>
  </div>`;
}

const RULES = `
  <ol class="rules">
    <li>The Rath must stand. If the spire leans more than ${TUNING.lean.fall}°, it falls and the stretch is lost.</li>
    <li>After a fall you start the same stretch again, with the score you had when you first reached it. You can try as often as you like.</li>
    <li>Reach the next stop to finish a stretch. There are ${LEVELS.length}, and your score carries on from one to the next.</li>
    <li>Only Pull Force moves the Rath. It slows down by itself when you stop.</li>
    <li>The faster you go, the harder the spire sways.</li>
    <li>Every Pull Force tires both teams a little. A team below ${Math.round((TUNING.rope.tiredBelow / 2) * 100)}% is worn out and pulls weakly.</li>
    <li>Wind always gives a warning first. It pushes the spire the way it blows, so pull the other way.</li>
    <li>Sharp turns push harder the faster you take them.</li>
    <li>Wires need a spire within ${TUNING.hazards.wireClearance}° of straight. If it catches, you lose points and speed.</li>
    <li>A blessing at a shrine gives both teams all their strength back.</li>
    <li>Your best score is kept on this device.</li>
  </ol>`;

const routeGuide = (current: number | null): string => `
  <ol class="stretches">
    ${LEVELS.map(
      (level, i) => `
    <li${i === current ? ' class="here"' : ''}>
      <h3>${level.from} to ${level.to}</h3>
      <p>${PLACES[level.to] ?? ''}</p>
      <dl>
        <div><dt>Distance</dt><dd>${level.length} m</dd></div>
        <div><dt>Weather</dt><dd>${describeWeather(level)}</dd></div>
        <div><dt>Wind</dt><dd>${describeWind(level)}</dd></div>
        <div><dt>Road</dt><dd>${describeRoad(level)}</dd></div>
        <div><dt>Balance</dt><dd>${describeBalance(level)}</dd></div>
      </dl>
    </li>`,
    ).join('')}
  </ol>`;

/** The Help screen: four topics behind tabs. */
export class Help {
  private readonly panel = document.querySelector<HTMLElement>('.help')!;
  private readonly tabs = [...this.panel.querySelectorAll<HTMLElement>('[role="tab"]')];

  constructor() {
    this.fill('play', HOW_TO_PLAY);
    this.fill('points', pointsGuide());
    this.fill('rules', RULES);
    for (const [i, tab] of this.tabs.entries()) {
      tab.addEventListener('click', () => this.select(tab));
      tab.addEventListener('keydown', ({ key }) => {
        const step = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        const next = this.tabs[(i + step + this.tabs.length) % this.tabs.length]!;
        this.select(next);
        next.focus();
      });
    }
  }

  /** @param currentLevel marks the stretch being played, or null when not playing */
  open(topic: Topic, currentLevel: number | null): void {
    this.fill('route', routeGuide(currentLevel));
    this.select(this.tabs.find((tab) => tab.id === `tab-${topic}`)!);
    this.panel.querySelector('.here')?.scrollIntoView({ block: 'nearest' });
  }

  private select(chosen: HTMLElement): void {
    for (const tab of this.tabs) {
      const isChosen = tab === chosen;
      tab.setAttribute('aria-selected', String(isChosen));
      tab.tabIndex = isChosen ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')!)!.hidden = !isChosen;
    }
    this.panel.scrollTop = 0;
  }

  private fill(topic: Topic, html: string): void {
    document.getElementById(`topic-${topic}`)!.innerHTML = html;
  }
}
