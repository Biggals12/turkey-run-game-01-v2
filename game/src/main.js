// FEAST OR FLEE — boot, game loop, screen state machine, ?shot= / ?selftest= modes.
import { CFG } from './config.js';
import { RNG } from './random.js';
import { World } from './world.js';
import { Renderer3D } from './render3d.js';
import { Overlay } from './overlay.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { poseShot } from './shots.js';

const TIPS = [
  'Hide in a haystack when Otis is close.',
  'Corn pushes Otis back. Golden corn pushes him further.',
  'Flap twice in the air with Space to clear wide gaps.',
  'Sprint on stamina to open the gap — but save some for the boss.',
  'Duck under swinging knives. Jump over fences and hay bales.',
  'A feather shield eats one hit. Grab it before a boss.',
  'Cranberries freeze Otis solid for 4 seconds.',
];

function qs() { return new URLSearchParams(window.location.search); }

const app = {
  world: null, renderer: null, overlay: null, input: null, audio: null,
  screen: 'title', modeKey: 'classic', modeIdx: 1,
  best: 0, bestStars: 0, muted: false,
  banner: null, spotted: 0, time: 0, tip: TIPS[0],
  errors: [],
};

function loadBest() {
  try {
    app.best = Number(window.localStorage.getItem('fef-best') || 0);
    app.bestStars = Number(window.localStorage.getItem('fef-stars') || 0);
  } catch (e) { app.best = 0; app.bestStars = 0; }
}
function saveBest() {
  const w = app.world;
  const stars = w.stars.reduce((a, b) => a + b, 0);
  let changed = false;
  if (w.score > app.best) { app.best = Math.floor(w.score); changed = true; }
  if (stars > app.bestStars) { app.bestStars = stars; changed = true; }
  if (!changed) return;
  try {
    window.localStorage.setItem('fef-best', String(app.best));
    window.localStorage.setItem('fef-stars', String(app.bestStars));
  } catch (e) { /* storage unavailable: ignore */ }
}

function setStatus(msg) {
  const el = document.getElementById('status');
  if (el) el.textContent = msg;
}

function handleEvents() {
  const w = app.world;
  const evs = w.events.splice(0, w.events.length);
  for (const e of evs) {
    if (e.type === 'sfx') app.audio.sfx(e.name);
    else if (e.type === 'hit') app.renderer.burstFeathers(w.laneX, 1.2, 0);
    else if (e.type === 'grab') app.renderer.burstFeathers(w.laneX, 1.2, 0);
    else if (e.type === 'leg') {
      const leg = CFG.legs[e.leg + 1] || CFG.legs[5];
      app.banner = { text: 'LEG ' + (e.leg + 2) + ' — ' + leg.name, sub: leg.sub, t: 0 };
    } else if (e.type === 'boss') {
      app.banner = { text: e.name, sub: e.sub, t: 0 };
    } else if (e.type === 'spotted') app.spotted = 1;
    else if (e.type === 'escape') { app.screen = 'escaped'; saveBest(); app.audio.musicStop(); }
    else if (e.type === 'caught') { app.screen = 'caught'; saveBest(); app.audio.musicStop(); app.tip = TIPS[Math.floor(Math.random() * TIPS.length)]; }
  }
  // Corn collect bursts (cheap: burst on score jumps is enough; skip per-corn).
}

function startRun() {
  app.audio.unlock();
  app.audio.sfx('click');
  app.world = new World(1 + Math.floor(Math.random() * 1e9), app.modeKey);
  app.screen = 'playing';
  app.banner = { text: 'LEG 1 — FARMYARD', sub: CFG.legs[0].sub, t: 0 };
  app.audio.musicStart();
}

