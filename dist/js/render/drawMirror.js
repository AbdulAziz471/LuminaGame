/* Sapphire mirrors (rotatable), gilded mirrors (fixed) and the rotation dial. */
import { MIRROR_HALF, MIRROR_HALF_W, HIT_RADIUS, SNAP_STEP, SNAP_THRESHOLD } from '../config.js';
import { SPR, roundRectPath } from './assets.js';
export { drawMirrorEyes } from './drawFaces.js';

export function drawMirrors(ctx, game, env) {
  const teach = game.level?.index === 0 && !env.interacted;
  for (const m of game.mirrors) {
    const active = m.dragId !== null;
    ctx.save();
    ctx.translate(m.x, m.y);

    if (!m.fixed && !game.demo) {
      // Grab zone = exactly what Input.js hit-tests (finger-sized on phones). Drawn clearly enough
      // that players can see where to touch, plus two curved arrows that say "this turns".
      const R = env.hitR || HIT_RADIUS;
      const zone = teach ? 0.16 + 0.1 * Math.sin(env.time * 0.004) : 0.13;
      ctx.globalAlpha = env.a(m.hover || active ? 0.28 : zone);
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = active ? 'rgba(34,211,238,0.12)' : 'rgba(165,243,252,0.08)';
      ctx.fill();
      ctx.strokeStyle = active ? '#67E8F9' : '#E2E8F0';
      ctx.lineWidth = active ? 1.5 : 1.1;
      ctx.stroke();
      if (!active) {
        ctx.globalAlpha = env.a(teach ? 0.58 + 0.22 * Math.sin(env.time * 0.004) : 0.38);
        ctx.strokeStyle = '#A5F3FC';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const ra = Math.max(46, R - 12);
        for (const s of [0, Math.PI]) {
          const a0 = s - 1.1, a1 = s - 0.4;
          ctx.beginPath();
          ctx.arc(0, 0, ra, a0, a1);
          const nx = Math.cos(a1), ny = Math.sin(a1);
          const hx = nx * ra, hy = ny * ra;
          ctx.moveTo(hx + nx * 4.5, hy + ny * 4.5);
          ctx.lineTo(hx - ny * 6, hy + nx * 6);
          ctx.lineTo(hx - nx * 4.5, hy - ny * 4.5);
          ctx.stroke();
        }
      }
    }

    ctx.globalAlpha = env.a(0.55);
    ctx.drawImage(SPR.shadow, -48, 14, 96, 26);
    ctx.rotate(m.angle);
    ctx.scale(1 - 0.22 * m.sq, 1 + 0.9 * m.sq);      // squash & stretch on snap (spring in mirrorPhysics.js)
    ctx.globalAlpha = env.a(1);

    if (active || m.hover || m.pulse > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = env.a(active ? 0.55 : m.hover ? 0.3 : m.pulse * 0.7);
      roundRectPath(ctx, -MIRROR_HALF - 3, -MIRROR_HALF_W - 3, MIRROR_HALF * 2 + 6, MIRROR_HALF_W * 2 + 6, 7);
      ctx.strokeStyle = 'rgba(34,211,238,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    roundRectPath(ctx, -MIRROR_HALF, -MIRROR_HALF_W, MIRROR_HALF * 2, MIRROR_HALF_W * 2, 4.5);
    ctx.fillStyle = m.fixed ? env.gr.fixedFill : env.gr.mirrorFill;
    ctx.fill();
    ctx.strokeStyle = m.fixed ? env.gr.fixedBorder : env.gr.mirrorBorder;
    ctx.lineWidth = m.fixed ? 1.8 : 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-MIRROR_HALF + 5, -MIRROR_HALF_W + 2.3);
    ctx.lineTo(MIRROR_HALF - 5, -MIRROR_HALF_W + 2.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-MIRROR_HALF + 6, MIRROR_HALF_W - 2);
    ctx.lineTo(MIRROR_HALF - 6, MIRROR_HALF_W - 2);
    ctx.strokeStyle = 'rgba(15,23,42,0.5)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-MIRROR_HALF + 3, 0);
    ctx.lineTo(MIRROR_HALF - 3, 0);
    ctx.strokeStyle = m.fixed ? 'rgba(254,243,199,0.5)' : 'rgba(224,242,254,0.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    if (m.fixed) {
      // bolted ends: this mirror cannot turn
      for (const bx of [-MIRROR_HALF + 7, MIRROR_HALF - 7]) {
        ctx.beginPath();
        ctx.arc(bx, 0, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#78350F';
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.rect(-3, -3, 6, 6);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawDials(ctx, game, env) {
  const baseR = Math.max(66, (env.hitR || HIT_RADIUS) - 4);
  for (const m of game.mirrors) {
    if (m.dial < 0.01) continue;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.globalAlpha = env.a(m.dial);

    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR - 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(34,211,238,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);

    const tickR = baseR + 1;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const t = i * SNAP_STEP;
      const len = i % 6 === 0 ? 9 : i % 2 === 0 ? 6 : 4;
      const c = Math.cos(t), s = Math.sin(t);
      ctx.moveTo(c * tickR, s * tickR);
      ctx.lineTo(c * (tickR + len), s * (tickR + len));
    }
    ctx.strokeStyle = 'rgba(34,211,238,0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const nearest = Math.round(m.angle / SNAP_STEP) * SNAP_STEP;
    const inZone = Math.abs(m.angle - nearest) <= SNAP_THRESHOLD;
    ctx.beginPath();
    for (const t of [m.angle, m.angle + Math.PI]) {
      const c = Math.cos(t), s = Math.sin(t);
      ctx.moveTo(c * (baseR - 6), s * (baseR - 6));
      ctx.lineTo(c * (baseR + 12), s * (baseR + 12));
    }
    ctx.strokeStyle = inZone ? 'rgba(253,230,138,0.92)' : 'rgba(165,243,252,0.65)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';
    const nc = Math.cos(m.needle), ns = Math.sin(m.needle);
    const tipR = baseR + 18;
    const midR = baseR * 0.45;
    ctx.beginPath();
    ctx.moveTo(nc * 12, ns * 12);
    ctx.lineTo(nc * midR, ns * midR);
    ctx.strokeStyle = 'rgba(34,211,238,0.25)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(nc * midR, ns * midR);
    ctx.lineTo(nc * tipR, ns * tipR);
    ctx.strokeStyle = 'rgba(165,243,252,0.9)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.drawImage(SPR.cyan, nc * tipR - 12, ns * tipR - 12, 24, 24);
    ctx.restore();
  }
}
