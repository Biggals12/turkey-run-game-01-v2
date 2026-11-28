// FEAST OR FLEE — three.js view: camera, lights, ground, props, hazards, pickups.
// Reads World state every frame; owns no game logic.
import { CFG } from './config.js';
import { buildTurkey, animateTurkey } from './turkey.js';
import { buildFarmer, animateFarmer } from './farmer.js';
import { Particles } from './particles.js';

const T = globalThis.THREE;

function groundTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#5f9e46'; x.fillRect(0, 0, 256, 256);           // grass base
  x.fillStyle = '#b5966a'; x.fillRect(78, 0, 100, 256);          // dirt track
  x.fillStyle = '#c4a878';
  for (let i = 0; i < 40; i++) x.fillRect(82 + Math.random() * 92, Math.random() * 256, 5, 3);
  x.fillStyle = '#ffffff';
  x.fillRect(110, 20, 4, 40); x.fillRect(142, 148, 4, 40);       // lane dashes
  x.fillStyle = '#4e8a38';
  for (let i = 0; i < 26; i++) { x.fillRect(Math.random() * 70, Math.random() * 256, 3, 8); x.fillRect(186 + Math.random() * 66, Math.random() * 256, 3, 8); }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 30);
  return tex;
}

const matCache = new Map();
function mat(color, emissive) {
  const k = color + '|' + (emissive || 0);
  if (!matCache.has(k)) {
    matCache.set(k, new T.MeshLambertMaterial({ color, emissive: emissive || 0x000000 }));
  }
  return matCache.get(k);
}
function box(w, h, d, color, emissive) {
  return new T.Mesh(new T.BoxGeometry(w, h, d), mat(color, emissive));
}
function cyl(rt, rb, h, color, emissive, seg) {
  return new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 10), mat(color, emissive));
}
function sph(r, color, emissive, w, h) {
  return new T.Mesh(new T.SphereGeometry(r, w || 12, h || 9), mat(color, emissive));
}
function cone(r, h, color, emissive, seg) {
  return new T.Mesh(new T.ConeGeometry(r, h, seg || 10), mat(color, emissive));
}

