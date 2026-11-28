// Posed scenes for screenshots (?shot=title|chase|kitchen|escaped&seed=N).
// Deterministic: reseeds the world RNG, then places entities by hand.
import { CFG } from './config.js';
import { RNG } from './random.js';

function placeCorn(world, lane, z0, arc) {
  const ys = arc ? [0.5, 1.3, 1.6, 1.3, 0.5] : [0.5, 0.5, 0.5, 0.5, 0.5];
  for (let i = 0; i < 5; i++) {
    world.pickups.push({ kind: 'corn', lane, x: CFG.lanes[lane], z: z0 + i * 2.4, y: ys[i], taken: false });
  }
}
function placeHazard(world, kind, lane, z) {
  world.hazards.push({ kind, lane, x: CFG.lanes[lane], z, y: 0, passed: false });
}

export function poseShot(app, name, seed) {
  const w = app.world;
  const rng = new RNG(seed || 1);
  w.rng = rng;
  w.reset();
  w.modeKey = 'classic';
  w.mode = CFG.modes.classic;
  w.lives = 3; w.maxLives = 3;
  if (name === 'title') {
    w.distance = 0; w.speed = 11; w.score = 0;
    w.gap = 14;
    placeCorn(w, 1, 26, true);
    placeCorn(w, 0, 40, false);
    placeHazard(w, 'fence', 2, 34);
    placeHazard(w, 'haybale', 0, 48);
    w.hays.push({ lane: 2, x: CFG.lanes[2], z: 20 });
    app.screen = 'title';
    return 'title';
  }
  if (name === 'chase') {
    w.distance = 640; w.legIndex = 2; w.legTime = 12; w.speed = 14;
    w.score = 1250; w.combo = 6; w.comboMul = 1.3;
    w.gap = 6;
    w.y = 1.1; w.vy = 2;
    placeCorn(w, 1, 18, true);
    placeCorn(w, 2, 30, false);
    placeHazard(w, 'fence', 1, 26);
    placeHazard(w, 'haybale', 0, 40);
    placeHazard(w, 'barrel', 2, 52);
    w.pickups.push({ kind: 'golden', lane: 0, x: CFG.lanes[0], z: 22, y: 1.2, taken: false });
    w.hays.push({ lane: 2, x: CFG.lanes[2], z: 14 });
    app.screen = 'playing';
    return 'chase';
  }
  if (name === 'kitchen') {
    w.distance = 910; w.legIndex = 3; w.legTime = 8; w.speed = 15;
    w.score = 2340; w.lives = 1; w.combo = 11; w.comboMul = 1.55;
    w.gap = 4;
    w.y = 0; w.duckT = 0.4; w.ducking = true;
    placeHazard(w, 'oven', 0, 22); placeHazard(w, 'oven', 1, 22);
    placeHazard(w, 'knife', 2, 30);
    placeHazard(w, 'oven', 1, 44); placeHazard(w, 'oven', 2, 44);
    placeHazard(w, 'knife', 0, 56);
    placeCorn(w, 2, 20, false);
    w.pickups.push({ kind: 'relic:feather', lane: 1, x: CFG.lanes[1], z: 34, y: 1.0, taken: false });
    app.screen = 'playing';
    return 'kitchen';
  }
  if (name === 'escaped') {
    w.distance = 1500; w.legIndex = 5; w.speed = 0;
    w.score = 3120; w.lives = 2;
    w.stars = [3, 2, 3, 2, 3, 3];
    w.status = 'escaped';
    w.gap = 16;
    app.screen = 'escaped';
    return 'escaped';
  }
  return null;
}
