/* High-DPI canvas + 800x1200 virtual coordinate system, centred and uniformly scaled. */
import { W, H, WALL_MARGIN, FIT_W, HIT_RADIUS, HIT_RADIUS_PX, HIT_RADIUS_MAX } from '../config.js';

export class Viewport {
  constructor(canvas, stage) {
    this.canvas = canvas;
    this.stage = stage;
    this.cssW = 1; this.cssH = 1;
    this.dpr = 1; this.scale = 1;
    this.dprCap = 2;                 // lowered by App.js on weaker devices (see core/Quality.js)
    this.offX = 0; this.offY = 0;
    this.rect = { left: 0, top: 0 }; // cached canvas position — reading it per pointermove forces a layout every touch sample
    this.bounds = { x0: 0, y0: 0, x1: W, y1: H };  // visible area in logical units (beam walls)
    this.listeners = [];
    this._timer = 0;

    const later = (ms) => () => { clearTimeout(this._timer); this._timer = setTimeout(() => this.resize(), ms); };
    window.addEventListener('resize', later(120));
    window.addEventListener('orientationchange', later(260));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', later(120));
    this.resize();
  }

  onResize(fn) { this.listeners.push(fn); }

  /** Lower (or raise) the canvas resolution cap; re-lays-out only when it actually changes. */
  setDprCap(cap) {
    if (cap === this.dprCap) return;
    this.dprCap = cap;
    this.resize();
  }

  refreshRect() {
    const r = this.canvas.getBoundingClientRect();
    this.rect.left = r.left; this.rect.top = r.top;
  }

  resize() {
    const r = this.stage.getBoundingClientRect();
    this.cssW = Math.max(1, r.width);
    this.cssH = Math.max(1, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    // Fit the playable width (FIT_W) rather than the full 800 so pieces render ~8% larger on phones.
    this.scale = Math.min(this.cssW / FIT_W, this.cssH / H);
    this.offX = (this.cssW - W * this.scale) / 2;
    this.offY = (this.cssH - H * this.scale) / 2;
    this.bounds.x0 = -this.offX / this.scale - WALL_MARGIN;
    this.bounds.y0 = -this.offY / this.scale - WALL_MARGIN;
    this.bounds.x1 = (this.cssW - this.offX) / this.scale + WALL_MARGIN;
    this.bounds.y1 = (this.cssH - this.offY) / this.scale + WALL_MARGIN;
    this.refreshRect();
    for (const fn of this.listeners) fn(this);
  }

  /** Pointer/touch event → logical board coordinates. */
  toLogical(e) {
    return {
      x: (e.clientX - this.rect.left - this.offX) / this.scale,
      y: (e.clientY - this.rect.top - this.offY) / this.scale
    };
  }

  /** Grab radius around a mirror pivot in logical units: at least HIT_RADIUS, and at least HIT_RADIUS_PX on screen. */
  get hitRadius() {
    return Math.min(HIT_RADIUS_MAX, Math.max(HIT_RADIUS, HIT_RADIUS_PX / this.scale));
  }

  /** Device-pixel scale for the board transform. */
  get px() { return this.scale * this.dpr; }
}