// --- prop builders (decorative, by leg) ---
function makeProp(kind, rng) {
  const g = new T.Group();
  switch (kind) {
    case 'fence': {
      for (let i = 0; i < 3; i++) { const p = box(0.12, 1.1, 0.12, 0x7a5230); p.position.set(i * 1.1 - 1.1, 0.55, 0); g.add(p); }
      const r1 = box(3.4, 0.12, 0.08, 0x8a6238); r1.position.y = 0.9; g.add(r1);
      const r2 = box(3.4, 0.12, 0.08, 0x8a6238); r2.position.y = 0.45; g.add(r2);
      break;
    }
    case 'hay': { const h = cyl(0.7, 0.8, 1.1, 0xd9b24a); h.position.y = 0.55; g.add(h); const t = cone(0.75, 0.7, 0xc9a227); t.position.y = 1.4; g.add(t); break; }
    case 'pumpkin': { const p = sph(0.55, 0xe07a1f, 0, 12, 9); p.scale.y = 0.8; p.position.y = 0.45; g.add(p); break; }
    case 'barn': {
      const b = box(7, 5, 0.6, 0xa83226); b.position.y = 2.5; g.add(b);
      const roof = box(7.6, 0.5, 1.2, 0x5d2a1a); roof.position.y = 5.2; roof.rotation.z = 0; g.add(roof);
      const door = box(2.2, 3, 0.15, 0x6b2d1a); door.position.set(0, 1.5, 0.35); g.add(door);
      break;
    }
    case 'cornwall': { for (let i = 0; i < 5; i++) { const s = cone(0.35, 2.4, 0x4d7c0f); s.position.set(i * 0.7 - 1.4, 1.2, 0); g.add(s); } break; }
    case 'scarecrow': {
      const pole = cyl(0.06, 0.06, 2.4, 0x7a5230); pole.position.y = 1.2; g.add(pole);
      const arm = box(1.6, 0.1, 0.1, 0x7a5230); arm.position.y = 1.9; g.add(arm);
      const hat = cone(0.5, 0.5, 0x8a6238); hat.position.y = 2.6; g.add(hat);
      break;
    }
    case 'crow': {
      const body = sph(0.22, 0x1a1a1a, 0, 8, 6); body.scale.set(1, 0.8, 1.6); body.position.y = 1.6; g.add(body);
      const wing = box(0.7, 0.06, 0.35, 0x1a1a1a); wing.position.y = 1.7; g.add(wing);
      const beak = cone(0.08, 0.25, 0xffa500); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.6, 0.45); g.add(beak);
      g.userData.bob = true;
      break;
    }
    case 'tractor': {
      const b = box(2.2, 1.2, 1.4, 0xc0392b); b.position.y = 1.1; g.add(b);
      const cab = box(1.1, 1.0, 1.2, 0xa93226); cab.position.set(-0.4, 2.2, 0); g.add(cab);
      const w1 = cyl(0.55, 0.55, 0.3, 0x222222); w1.rotation.z = Math.PI / 2; w1.position.set(0.7, 0.55, 0.75); g.add(w1);
      const w2 = w1.clone(); w2.position.z = -0.75; g.add(w2);
      break;
    }
    case 'barrel': { const b = cyl(0.45, 0.5, 1.1, 0x8a5a2b); b.position.y = 0.55; g.add(b); break; }
    case 'beam': { const b = box(3.2, 0.35, 0.35, 0x6b4423); b.position.y = 2.2; g.add(b); break; }
    case 'lamp': {
      const pole = cyl(0.05, 0.05, 2.6, 0x3b2f2f); pole.position.y = 1.3; g.add(pole);
      const bulb = sph(0.22, 0xffd166, 0xff9d00); bulb.position.y = 2.7; g.add(bulb);
      break;
    }
    case 'oven': {
      const o = box(2.0, 2.2, 1.0, 0x3b3b3b); o.position.y = 1.1; g.add(o);
      const glow = box(1.5, 1.2, 0.1, 0xff6d00, 0xff5500); glow.position.set(0, 1.0, 0.55); g.add(glow);
      break;
    }
    case 'table': { const t = box(3.0, 0.18, 1.4, 0x6b4423); t.position.y = 1.0; g.add(t); break; }
    case 'kniferack': { const r = box(1.4, 1.0, 0.1, 0x4a3423); r.position.y = 1.4; g.add(r); break; }
    case 'pot': { const p = cyl(0.5, 0.4, 0.7, 0x555555); p.position.y = 0.35; g.add(p); break; }
    case 'feasttable': {
      const t = box(6, 0.25, 2.0, 0x5d2a1a); t.position.y = 1.0; g.add(t);
      for (let i = -2; i <= 2; i++) { const c = cyl(0.05, 0.07, 0.5, 0xf1faee); c.position.set(i * 1.1, 1.35, 0); g.add(c); const f = cone(0.09, 0.25, 0xffd166, 0xff9d00); f.position.set(i * 1.1, 1.7, 0); g.add(f); }
      break;
    }
    case 'candle': { const c = cyl(0.06, 0.08, 0.6, 0xf1faee); c.position.y = 0.3; g.add(c); const f = cone(0.1, 0.3, 0xffd166, 0xff9d00); f.position.y = 0.75; g.add(f); break; }
    case 'chandelier': {
      const ring = new T.Mesh(new T.TorusGeometry(0.9, 0.08, 8, 20), mat(0xffd166, 0x664400));
      ring.rotation.x = Math.PI / 2; ring.position.y = 3.4; g.add(ring);
      break;
    }
    case 'pie': { const p = cyl(0.5, 0.55, 0.25, 0xc97b2d); p.position.y = 0.15; g.add(p); break; }
    case 'pine': {
      for (let i = 0; i < 3; i++) { const c = cone(1.1 - i * 0.28, 1.4, 0x1b4332); c.position.y = 0.9 + i * 0.9; g.add(c); }
      const trunk = cyl(0.15, 0.2, 0.8, 0x5d3418); trunk.position.y = 0.4; g.add(trunk);
      break;
    }
    case 'firefly': { const f = sph(0.09, 0xd8f79a, 0xaacc00); f.position.y = 1.2; g.add(f); g.userData.bob = true; break; }
    case 'stump': { const s = cyl(0.5, 0.55, 0.6, 0x6b4423); s.position.y = 0.3; g.add(s); break; }
    case 'gate': {
      const p1 = box(0.25, 3.2, 0.25, 0x4a3423); p1.position.set(-1.6, 1.6, 0); g.add(p1);
      const p2 = p1.clone(); p2.position.x = 1.6; g.add(p2);
      const arch = box(3.6, 0.3, 0.25, 0x4a3423); arch.position.y = 3.2; g.add(arch);
      break;
    }
    default: { const b = box(1, 1, 1, 0x888888); b.position.y = 0.5; g.add(b); }
  }
  return g;
}

