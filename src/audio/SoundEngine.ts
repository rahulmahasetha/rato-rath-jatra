import { clamp } from '../core/math';
import type { SoundLibrary, SoundName } from './synth/library';
import SynthWorker from './synth.worker?worker&inline';

export interface PlayOptions {
  /** Place across the screen: -1 is the left edge, 1 the right edge. */
  x?: number;
  /** 0 is right in front, 1 is far away. */
  depth?: number;
  height?: number;
  gain?: number;
  rate?: number;
  /** How much of it goes to the courtyard echo. */
  echo?: number;
  delay?: number;
}

/** Lasting sounds. Each runs only while something in the town is making it. */
export type LoopName = 'murmur0' | 'murmur1' | 'rain' | 'wind' | 'water' | 'chant' | `${'fibres' | 'creak' | 'groan'}${0 | 1}`;

interface Loop {
  source: AudioBufferSourceNode;
  gain: GainNode;
  panner: PannerNode;
  target: number;
}

const MASTER_GAIN = 1.1;
const MAX_VOICES = 18;
/** The same sound cannot start twice within this many seconds. */
const LEAST_GAP = 0.05;
const SILENT = 0.004;
/** How quickly most lasting sounds fade. Ropes must stop as soon as they are let go. */
const FADE = 0.35;
const ROPE_FADE = 0.022;

const LOOPS: Record<LoopName, { sound: SoundName; place: readonly [x: number, y: number, z: number]; fade: number }> = {
  murmur0: { sound: 'murmur0', place: [-3.5, 0, -4], fade: FADE },
  murmur1: { sound: 'murmur1', place: [3.5, 0, -4.5], fade: FADE },
  rain: { sound: 'rain', place: [0, 4, 1.5], fade: FADE },
  wind: { sound: 'wind', place: [-4, 1, -1], fade: FADE },
  water: { sound: 'water', place: [0, -0.3, -3], fade: FADE },
  chant: { sound: 'chant', place: [0, 0, -2.5], fade: FADE },
  fibres0: { sound: 'ropeFibres', place: [-2, 0.4, -1.4], fade: ROPE_FADE },
  fibres1: { sound: 'ropeFibres', place: [2, 0.4, -1.4], fade: ROPE_FADE },
  creak0: { sound: 'ropeCreak', place: [-2, 0.6, -1.4], fade: ROPE_FADE },
  creak1: { sound: 'ropeCreak', place: [2, 0.6, -1.4], fade: ROPE_FADE },
  groan0: { sound: 'ropeGroan', place: [-2, 0, -1.4], fade: ROPE_FADE },
  groan1: { sound: 'ropeGroan', place: [2, 0, -1.4], fade: ROPE_FADE },
};

/**
 * Plays every sound at a place in 3D around the listener (best with headphones).
 * It is safe to call before sound is allowed or ready: it simply stays quiet.
 */
export class SoundEngine {
  private context: AudioContext | null = null;
  private buffers: Partial<Record<SoundName, AudioBuffer>> = {};
  private output!: GainNode;
  private echo!: ConvolverNode;
  private windFilter: BiquadFilterNode | null = null;
  private readonly lastStart = new Map<SoundName, number>();
  private readonly loops = new Map<LoopName, Loop>();
  private readonly wantedLoops = new Map<LoopName, { level: number; x?: number }>();
  private voices = 0;
  private suspended = false;

  constructor(private muted: boolean) {}

  get isMuted(): boolean {
    return this.muted;
  }

