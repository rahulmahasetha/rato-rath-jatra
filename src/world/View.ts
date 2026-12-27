import type Phaser from 'phaser';
import { approach, lerp } from '../core/math';
import { GROUND } from './layout';

/** Lowest world line that must stay visible above the controls. */
const PLAY_FLOOR = GROUND + 58;
const OPEN_FLOOR = 720;
/** At least this much of the street must fit across a narrow screen. */
const MIN_WIDTH = 800;

/**
 * Decides which part of the world the screen shows.
 * The town always sits on the bottom edge, or on top of the controls while playing.
 */
export class View {
  left = 0;
  top = 0;
  width = 1280;
  height = 720;
  /** Where the chariot stands across the screen: 0 is the left edge. */
  focus = 0.5;

  private screenWidth = 1280;
  private screenHeight = 720;
  private pixelRatio = 1;
  private controlsHeight = 0;
  private targetFocus = 0.5;
  private zoom = 1;
  private floor = OPEN_FLOOR;

  constructor(private readonly camera: Phaser.Cameras.Scene2D.Camera) {
    camera.setOrigin(0, 0);
  }

  get right(): number {
    return this.left + this.width;
  }

  get bottom(): number {
    return this.top + this.height;
  }

  /** @param controlsHeight height in CSS pixels covered by the controls */
  setScreen(width: number, height: number, pixelRatio: number): void {
    this.screenWidth = width;
    this.screenHeight = height;
    this.pixelRatio = pixelRatio;
    this.settle(1);
  }

  setFraming(focus: number, controlsHeight: number): void {
    this.targetFocus = focus;
    this.controlsHeight = controlsHeight;
  }

  /** Jumps straight to the framing instead of gliding there. */
  snap(): void {
    this.settle(1);
  }

  follow(dt: number, x: number): void {
    this.settle(approach(dt, 0.35));
    this.left = x - this.width * this.focus;
    this.camera.setZoom(this.zoom * this.pixelRatio);
    this.camera.setScroll(this.left, this.top);
  }

  /** Places a world position across the screen, for sound: -1 is the left edge, 1 the right. */
  across(x: number): number {
    return ((x - this.left) / this.width) * 2 - 1;
  }

  private settle(amount: number): void {
    const playing = this.controlsHeight > 0;
    const targetFloor = playing ? PLAY_FLOOR : OPEN_FLOOR;
    const targetZoom = Math.min((this.screenHeight - this.controlsHeight) / targetFloor, this.screenWidth / MIN_WIDTH);
    this.floor = lerp(this.floor, targetFloor + this.controlsHeight / targetZoom, amount);
    this.zoom = lerp(this.zoom, targetZoom, amount);
    this.focus = lerp(this.focus, this.targetFocus, amount);
    this.width = this.screenWidth / this.zoom;
    this.height = this.screenHeight / this.zoom;
    this.top = this.floor - this.height;
  }
}
