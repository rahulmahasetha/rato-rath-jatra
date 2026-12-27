import Phaser from 'phaser';
import type { Atmosphere } from './Atmosphere';
import type { ChariotView } from './ChariotView';
import { CHARIOT, GROUND } from './layout';
import { Mirror, MIRROR_REACH, MIRROR_STRETCH } from './Mirror';
import type { View } from './View';
import { multiplyColors } from './themes';
import { mixColors } from './weather';

const STREET_COLOR = 0x70404a;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMainSampler;
uniform sampler2D uMirror; // the town and the chariot, without the people
uniform vec2 uView;      // width and height of the view, in world units
uniform vec2 uOrigin;    // left edge of the view, and the street line below its top edge
uniform float uTime;
uniform float uWetness;
uniform float uRain;
uniform vec3 uStreet;
uniform vec4 uWheels;    // centres of the two wheels, from the left edge and the street line
uniform float uWheelRadius;
uniform vec4 uLight;     // the weather's light, and its strength
varying vec2 outTexCoord;

#define STRETCH ${MIRROR_STRETCH.toFixed(3)}
#define REACH ${MIRROR_REACH.toFixed(1)}

float random(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(random(cell), random(cell + vec2(1.0, 0.0)), f.x), mix(random(cell + vec2(0.0, 1.0)), random(cell + vec2(1.0, 1.0)), f.x), f.y);
}

// Rings spreading where raindrops land.
float rings(vec2 place) {
  vec2 cell = floor(place / 30.0);
  float seed = random(cell);
  float age = fract(uTime * 0.9 + seed * 7.0);
  vec2 centre = (cell + 0.3 + 0.4 * vec2(seed, random(cell + 9.0))) * 30.0;
  float radius = age * 13.0;
  float ring = 1.0 - smoothstep(0.0, 1.8, abs(length(place - centre) - radius));
  return ring * (1.0 - age) * step(random(cell + floor(uTime * 0.9 + seed * 7.0)), uRain);
}

void main() {
  vec4 color = texture2D(uMainSampler, outTexCoord);
  float down = (1.0 - outTexCoord.y) * uView.y;
  float depth = down - uOrigin.y;
  if (depth < 0.0) { gl_FragColor = color; return; }

  // Only bare street shines, in the open or in soft shade: anything of another colour is standing on it.
  float brightness = dot(color.rgb, uStreet) / dot(uStreet, uStreet);
  float bare = 1.0 - smoothstep(0.07, 0.14, distance(color.rgb, uStreet * clamp(brightness, 0.62, 1.12)));
  // The wheels are of wood much like the bricks, so they are left out by their shape.
  vec2 here = vec2(outTexCoord.x * uView.x, depth);
  float fromWheel = min(distance(here, uWheels.xy), distance(here, uWheels.zw)) - uWheelRadius;
  bare *= smoothstep(-0.5, 0.5, fromWheel);
  vec2 place = vec2(outTexCoord.x * uView.x + uOrigin.x, depth * 2.6);
  // Puddles start small and spread as the street gets wetter.
  float dry = mix(0.84, 0.4, uWetness);
  float puddle = smoothstep(dry, dry + 0.2, noise(place * vec2(0.011, 0.022)));

  // Still where the walls meet the street, and more broken further out.
  float ripple = (sin(depth * 1.1 + uTime * 2.4) * 1.1 + (noise(place * 0.08 + uTime * 0.7) - 0.5) * 7.0) * smoothstep(0.0, 26.0, depth);
  vec2 source = vec2(outTexCoord.x + ripple / uView.x, max(0.0, 1.0 - depth * STRETCH / REACH));
  vec3 reflection = mix(texture2D(uMirror, source).rgb, uLight.rgb, uLight.a) * vec3(0.8, 0.9, 1.0);
  reflection *= mix(1.0, clamp(brightness, 0.0, 1.0), 0.6);

  float shine = uWetness * bare;
  vec3 wet = mix(color.rgb, color.rgb * 0.7, shine);
  wet = mix(wet, reflection, shine * (0.2 + 0.52 * puddle));
  wet += vec3(0.75, 0.85, 0.95) * rings(place) * shine * 0.34;
  gl_FragColor = vec4(wet, color.a);
}
`;

/** Makes the bricks shine in the rain: they mirror the town and the chariot, more clearly in puddles. */
export class WetStreet extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  static readonly KEY = 'WetStreet';
  air: Atmosphere | null = null;
  seen: View | null = null;
  mirror: Mirror | null = null;
  chariot: ChariotView | null = null;

  constructor(game: Phaser.Game) {
    super({ game, name: WetStreet.KEY, fragShader: FRAGMENT_SHADER });
  }

  override onPreRender(): void {
    const { air, seen, chariot } = this;
    if (!air || !seen || !chariot) return;
    const street = Phaser.Display.Color.IntegerToRGB(mixColors(multiplyColors(STREET_COLOR, air.streetTint), air.look.light, air.look.lightAlpha));
    this.set2f('uView', seen.width, seen.height);
    this.set2f('uOrigin', seen.left % 6000, GROUND - seen.top);
    this.set1f('uTime', air.time % 600);
    this.set1f('uWetness', air.wetness);
    this.set1f('uRain', air.look.rain * 0.8);
    this.set3f('uStreet', street.r / 255, street.g / 255, street.b / 255);
    const light = Phaser.Display.Color.IntegerToRGB(air.look.light);
    this.set4f('uLight', light.r / 255, light.g / 255, light.b / 255, air.look.lightAlpha);
    const [left, right] = chariot.wheels;
    this.set4f('uWheels', left!.x - seen.left, left!.y - GROUND, right!.x - seen.left, right!.y - GROUND);
    this.set1f('uWheelRadius', CHARIOT.wheelRadius * CHARIOT.scale);
  }

  override onDraw(target: Phaser.Renderer.WebGL.RenderTarget): void {
    if (this.mirror) {
      this.set1i('uMirror', 1);
      this.bindTexture(this.mirror.texture, 1);
    }
    this.bindAndDraw(target);
  }
}

/** Switches the shine on while the street is wet, and off again so dry levels cost nothing. */
export class StreetShine {
  private pipeline: WetStreet | null = null;
  private readonly renderer: Phaser.Renderer.WebGL.WebGLRenderer | null;
  private readonly mirror: Mirror | null;
  allowed = true;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly air: Atmosphere,
    private readonly view: View,
    private readonly chariot: ChariotView,
  ) {
    this.renderer = scene.renderer.type === Phaser.WEBGL ? (scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer) : null;
    this.renderer?.pipelines.addPostPipeline(WetStreet.KEY, WetStreet);
    this.mirror = this.renderer && new Mirror(scene, this.renderer);
  }

  /** Gives the picture to reflect this frame, or null while the street is dry. */
  update(): Mirror | null {
    const wanted = this.allowed && this.mirror !== null && this.air.wetness > 0.01;
    if (wanted !== (this.pipeline !== null)) this.toggle(wanted);
    return wanted ? this.mirror : null;
  }

  private toggle(wanted: boolean): void {
    const camera = this.scene.cameras.main;
    if (!wanted) {
      camera.removePostPipeline(WetStreet.KEY);
      this.pipeline = null;
      return;
    }
    camera.setPostPipeline(WetStreet.KEY);
    const added = camera.getPostPipeline(WetStreet.KEY);
    this.pipeline = (Array.isArray(added) ? added[0] : added) as WetStreet;
    this.pipeline.air = this.air;
    this.pipeline.seen = this.view;
    this.pipeline.mirror = this.mirror;
    this.pipeline.chariot = this.chariot;
  }
}