// --- hazard meshes (gameplay objects, one lane wide unless noted) ---
function makeHazardMesh(kind) {
  const g = new T.Group();
  switch (kind) {
    case 'fence': { for (let i = 0; i < 3; i++) { const p = box(0.1, 1.0, 0.1, 0x7a5230); p.position.set(i * 0.7 - 0.7, 0.5, 0); g.add(p); } const r = box(1.8, 0.1, 0.07, 0x8a6238); r.position.y = 0.8; g.add(r); break; }
    case 'haybale': { const h = cyl(0.62, 0.62, 1.0, 0xd9b24a); h.rotation.z = Math.PI / 2; h.position.y = 0.62; g.add(h); break; }
    case 'pumpkin': { const p = sph(0.5, 0xe07a1f, 0, 12, 9); p.scale.y = 0.8; p.position.y = 0.4; g.add(p); break; }
    case 'barrel': { const b = cyl(0.42, 0.46, 1.0, 0x8a5a2b); b.position.y = 0.5; g.add(b); break; }
    case 'stool': { const s = box(0.8, 0.5, 0.8, 0x6b4423); s.position.y = 0.25; g.add(s); break; }
    case 'chair': { const s = box(0.8, 0.9, 0.8, 0x7a4a21); s.position.y = 0.45; g.add(s); break; }
    case 'stump': { const s = cyl(0.48, 0.52, 0.55, 0x6b4423); s.position.y = 0.28; g.add(s); break; }
    case 'beam': { const b = box(2.0, 0.3, 0.3, 0x6b4423); b.position.y = 1.55; g.add(b); const p1 = box(0.12, 1.6, 0.12, 0x5d3418); p1.position.set(-0.9, 0.8, 0); g.add(p1); const p2 = p1.clone(); p2.position.x = 0.9; g.add(p2); break; }
    case 'branch': { const b = cyl(0.14, 0.18, 2.2, 0x4a3423); b.rotation.z = Math.PI / 2; b.position.y = 1.6; g.add(b); break; }
    case 'knife': {
      const blade = box(0.08, 1.5, 0.02, 0xdfe3e6, 0x333333); blade.position.y = 1.5; g.add(blade);
      const handle = box(0.1, 0.35, 0.04, 0x3b2f2f); handle.position.y = 2.4; g.add(handle);
      g.userData.swing = true;
      break;
    }
    case 'oven': {
      const o = box(2.0, 2.4, 1.0, 0x3b3b3b); o.position.y = 1.2; g.add(o);
      const glow = box(1.5, 1.3, 0.1, 0xff6d00, 0xff5500); glow.position.set(0, 1.0, 0.55); g.add(glow);
      break;
    }
    case 'flame': {
      const f = cone(0.9, 2.6, 0xff6d00, 0xff4400); f.position.y = 1.3; g.add(f);
      const f2 = cone(0.5, 1.8, 0xffd166, 0xff8800); f2.position.y = 1.0; g.add(f2);
      g.userData.flicker = true;
      break;
    }
    case 'tractor': {
      const b = box(2.0, 1.1, 1.3, 0xc0392b); b.position.y = 1.0; g.add(b);
      const cab = box(1.0, 0.9, 1.1, 0xa93226); cab.position.set(-0.3, 2.0, 0); g.add(cab);
      const w1 = cyl(0.5, 0.5, 0.25, 0x222222); w1.rotation.z = Math.PI / 2; w1.position.set(0.6, 0.5, 0.7); g.add(w1);
      const w2 = w1.clone(); w2.position.z = -0.7; g.add(w2);
      break;
    }
    default: { const b = box(1, 1, 1, 0x888888); b.position.y = 0.5; g.add(b); }
  }
  return g;
}