function uiState() {
  return {
    screen: app.screen, world: app.world, modeKey: app.modeKey, modeIdx: app.modeIdx,
    best: app.best, bestStars: app.bestStars, muted: app.muted,
    time: app.time, banner: app.banner, spotted: app.spotted, tip: app.tip,
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  app.time += dt;
  if (app.banner) app.banner.t += dt;
  if (app.spotted > 0) app.spotted = Math.max(0, app.spotted - dt * 0.8);
  const w = app.world;
  if (app.screen === 'playing') {
    const acts = app.input.drain();
    for (const a of acts) {
      if (a === 'pause') { app.screen = 'paused'; app.audio.musicStop(); break; }
      if (a === 'mute') { app.muted = !app.muted; app.audio.setMuted(app.muted); }
      else if (a === 'restart') { startRun(); break; }
      else w.doAction(a);
    }
    if (app.screen === 'playing') {
      w.update(dt, [], app.input.sprintHeld());
      handleEvents();
      app.renderer.sync(w, dt);
      app.renderer.render();
    }
  } else if (app.screen === 'title') {
    // Attract mode: autopilot runs the demo world behind the title panel.
    const { actions, sprint } = w.auto();
    w.update(dt, actions, sprint);
    if (w.status !== 'playing') w.reset();
    handleEvents();
    app.banner = null;
    app.renderer.sync(w, dt);
    app.renderer.render();
    const acts = app.input.drain();
    for (const a of acts) {
      if (a === 'start') { startRun(); break; }
      if (a === 'mode') {
        app.modeIdx = (app.modeIdx + 1) % CFG.modeOrder.length;
        app.modeKey = CFG.modeOrder[app.modeIdx];
        app.audio.sfx('click');
      }
      if (a === 'mute') { app.muted = !app.muted; app.audio.setMuted(app.muted); }
    }
  } else if (app.screen === 'paused') {
    app.renderer.render();
    const acts = app.input.drain();
    for (const a of acts) {
      if (a === 'pause' || a === 'start') { app.screen = 'playing'; app.audio.musicStart(); break; }
      if (a === 'restart') { startRun(); break; }
      if (a === 'mute') { app.muted = !app.muted; app.audio.setMuted(app.muted); }
    }
  } else {
    // caught / escaped: frozen scene behind the panel.
    app.renderer.render();
    const acts = app.input.drain();
    for (const a of acts) {
      if (a === 'restart') { startRun(); break; }
      if (a === 'start' && app.screen === 'escaped') { w.resumeEndless(); app.screen = 'playing'; app.audio.musicStart(); break; }
      if (a === 'mute') { app.muted = !app.muted; app.audio.setMuted(app.muted); }
    }
  }
  app.overlay.draw(uiState());
  if (!app.shotDone) requestAnimationFrame(frame);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  app.renderer.resize(w, h);
  app.overlay.resize(w, h);
}

function boot() {
  window.addEventListener('error', (e) => { app.errors.push(String(e.message || e.error)); });
  loadBest();
  const gl = document.getElementById('gl');
  const hud = document.getElementById('hud');
  app.renderer = new Renderer3D(gl);
  app.overlay = new Overlay(hud);
  app.input = new Input(document.body);
  app.audio = new AudioSys();
  app.world = new World(7, app.modeKey);
  window.__fef = app; // debug/test handle: read screen, world.score, world.distance
  resize();
  window.addEventListener('resize', resize);
  const p = qs();
  const shot = p.get('shot');
  if (shot) {
    // Posed screenshot: render one frame and stop.
    const seed = Number(p.get('seed') || 1);
    const name = poseShot(app, shot, seed);
    if (!name) { setStatus('shot: unknown ' + shot); return; }
    app.renderer.setLeg(app.world.legIndex, true);
    app.renderer.sync(app.world, 0.016);
    app.renderer.render();
    app.overlay.draw(uiState());
    app.shotDone = true;
    setStatus('shot:' + name + ' ok errors:' + app.errors.length);
    document.title = 'SHOT-OK ' + name;
    return;
  }
  if (p.get('selftest')) {
    runSelfTest();
    return;
  }
  requestAnimationFrame(frame);
}

// Fast headless self-test: autopilot plays the pure sim (no render loop).
function runSelfTest() {
  const t0 = performance.now();
  const results = [];
  try {
    const w = new World(42, 'classic');
    let ticks = 0;
    let collected = 0, hits = 0, legs = 0;
    const before = w.events.length;
    void before;
    while (ticks < 60 * 150 && w.status === 'playing') {
      const { actions, sprint } = w.auto();
      const ev0 = w.events.length;
      w.update(1 / 60, actions, sprint);
      for (let i = ev0; i < w.events.length; i++) {
        const e = w.events[i];
        if (e.type === 'hit' || e.type === 'grab') hits++;
        if (e.type === 'leg') legs++;
      }
      collected = Math.floor(w.score);
      ticks++;
    }
    // Render smoke test: one frame through the real renderer.
    app.renderer.sync(w, 0.016);
    app.renderer.render();
    app.overlay.draw(uiState());
    results.push({
      simSeconds: +(ticks / 60).toFixed(1),
      status: w.status,
      distance: Math.floor(w.distance),
      score: collected,
      lives: w.lives,
      legsCleared: legs,
      hits,
      leg: w.legIndex,
      errors: app.errors,
      ms: Math.round(performance.now() - t0),
    });
  } catch (err) {
    results.push({ error: String(err && err.message || err), errors: app.errors });
  }
  const out = JSON.stringify(results);
  setStatus('selftest:' + out);
  document.title = 'SELFTEST-DONE';
}

boot();
