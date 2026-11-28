// FEAST OR FLEE — 2D overlay canvas: HUD, banners, title/pause/caught/escaped screens.
import { CFG } from './config.js';

function heart(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
function panel(ctx, x, y, w, h, fill, stroke, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r || 24);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function pill(ctx, x, y, w, h, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, s, x, y, size, color, align, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px "Arial Black", Arial, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 6);
  ctx.strokeStyle = 'rgba(40,20,10,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color || '#fff3d6';
  ctx.fillText(s, x, y);
}

export class Overlay {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 1280; this.h = 720;
  }
  resize(w, h) {
    this.cv.width = w; this.cv.height = h;
    this.w = w; this.h = h;
  }
  // ui: { screen, world, modeKey, modeIdx, best, bestStars, muted, time,
  //       banner:{text,sub,t}, spotted (0..1), tips }
  draw(ui) {
    const ctx = this.ctx;
    const W = this.w, H = this.h;
    const sx = W / 1280, sy = H / 720;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(sx, sy);
    const w = ui.world;
    if (ui.screen === 'title') this.title(ui);
    else if (ui.screen === 'paused') { this.hud(ui); this.dim(0.55); this.center('PAUSED', 'P / click to keep running', 64); }
    else if (ui.screen === 'caught') { this.hud(ui); this.dim(0.45); this.caught(ui); }
    else if (ui.screen === 'escaped') { this.hud(ui); this.dim(0.4); this.escaped(ui); }
    else this.hud(ui);
    // Danger vignette when Otis is right behind.
    if (ui.screen === 'playing' && w && w.gap < 3 && w.status === 'playing') {
      const a = (3 - w.gap) / 3 * (0.25 + 0.15 * Math.sin(ui.time * 8));
      const g = ctx.createRadialGradient(640, 360, 300, 640, 360, 700);
      g.addColorStop(0, 'rgba(255,0,0,0)');
      g.addColorStop(1, 'rgba(255,0,0,' + a.toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 720);
    }
    ctx.restore();
  }
  dim(a) {
    this.ctx.fillStyle = 'rgba(20,10,5,' + a + ')';
    this.ctx.fillRect(0, 0, 1280, 720);
  }
  center(big, small, size) {
    text(this.ctx, big, 640, 320, size || 64, '#fff3d6', 'center');
    if (small) text(this.ctx, small, 640, 400, 22, '#ffd166', 'center');
  }
  hud(ui) {
    const ctx = this.ctx;
    const w = ui.world;
    if (!w) return;
    // Top-left: score.
    pill(ctx, 24, 20, 230, 64, 'rgba(40,20,10,0.62)');
    text(ctx, 'SCORE', 42, 40, 15, '#ffd166');
    text(ctx, String(Math.floor(w.score)), 42, 66, 30, '#fff3d6');
    if (w.comboMul > 1.01) text(ctx, 'x' + w.comboMul.toFixed(2), 200, 66, 20, '#7df9ff');
    // Top-center: distance bar + leg.
    pill(ctx, 430, 20, 420, 64, 'rgba(40,20,10,0.62)');
    const leg = CFG.legs[w.legIndex];
    text(ctx, 'LEG ' + (w.legIndex + 1) + ' · ' + leg.name, 640, 40, 15, '#ffd166', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(450, 54, 380, 12);
    ctx.fillStyle = '#7ddb52';
    ctx.fillRect(450, 54, 380 * (w.distance / CFG.trackLen), 12);
    for (let i = 1; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(450 + 380 * i / 6 - 1, 52, 2, 16); }
    text(ctx, Math.floor(w.distance) + 'm / ' + CFG.trackLen + 'm', 640, 78, 13, '#fff3d6', 'center');
    // Top-right: lives + shields.
    pill(ctx, 1026, 20, 230, 64, 'rgba(40,20,10,0.62)');
    text(ctx, 'LIVES', 1044, 40, 15, '#ffd166');
    for (let i = 0; i < w.maxLives; i++) heart(ctx, 1060 + i * 26, 64, 20, i < w.lives ? '#ff5555' : 'rgba(255,255,255,0.22)');
    if (w.shields > 0) text(ctx, '🛡x' + w.shields, 1190, 64, 18, '#7df9ff');
    // Boss bar.
    if (w.boss) {
      pill(ctx, 440, 100, 400, 44, 'rgba(60,10,10,0.72)', '#ff5555');
      text(ctx, w.boss.def.name, 640, 114, 16, '#ff8888', 'center');
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(460, 128, 360, 8);
      ctx.fillStyle = '#ff5555';
      ctx.fillRect(460, 128, 360 * (w.boss.t / w.boss.def.dur), 8);
    }
    // Relic timers.
    let ry = 100;
    for (const k in w.relicT) {
      if (w.relicT[k] > 0) {
        const r = CFG.relics[k];
        pill(ctx, 1026, ry, 230, 30, 'rgba(40,20,10,0.62)');
        text(ctx, r.label + ' ' + Math.ceil(w.relicT[k]) + 's', 1040, ry + 15, 13, '#7df9ff');
        ry += 36;
      }
    }
    // Bottom-left: stamina.
    pill(ctx, 24, 636, 230, 48, 'rgba(40,20,10,0.62)');
    text(ctx, w.sprintLocked ? 'SPRINT …' : 'SPRINT [SHIFT]', 40, 652, 13, w.sprintLocked ? '#ff8888' : '#ffd166');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(40, 664, 198, 10);
    ctx.fillStyle = w.sprintLocked ? '#ff5555' : '#4cc9f0';
    ctx.fillRect(40, 664, 198 * (w.stamina / CFG.staminaMax), 10);
    // Bottom-center: Otis meter.
    pill(ctx, 470, 636, 340, 48, 'rgba(40,20,10,0.62)');
    const st = w.farmerState === 'search' ? 'SEARCHING…' : w.farmerState === 'frozen' ? 'FROZEN!' : w.farmerState === 'grab' ? 'GRAB!' : 'CHASING';
    text(ctx, 'OTIS · ' + st, 490, 652, 13, w.farmerState === 'grab' ? '#ff5555' : '#ffd166');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(490, 664, 300, 10);
    const gapFrac = w.gap / 16;
    ctx.fillStyle = gapFrac > 0.5 ? '#7ddb52' : gapFrac > 0.25 ? '#ffd166' : '#ff5555';
    ctx.fillRect(490, 664, 300 * gapFrac, 10);
    // Bottom-right: controls hint.
    text(ctx, 'SPACE jump · ↓ duck / hide · ← → dodge · SHIFT sprint', 1256, 660, 13, 'rgba(255,243,214,0.75)', 'right');
    // Hidden badge.
    if (w.hidden) {
      pill(ctx, 560, 300, 160, 44, 'rgba(20,60,20,0.8)', '#90e0a0');
      text(ctx, 'HIDDEN', 640, 322, 22, '#90e0a0', 'center');
    }
    // SPOTTED flash.
    if (ui.spotted > 0) {
      ctx.save();
      ctx.globalAlpha = ui.spotted;
      pill(ctx, 490, 210, 300, 64, 'rgba(120,10,10,0.85)', '#ff5555');
      text(ctx, 'SPOTTED!', 640, 242, 34, '#ffffff', 'center');
      ctx.restore();
    }
    // Leg banner.
    if (ui.banner && ui.banner.t < 2.2) {
      const a = ui.banner.t < 1.6 ? 1 : 1 - (ui.banner.t - 1.6) / 0.6;
      ctx.save();
      ctx.globalAlpha = a;
      text(ctx, ui.banner.text, 640, 190, 44, '#fff3d6', 'center');
      if (ui.banner.sub) text(ctx, ui.banner.sub, 640, 232, 20, '#ffd166', 'center');
      ctx.restore();
    }
    // Floaters.
    for (const f of w.floaters) {
      const fx = 320 + f.lane * 320;
      const fy = 420 - f.y * 60 - f.t * 60;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      text(ctx, f.text, fx, fy, 22, f.color, 'center');
      ctx.restore();
    }
    if (ui.muted) text(ctx, 'MUTED (M)', 1256, 40, 14, '#ffd166', 'right');
  }
  title(ui) {
    const ctx = this.ctx;
    // Backdrop panel.
    panel(ctx, 240, 90, 800, 540, 'rgba(30,15,8,0.78)', '#ffd166');
    text(ctx, CFG.title, 640, 165, 72, '#fff3d6', 'center');
    text(ctx, CFG.subtitle, 640, 225, 24, '#ffd166', 'center');
    text(ctx, 'Thanksgiving is at 6. Dinner is YOU.', 640, 268, 20, '#fff3d6', 'center');
    text(ctx, 'Run 1500m through 6 legs, dodge the farmer, the ovens and the knives.', 640, 296, 17, 'rgba(255,243,214,0.85)', 'center');
    // Mode selector.
    text(ctx, 'MODE  (C to change)', 640, 340, 16, '#ffd166', 'center');
    CFG.modeOrder.forEach((k, i) => {
      const m = CFG.modes[k];
      const x = 360 + i * 280;
      const sel = ui.modeKey === k;
      pill(ctx, x - 90, 360, 180, 64, sel ? 'rgba(255,209,102,0.9)' : 'rgba(255,255,255,0.10)', sel ? '#ffd166' : 'rgba(255,255,255,0.3)');
      text(ctx, m.label, x, 380, 13, sel ? '#3b2f2f' : '#fff3d6', 'center');
      text(ctx, m.desc, x, 406, 10, sel ? '#3b2f2f' : 'rgba(255,243,214,0.7)', 'center');
    });
    text(ctx, '← → dodge · SPACE jump (again = flap) · ↓ duck / hide in hay · SHIFT sprint', 640, 460, 16, '#fff3d6', 'center');
    text(ctx, 'Grab corn to push Otis back. Golden corn, feathers, relics help you escape.', 640, 488, 16, '#fff3d6', 'center');
    if (ui.best > 0) text(ctx, 'BEST ' + Math.floor(ui.best) + '  ·  STARS ' + ui.bestStars + '/18', 640, 524, 16, '#7df9ff', 'center');
    text(ctx, 'ENTER / CLICK TO START', 640, 580, 24, '#ffd166', 'center');
  }
  caught(ui) {
    const w = ui.world;
    text(this.ctx, 'CAUGHT!', 640, 260, 72, '#ff8888', 'center');
    text(this.ctx, 'Otis got ' + CFG.turkeyName + ' at ' + Math.floor(w.distance) + 'm — so close to freedom.', 640, 330, 20, '#fff3d6', 'center');
    text(this.ctx, 'TIP: ' + (ui.tip || 'Hide in a haystack when Otis is close.'), 640, 368, 18, '#ffd166', 'center');
    text(this.ctx, 'SCORE ' + Math.floor(w.score) + '  ·  BEST ' + Math.floor(ui.best), 640, 410, 20, '#fff3d6', 'center');
    text(this.ctx, 'R — RUN AGAIN', 640, 470, 24, '#ffd166', 'center');
  }
  escaped(ui) {
    const w = ui.world;
    text(this.ctx, 'ESCAPED!', 640, 230, 72, '#7ddb52', 'center');
    text(this.ctx, CFG.turkeyName + ' made it to the forest — no Thanksgiving dinner this year!', 640, 300, 20, '#fff3d6', 'center');
    const totalStars = w.stars.reduce((a, b) => a + b, 0);
    text(this.ctx, 'SCORE ' + Math.floor(w.score) + '  ·  STARS ' + totalStars + '/18  ·  BEST ' + Math.floor(ui.best), 640, 350, 20, '#fff3d6', 'center');
    text(this.ctx, 'DISTANCE ' + Math.floor(w.distance) + 'm  ·  LIVES KEPT ' + w.lives, 640, 386, 18, '#ffd166', 'center');
    text(this.ctx, 'ENTER — KEEP RUNNING (ENDLESS)    R — RUN AGAIN', 640, 450, 22, '#ffd166', 'center');
  }
}