function makePickupMesh(kind) {
  const g = new T.Group();
  if (kind === 'corn') {
    const c = cyl(0.16, 0.2, 0.7, 0xffd700, 0x664400); c.rotation.x = 0.5; c.position.y = 0.9; g.add(c);
    const leaf = cone(0.12, 0.4, 0x38b000); leaf.position.set(0, 1.3, 0); g.add(leaf);
  } else if (kind === 'golden') {
    const c = cyl(0.2, 0.24, 0.8, 0xffd700, 0xaa8800); c.rotation.x = 0.5; c.position.y = 0.9; g.add(c);
    const halo = new T.Mesh(new T.TorusGeometry(0.45, 0.04, 8, 18), mat(0xffe066, 0xaa8800));
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.9; g.add(halo);
  } else {
    // Relic: floating gem, colour set by caller via userData.
    const gem = new T.Mesh(new T.OctahedronGeometry(0.42), mat(0x7df9ff, 0x228899));
    gem.position.y = 1.0;
    g.add(gem);
    g.userData.gem = gem;
  }
  return g;
}

function makeHaystack() {
  const g = new T.Group();
  const base = cyl(1.0, 1.2, 1.4, 0xd9b24a); base.position.y = 0.7; g.add(base);
  const top = cone(1.05, 0.9, 0xc9a227); top.position.y = 1.85; g.add(top);
  return g;
}