  /** Must first be called from a tap or key press: browsers block sound until then. */
  unlock(): void {
    if (this.muted) return;
    if (!this.context) void this.prepare();
    else if (!this.suspended) void this.context.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted) this.unlock();
    if (!this.context) return;
    this.output.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, this.context.currentTime, 0.05);
  }

  /** Freezes all sound while the game is paused. */
  setPaused(paused: boolean): void {
    this.suspended = paused;
    if (paused) void this.context?.suspend();
    else if (!this.muted) void this.context?.resume();
  }

  play(name: SoundName, { x = 0, depth = 0.3, height = 0, gain = 1, rate = 1, echo = 0.3, delay = 0 }: PlayOptions = {}): void {
    const { context } = this;
    const buffer = this.buffers[name];
    if (!context || !buffer || this.muted || context.state !== 'running' || this.voices >= MAX_VOICES) return;
    const startsAt = context.currentTime + delay;
    if (Math.abs(startsAt - (this.lastStart.get(name) ?? -1)) < LEAST_GAP) return;
    this.lastStart.set(name, startsAt);

    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate });
    const level = new GainNode(context, { gain });
    const panner = this.createPanner(x * 6, height * 3, -1.2 - depth * 4);
    source.connect(level).connect(panner).connect(this.output);
    if (echo > 0) panner.connect(new GainNode(context, { gain: echo })).connect(this.echo);
    this.voices++;
    source.onended = () => {
      this.voices--;
      panner.disconnect();
    };
    source.start(startsAt);
  }

  /**
   * Fades a lasting sound to a level, and optionally moves it. At 0 it fades out and stops completely.
   * @param rate raises or lowers its pitch, where 1 leaves it as it is
   */
  setLoop(name: LoopName, level: number, x?: number, rate?: number): void {
    const { context } = this;
    if (!context || !this.buffers[LOOPS[name].sound]) {
      this.wantedLoops.set(name, { level, x });
      return;
    }
    const isHeard = level > SILENT;
    if (!isHeard) return this.stopLoop(name, context);
    const loop = this.loops.get(name) ?? this.startLoop(name, context);
    if (rate !== undefined) loop.source.playbackRate.setTargetAtTime(rate, context.currentTime, 0.04);
    if (x !== undefined) loop.panner.positionX.setTargetAtTime(clamp(x, -1.6, 1.6) * 6, context.currentTime, 0.1);
    if (Math.abs(loop.target - level) < SILENT) return;
    loop.target = level;
    loop.gain.gain.setTargetAtTime(level, context.currentTime, LOOPS[name].fade);
  }

  /** Stronger wind whistles higher. */
  setWindPitch(strength: number): void {
    if (this.context) this.windFilter?.frequency.setTargetAtTime(280 + strength * 620, this.context.currentTime, 0.3);
  }

  private async prepare(): Promise<void> {
    const context = new AudioContext({ latencyHint: 'interactive' });
    this.context = context;
    void context.resume();

    const limiter = new DynamicsCompressorNode(context, { threshold: -16, ratio: 6, attack: 0.002 });
    this.output = new GainNode(context, { gain: 0 });
    this.output.connect(limiter).connect(context.destination);

    const library = await loadLibrary();
    for (const [name, { samples, rate }] of Object.entries(library)) {
      const buffer = new AudioBuffer({ length: samples.length, sampleRate: rate });
      buffer.copyToChannel(samples, 0);
      this.buffers[name as SoundName] = buffer;
    }
    this.echo = this.createEcho(context, library);
    this.output.gain.setTargetAtTime(this.muted ? 0 : MASTER_GAIN, context.currentTime, 0.4);
    for (const [name, { level, x }] of this.wantedLoops) this.setLoop(name, level, x);
  }

  private createEcho(context: AudioContext, { echoLeft, echoRight }: SoundLibrary): ConvolverNode {
    const buffer = new AudioBuffer({ length: echoLeft.samples.length, numberOfChannels: 2, sampleRate: echoLeft.rate });
    buffer.copyToChannel(echoLeft.samples, 0);
    buffer.copyToChannel(echoRight.samples, 1);
    // The browser needs the echo at its own sample rate; play it once offline if they differ.
    const convolver = new ConvolverNode(context);
    if (context.sampleRate === echoLeft.rate) convolver.buffer = buffer;
    else {
      const offline = new OfflineAudioContext(2, Math.ceil(buffer.duration * context.sampleRate), context.sampleRate);
      const source = new AudioBufferSourceNode(offline, { buffer });
      source.connect(offline.destination);
      source.start();
      void offline.startRendering().then((converted) => (convolver.buffer = converted));
    }
    convolver.connect(new GainNode(context, { gain: 0.5 })).connect(this.output);
    return convolver;
  }

  private startLoop(name: LoopName, context: AudioContext): Loop {
    const buffer = this.buffers[LOOPS[name].sound]!;
    const source = new AudioBufferSourceNode(context, { buffer, loop: true });
    const gain = new GainNode(context, { gain: 0 });
    const panner = this.createPanner(...LOOPS[name].place);
    if (name === 'wind') {
      this.windFilter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 300, Q: 1.1 });
      source.connect(this.windFilter).connect(gain);
    } else source.connect(gain);
    gain.connect(panner).connect(this.output);
    source.onended = () => panner.disconnect();
    // A chant begins with its first words. The rest have no beginning.
    source.start(0, name === 'chant' ? 0 : Math.random() * buffer.duration);
    const loop = { source, gain, panner, target: 0 };
    this.loops.set(name, loop);
    return loop;
  }

  private stopLoop(name: LoopName, context: AudioContext): void {
    const loop = this.loops.get(name);
    if (!loop) return;
    this.loops.delete(name);
    const { fade } = LOOPS[name];
    loop.gain.gain.setTargetAtTime(0, context.currentTime, fade);
    loop.source.stop(context.currentTime + fade * 6);
  }

  private createPanner(x: number, y: number, z: number): PannerNode {
    return new PannerNode(this.context!, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2, rolloffFactor: 0.8, positionX: x, positionY: y, positionZ: z });
  }
}

/** Uses a worker where possible, and falls back to the main thread where workers are blocked. */
function loadLibrary(): Promise<SoundLibrary> {
  const onMainThread = () => import('./synth/library').then(({ makeLibrary }) => makeLibrary());
  return new Promise((resolve) => {
    try {
      const worker = new SynthWorker();
      worker.onmessage = ({ data }: MessageEvent<SoundLibrary>) => {
        worker.terminate();
        resolve(data);
      };
      worker.onerror = () => resolve(onMainThread());
    } catch {
      resolve(onMainThread());
    }
  });
}
