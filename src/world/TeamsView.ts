import type Phaser from 'phaser';
import facts from '../assets/facts.json';
import { lerp } from '../core/math';
import type { Session } from '../core/Session';
import type { Atmosphere } from './Atmosphere';
import type { ChariotView } from './ChariotView';
import { GuideRope } from './GuideRope';
import { DEPTH, PEOPLE_SCALE, TEAM_LINE, WHEEL_LINE } from './layout';
import { parseOutfit, type Stance, type WindCloth } from './WindCloth';

const TEAM_SIZE = 5;
const SIZE = 0.9;
const PERSON_SCALE = PEOPLE_SCALE * SIZE;
const SPACING = 48;
const HAND_HEIGHT = 74 * SIZE;

const OUTFITS = facts.outfits.pullers.map(parseOutfit);
const PULLING: Stance = { neck: [-32, -83], hip: [-17, -47] };
const HOLDING: Stance = { neck: [-10, -86], hip: [-6, -47] };

interface Team {
  side: -1 | 1;
  /** Distance of the first person from the chariot. */
  start: number;
  people: Phaser.GameObjects.Sprite[];
  pulling: boolean | null;
  rope: GuideRope;
}

/** The two rope teams and their ropes. */
export class TeamsView {
  private readonly teams: Team[];

  constructor(
    scene: Phaser.Scene,
    private readonly chariot: ChariotView,
    private readonly air: Atmosphere,
    private readonly cloth: WindCloth,
  ) {
    const create = (side: -1 | 1, start: number): Team => ({
      side,
      start,
      pulling: null,
      rope: new GuideRope(scene, side),
      people: Array.from({ length: TEAM_SIZE }, () => scene.add.sprite(0, 0, 'crew', 'hold0-0').setScale(PERSON_SCALE).setDepth(DEPTH.teams).setFlipX(side === 1)),
    });
    this.teams = [create(-1, 190), create(1, 232)];
  }

  update(dt: number, x: number, session: Session): void {
    const { lean, speed } = session.chariot;
    for (const team of this.teams) {
      const { tension, isTired } = session.teams[team.side === -1 ? 'left' : 'right'];
      const pulling = tension > 0.45;
      if (pulling !== team.pulling) this.changePose(team, pulling);

      // Feet keep up with the wheels, and tired people strain slowly.
      const pace = Math.max(speed * 0.42, pulling ? (isTired ? 0.35 : 0.8) : 0.06);
      team.people.forEach((person, i) => {
        const tremble = pulling && isTired ? Math.sin(performance.now() * 0.03 + i) * 0.8 : 0;
        person.setPosition(x + team.side * (team.start + i * SPACING) + tremble, TEAM_LINE);
        person.anims.timeScale = pace;
        person.setTint(this.air.peopleTint);
        this.cloth.dress(person, SIZE, OUTFITS[lookOf(team, i)]!, pulling ? PULLING : HOLDING);
      });

      // The first person's hands move back as they lean on the rope.
      const knot = this.chariot.ropeKnot(team.side, lean);
      const hands = { x: team.side * (team.start - lerp(12, 4, tension)), y: TEAM_LINE - HAND_HEIGHT - WHEEL_LINE };
      team.rope.update(dt, x, knot, hands, SPACING * (TEAM_SIZE - 1) + 44, tension, this.air);
    }
  }

  private changePose(team: Team, pulling: boolean): void {
    team.pulling = pulling;
    team.people.forEach((person, i) => {
      person.play({ key: `${pulling ? 'pull' : 'hold'}${lookOf(team, i)}`, startFrame: (i * 3) % 8 });
    });
  }
}

const lookOf = (team: Team, i: number): number => (i * 2 + (team.side === 1 ? 1 : 0) + (i > 2 ? 1 : 0)) % 6;