class Pool {
  constructor(make) { this.make = make; this.free = []; this.used = new Map(); }
  get(key, kind) {
    if (this.used.has(key)) return this.used.get(key);
    let m = this.free.pop();
    if (!m) m = this.make(kind);
    m.visible = true;
    this.used.set(key, m);
    return m;
  }
  releaseMissing(keep) {
    for (const [key, m] of this.used) {
      if (!keep.has(key)) { m.visible = false; this.free.push(m); this.used.delete(key); }
    }
  }
}

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene = new T.Scene();
    this.scene.background = new T.Color(CFG.legs[0].sky);
    this.scene.fog = new T.Fog(CFG.legs[0].fog, 26, 95);
    this.camera = new T.PerspectiveCamera(62, 16 / 9, 0.1, 220);
    this.camera.position.set(0, 3.4, 8.5);
    const hemi = new T.HemisphereLight(0xfff2d9, 0x6b4a2f, 0.95);
    this.scene.add(hemi);
    this.sun = new T.DirectionalLight(0xffe0b3, 1.05);
    this.sun.position.set(6, 12, 4);
    this.scene.add(this.sun);
    // Ground: scrolling canvas texture (its own colours; no tint, so the
    // grass stays green in every leg and the mood comes from sky + fog).
    this.groundTex = groundTexture();
    this.groundMat = new T.MeshLambertMaterial({ map: this.groundTex, color: 0xffffff });
    const ground = new T.Mesh(new T.PlaneGeometry(36, 220), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -85);
    this.scene.add(ground);
    // Sun disc + clouds.
    this.sunDisc = new T.Mesh(new T.CircleGeometry(4, 24), new T.MeshBasicMaterial({ color: 0xfff3b0, fog: false }));
    this.sunDisc.position.set(-30, 20, -95);
    this.scene.add(this.sunDisc);
    this.clouds = [];
    const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff, fog: false });
    for (let i = 0; i < 6; i++) {
      const c = new T.Group();
      for (let j = 0; j < 3; j++) {
        const s = new T.Mesh(new T.SphereGeometry(1.6 + Math.random(), 10, 8), cloudMat);
        s.position.set(j * 1.8 - 1.8, Math.random() * 0.5, 0);
        s.scale.y = 0.55;
        c.add(s);
      }
      c.position.set(-30 + Math.random() * 60, 14 + Math.random() * 6, -60 - Math.random() * 30);
      this.scene.add(c);
      this.clouds.push(c);
    }
    // Turkey + farmer.
    this.turkey = buildTurkey();
    this.scene.add(this.turkey.group);
    this.farmer = buildFarmer();
    this.scene.add(this.farmer.group);
    // Pools.
    this.hazardPool = new Pool((k) => { const m = makeHazardMesh(k); this.scene.add(m); return m; });
    this.pickupPool = new Pool((k) => { const m = makePickupMesh(k); this.scene.add(m); return m; });
    this.hayPool = new Pool(() => { const m = makeHaystack(); this.scene.add(m); return m; });
    this.propFree = []; // [{ mesh, kind }] recycled scenery
    this.props = []; // {mesh, z, kind, side}
    this.propT = 0;
    this.particles = new Particles(this.scene);
    // Leg colour targets.
    this.cur = { sky: new T.Color(CFG.legs[0].sky), fog: new T.Color(CFG.legs[0].fog), ground: new T.Color(CFG.legs[0].ground), light: 1.0 };
    this.tgt = { sky: new T.Color(CFG.legs[0].sky), fog: new T.Color(CFG.legs[0].fog), ground: new T.Color(CFG.legs[0].ground), light: 1.0 };
    this.legIndex = 0;
    this.time = 0;
  }
  setLeg(i, instant) {
    if (i === this.legIndex && !instant) return;
    this.legIndex = i;
    const leg = CFG.legs[i];
    this.tgt.sky.setHex(leg.sky);
    this.tgt.fog.setHex(leg.fog);
    this.tgt.ground.setHex(leg.ground);
    this.tgt.light = [1.0, 1.0, 0.95, 0.9, 0.85, 0.9][i];
    if (instant) {
      this.cur.sky.copy(this.tgt.sky); this.cur.fog.copy(this.tgt.fog);
      this.cur.ground.copy(this.tgt.ground); this.cur.light = this.tgt.light;
    }
  }
  resize(w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  sync(world, dt) {
    this.time += dt;
    const leg = CFG.legs[world.legIndex];
    if (world.legIndex !== this.legIndex) this.setLeg(world.legIndex, false);
    // Colour lerp.
    const k = Math.min(1, dt * 1.1);
    this.cur.sky.lerp(this.tgt.sky, k);
    this.cur.fog.lerp(this.tgt.fog, k);
    this.cur.ground.lerp(this.tgt.ground, k);
    this.cur.light += (this.tgt.light - this.cur.light) * k;
    this.scene.background.copy(this.cur.sky);
    this.scene.fog.color.copy(this.cur.fog);
    this.sun.intensity = 1.05 * this.cur.light;
    // Ground scroll.
    this.groundTex.offset.y = -(world.distance * 0.045) % 1;
    // Clouds drift.
    for (const c of this.clouds) {
      c.position.x += dt * 0.35;
      if (c.position.x > 38) c.position.x = -38;
    }
    // Turkey.
    const t = this.turkey;
    t.group.position.x = world.laneX;
    animateTurkey(t, { runPhase: world.runPhase, y: world.y, ducking: world.ducking, hidden: world.hidden, flapT: world.flapT, sprinting: world.sprinting, speed: world.speed, lean: world.lean || 0 }, dt);
    t.group.visible = !world.hidden || Math.sin(this.time * 10) > -0.6;
    // Farmer: chases from behind. He is only visible once the gap closes
    // below 9m (before that he is too far behind the camera to see); he
    // runs to the SIDE of the turkey (never blocking the road) and only
    // closes to the centre when the gap is small enough for a grab.
    const f = this.farmer;
    const gap = world.gap;
    const fVisible = gap < 9;
    f.group.visible = fVisible;
    if (fVisible) {
      const fz = 2.5 + gap * 0.35;
      const side = gap < 3 ? 0 : (world.laneX <= 0 ? 1 : -1);
      const fx = world.laneX * 0.5 + side * 2.4;
      f.group.position.set(fx, 0, fz);
      f.group.scale.setScalar(0.55 + (9 - gap) * 0.05);
      animateFarmer(f, { state: world.farmerState, runPhase: world.runPhase * 0.9, gap }, dt);
    }
    // Camera (slight shake when Otis is close).
    const shake = gap < 3 ? (3 - gap) / 3 * 0.09 : 0;
    const shx = (Math.random() - 0.5) * shake;
    const shy = (Math.random() - 0.5) * shake;
    this.camera.position.set(world.laneX * 0.25 + shx, 3.2 + world.y * 0.12 + shy, 7.5);
    this.camera.lookAt(world.laneX * 0.4, 1.1, -8);
    // Hazards.
    const keepH = new Set();
    for (const h of world.hazards) {
      const m = this.hazardPool.get(h, h.kind);
      keepH.add(h);
      m.position.set(h.x, 0, -h.z);
      if (h.kind === 'knife') m.rotation.z = Math.sin(this.time * 3 + h.lane) * 0.3;
      if (h.kind === 'flame') { const s = 1 + Math.sin(this.time * 9 + h.lane * 2) * 0.08; m.scale.set(s, 1 + Math.sin(this.time * 11) * 0.1, s); }
      if (h.kind === 'tractor') m.rotation.y = Math.sin(this.time * 2) * 0.1;
    }
    this.hazardPool.releaseMissing(keepH);
    // Pickups.
    const keepP = new Set();
    for (const p of world.pickups) {
      if (p.taken) continue;
      const kind = p.kind === 'corn' ? 'corn' : p.kind === 'golden' ? 'golden' : 'relic';
      const m = this.pickupPool.get(p, kind);
      keepP.add(p);
      m.position.set(p.x, p.y + Math.sin(this.time * 3 + p.z * 0.5) * 0.12, -p.z);
      m.rotation.y = this.time * 2;
      if (kind === 'relic') {
        const key = p.kind.slice(6);
        const col = (CFG.relics[key] || {}).color || 0x7df9ff;
        m.userData.gem.material.color.setHex(col);
        m.userData.gem.material.emissive.setHex(col);
      }
    }
    this.pickupPool.releaseMissing(keepP);
    // Haystacks (hide spots).
    const keepY = new Set();
    for (const h of world.hays) {
      const m = this.hayPool.get(h, 'hay');
      keepY.add(h);
      m.position.set(h.x, 0, -h.z);
    }
    this.hayPool.releaseMissing(keepY);
    // Scenery props: spawn by distance, recycle.
    this.propT -= world.speed * dt;
    if (this.propT <= 0) {
      this.propT = 4 + Math.random() * 4;
      const kinds = leg.props;
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const side = Math.random() < 0.5 ? -1 : 1;
      let mesh = null;
      const fi = this.propFree.findIndex(p => p.kind === kind);
      if (fi >= 0) { mesh = this.propFree[fi].mesh; this.propFree.splice(fi, 1); }
      else { mesh = makeProp(kind); this.scene.add(mesh); }
      mesh.visible = true;
      const x = side * (5.5 + Math.random() * 6);
      mesh.position.set(x, 0, -78);
      this.props.push({ mesh, z: -78, kind });
      if (kind === 'barn') mesh.position.x = side * 9;
    }
    for (const pr of this.props) {
      pr.z += world.speed * dt;
      pr.mesh.position.z = pr.z;
      if (pr.mesh.userData.bob) pr.mesh.position.y = 1.2 + Math.sin(this.time * 2 + pr.z) * 0.4;
      if (pr.z > 14) { pr.mesh.visible = false; this.propFree.push({ mesh: pr.mesh, kind: pr.kind }); }
    }
    this.props = this.props.filter(p => p.z <= 14);
    // Particles.
    this.particles.update(dt);
  }
  render() { this.renderer.render(this.scene, this.camera); }
  burstFeathers(x, y, z) { this.particles.feathers(x, y, z); }
  burstCorn(x, y, z) { this.particles.burst(x, y, z, 0xffd700, 8, 1.6, 2.0); }
  burstDust(x, y, z) { this.particles.dust(x, y, z); }
}
