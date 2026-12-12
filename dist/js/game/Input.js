/* Pointer input: multi-touch mirror rotation. The mirror never jumps on touch, and a finger that stays close to
   the pivot turns it with damping (ROT_LEVER) so a thumb on a phone can set an exact angle. */
import { ROT_LEVER } from '../config.js';

const wrapPi = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

export class Input {
  constructor(canvas, viewport, game) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.game = game;
    this.drags = new Map();     // pointerId -> drag state
    this.onInteract = null;     // fired on any touch of the board

    canvas.addEventListener('pointerdown', (e) => this._down(e));
    canvas.addEventListener('pointermove', (e) => this._move(e));
    canvas.addEventListener('pointerup', (e) => this._up(e));
    canvas.addEventListener('pointercancel', (e) => this._up(e));
    canvas.addEventListener('lostpointercapture', (e) => this._up(e));
    canvas.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && !this.drags.size) for (const m of this.game.mirrors) m.hover = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** Drop every active drag (pause, win, level change). */
  cancelAll() {
    for (const [id, d] of this.drags) {
      d.m.dragId = null;
      d.m.target = d.m.goal;
      try { this.canvas.releasePointerCapture(id); } catch (err) { /* ignore */ }
    }
    this.drags.clear();
    for (const m of this.game.mirrors) m.hover = false;
    this.canvas.style.cursor = 'default';
  }

  _find(p, pointerType) {
    // Fingers are fat and imprecise; a mouse can be exact.
    const R = this.viewport.hitRadius * (pointerType === 'mouse' ? 0.8 : 1);
    let best = null, bd = R;
    for (const m of this.game.mirrors) {
      if (m.fixed || m.dragId !== null) continue;
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d <= bd) { bd = d; best = m; }
    }
    return best;
  }

  _down(e) {
    if (!this.game.interactive) return;
    this.onInteract?.();
    this.viewport.refreshRect();
    const p = this.viewport.toLogical(e);
    const m = this._find(p, e.pointerType);
    if (!m) return;
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    this.game.grab(m);
    m.dragId = e.pointerId;
    m.needle = Math.atan2(m.y - p.y, m.x - p.x);
    // goal starts at the mirror's own angle and only ever changes by the finger's *movement*, so there is no jump on touch
    this.drags.set(e.pointerId, { m, px: p.x, py: p.y, start: m.angle });
    this.canvas.style.cursor = 'grabbing';
  }

  _move(e) {
    const d = this.drags.get(e.pointerId);
    if (!d) {
      if (e.pointerType === 'mouse' && !this.drags.size) {
        const m = this.game.interactive ? this._find(this.viewport.toLogical(e), 'mouse') : null;
        for (const mm of this.game.mirrors) mm.hover = (mm === m);
        this.canvas.style.cursor = m ? 'grab' : 'default';
      }
      return;
    }
    e.preventDefault();
    const m = d.m;
    const co = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null;
    const samples = co && co.length ? co : [e];
    let q = null;
    for (const s of samples) {
      q = this.viewport.toLogical(s);
      const rx = d.px - m.x, ry = d.py - m.y;           // previous finger offset from the pivot
      const qx = q.x - m.x, qy = q.y - m.y;             // current offset
      const pr = Math.hypot(rx, ry), r = Math.hypot(qx, qy);
      if (pr >= 3 && r >= 3) {
        const dTheta = wrapPi(Math.atan2(qy, qx) - Math.atan2(ry, rx));
        // Far from the pivot the mirror follows the finger 1:1. Close to it, apply gentle damping (floor 0.72)
        // so thumb rotation feels fast and responsive without wild jitter right on the center dot.
        const gain = Math.max(0.72, Math.min(1, (pr + r) / (2 * ROT_LEVER)));
        m.goal += dTheta * gain;
      }
      d.px = q.x; d.py = q.y;
    }
    if (q && Math.hypot(q.x - m.x, q.y - m.y) > 6) m.needle = Math.atan2(m.y - q.y, m.x - q.x);
  }

  _up(e) {
    const d = this.drags.get(e.pointerId);
    if (!d) return;
    this.drags.delete(e.pointerId);
    try { this.canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    d.m.dragId = null;
    if (!this.game.won) this.game.release(d.m, d.start);
    this.canvas.style.cursor = this.drags.size ? 'grabbing' : 'default';
  }
}
