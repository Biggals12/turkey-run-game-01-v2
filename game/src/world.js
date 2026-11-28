// FEAST OR FLEE — pure simulation. No THREE here: the renderer reads this state.
// z = metres ahead of the turkey (turkey at z=0). Entities move toward 0.
import { CFG } from './config.js';
import { RNG } from './random.js';

const LOW = new Set(['fence', 'haybale', 'pumpkin', 'barrel', 'stool', 'chair', 'stump']);
const HIGH = new Set(['beam', 'branch', 'knife']);
const WALL = new Set(['oven', 'flame', 'tractor']);
const RELIC_KEYS = Object.keys(CFG.relics);

export class World {
  constructor(seed = 1, modeKey = 'classic') {
    this.rng = new RNG(seed);
    this.modeKey = modeKey;
    this.mode = CFG.modes[modeKey];
    this.reset();
  }
  reset() {
    const m = this.mode;
    this.time = 0;
    this.distance = 0;
    this.speed = 0;
    this.score = 0;
    this.lives = m.lives;
    this.maxLives = m.lives;
    this.stamina = CFG.staminaMax;
    this.sprintLocked = false;
    this.gap = CFG.gapStart;
    this.farmerState = 'chase';
    this.freezeT = 0;
    this.searchT = 0;
    this.grabT = 0;
    this.legIndex = 0;
    this.legTime = 0;
    this.legStumbles = 0;
    this.stars = [0, 0, 0, 0, 0, 0];
    this.combo = 0;
    this.comboMul = 1;
    this.shields = 0;
    this.relicT = { wishbone: 0, hotsauce: 0, acorn: 0, clover: 0, gravy: 0, cranberry: 0, pie: 0 };
    this.invuln = 0;
    this.status = 'playing'; // playing | escaped | caught
    this.endless = false;
    this.boss = null;
    this.bossDone = [false, false, false, false, false, false];
    this.spawnT = 1.2;
    this.hazards = [];
    this.pickups = [];
    this.hays = [];
    this.events = [];
    this.floaters = [];
    // Turkey body state.
    this.lane = 1;
    this.laneX = 0;
    this.y = 0;
    this.vy = 0;
    this.duckT = 0;
    this.flaps = 0;
    this.hidden = false;
    this.hiddenT = 0;
    this.runPhase = 0;
    this.flapT = 0;
    this.ducking = false;
    this.sprinting = false;
    this.legStartDist = 0;
  }
  get leg() { return CFG.legs[this.legIndex]; }
  get progress() { return Math.min(1, this.distance / CFG.trackLen); }
  get scoreMul() {
    let m = this.mode.mul;
    if (this.relicT.wishbone > 0) m *= 2;
    return m;
  }
  get slowmo() { return this.relicT.gravy > 0; }
  get frozen() { return this.freezeT > 0; }
  get maxFlaps() { return CFG.maxFlaps + (this.relicT.clover > 0 ? 1 : 0); }
  get speedBoost() { return this.relicT.pie > 0 ? 1.15 : 1; }

  ev(type, data) { this.events.push(Object.assign({ type }, data || {})); }
  floater(text, lane, y, color) {
    this.floaters.push({ text, lane, y, t: 0, color: color || '#ffffff' });
    if (this.floaters.length > 12) this.floaters.shift();
  }

  // ---- actions ----
  doAction(a) {
    if (this.status !== 'playing') return;
    if (a === 'left' && this.lane > 0) { this.lane--; this.ev('sfx', { name: 'step' }); }
    else if (a === 'right' && this.lane < 2) { this.lane++; this.ev('sfx', { name: 'step' }); }
    else if (a === 'jump') {
      if (this.hidden) { this.unhide(false); return; }
      if (this.y <= 0.02 && this.vy <= 0) { this.vy = CFG.jumpV; this.flaps = 0; this.ev('sfx', { name: 'jump' }); }
      else if (this.flaps < this.maxFlaps) { this.vy = CFG.flapV; this.flaps++; this.flapT = 0; this.ev('sfx', { name: 'flap' }); }
    } else if (a === 'duck') {
      // Near a haystack? Hide instead of ducking.
      const hay = this.hays.find(h => Math.abs(h.z) < 3 && Math.abs(h.x - this.laneX) < 1.4);
      if (hay && !this.hidden) { this.hide(hay); return; }
      this.duckT = CFG.duckTime;
    }
  }
  hide(hay) {
    this.hidden = true;
    this.hiddenT = 3;
    this.farmerState = 'search';
    this.searchT = 3;
    this.hays.splice(this.hays.indexOf(hay), 1);
    this.ev('hide', {});
    this.ev('sfx', { name: 'hide' });
    this.floater('HIDDEN!', this.lane, 2.2, '#90e0a0');
  }
  unhide(spotted) {
    this.hidden = false;
    this.hiddenT = 0;
    if (spotted) {
      this.gap = Math.max(0, this.gap - 1.5);
      this.farmerState = 'chase';
      this.ev('spotted', {});
      this.ev('sfx', { name: 'spotted' });
      this.floater('SPOTTED!', this.lane, 2.4, '#ff5555');
    } else {
      this.farmerState = 'chase';
    }
  }

  // ---- pickups / relics ----
  collect(p) {
    const mul = this.scoreMul;
    if (p.kind === 'corn') {
      this.score += 25 * mul;
      this.gap = Math.min(16, this.gap + CFG.gapCorn);
      this.combo++;
      this.comboMul = Math.min(CFG.comboMax, 1 + this.combo * CFG.comboStep);
      this.ev('sfx', { name: 'corn' });
      this.floater('+25', p.lane, p.y + 0.6, '#ffd166');
    } else if (p.kind === 'golden') {
      this.score += 100 * mul;
      this.gap = Math.min(16, this.gap + CFG.gapGoldenCorn);
      this.combo++;
      this.comboMul = Math.min(CFG.comboMax, 1 + this.combo * CFG.comboStep);
      this.ev('sfx', { name: 'golden' });
      this.floater('+100', p.lane, p.y + 0.6, '#ffd700');
    } else if (p.kind.startsWith('relic:')) {
      const key = p.kind.slice(6);
      this.applyRelic(key, p.lane);
    }
  }
  applyRelic(key, lane) {
    const r = CFG.relics[key];
    if (!r) return;
    if (r.score) this.score += r.score * this.scoreMul;
    if (r.gap) this.gap = Math.min(16, this.gap + r.gap);
    if (r.shield) this.shields = Math.min(2, this.shields + r.shield);
    if (r.life) this.lives = Math.min(5, this.lives + r.life);
    if (r.stamina) this.stamina = CFG.staminaMax;
    if (r.dur) this.relicT[key] = r.dur;
    if (key === 'cranberry') this.freezeT = CFG.freezeTime;
    this.ev('relic', { key, label: r.label });
    this.ev('sfx', { name: 'relic' });
    this.floater(r.label, lane, 2.0, '#7df9ff');
  }

  // ---- hits ----
  stumble(h) {
    if (this.invuln > 0) return;
    this.legStumbles++;
    this.combo = 0; this.comboMul = 1;
    if (this.shields > 0) {
      this.shields--;
      this.gap = Math.max(0, this.gap - 1);
      this.invuln = 1.0;
      this.ev('shield', {});
      this.ev('sfx', { name: 'hit' });
      this.floater('SHIELD SAVED YOU!', this.lane, 2.2, '#7df9ff');
      return;
    }
    this.lives--;
    this.gap = Math.max(0, this.gap + CFG.gapStumble);
    this.invuln = 1.0;
    this.ev('hit', { kind: h.kind });
    this.ev('sfx', { name: 'hit' });
    this.floater('STUMBLE!', this.lane, 2.2, '#ff5555');
    if (this.lives <= 0) { this.status = 'caught'; this.ev('caught', { distance: this.distance }); this.ev('sfx', { name: 'caught' }); }
  }
  grabbed() {
    if (this.invuln > 0) return;
    this.combo = 0; this.comboMul = 1;
    if (this.shields > 0) {
      this.shields--;
      this.gap = 6;
      this.invuln = 1.2;
      this.ev('shield', {});
      this.floater('SHIELD SAVED YOU!', this.lane, 2.2, '#7df9ff');
      return;
    }
    this.lives--;
    this.gap = CFG.gapResetAfterGrab;
    this.grabT = 0.8;
    this.farmerState = 'grab';
    this.invuln = CFG.grabInvuln;
    this.ev('grab', {});
    this.ev('sfx', { name: 'hit' });
    this.floater('OTIS GRABBED YOU!', this.lane, 2.4, '#ff5555');
    if (this.lives <= 0) { this.status = 'caught'; this.ev('caught', { distance: this.distance }); this.ev('sfx', { name: 'caught' }); }
  }

  // ---- legs & bosses ----
  completeLeg() {
    const li = this.legIndex;
    let s = 1; // finished the leg
    if (this.legStumbles === 0) s++;
    if (this.legTime <= this.leg.par) s++;
    this.stars[li] = s;
    this.score += CFG.legBonus * this.scoreMul;
    this.ev('leg', { leg: li, stars: s });
    this.ev('sfx', { name: 'leg' });
    this.floater('LEG ' + (li + 1) + ' CLEAR! +' + Math.round(CFG.legBonus * this.scoreMul), 1, 2.6, '#ffd166');
    this.legIndex = Math.min(5, li + 1);
    this.legTime = 0;
    this.legStumbles = 0;
    this.legStartDist = this.distance;
  }
  bossForLeg(li) { return CFG.bosses.find(b => b.leg === li); }
  startBoss(def) {
    this.boss = { def, t: 0, wave: 0 };
    this.ev('boss', { name: def.name, sub: def.sub });
    this.ev('sfx', { name: 'boss' });
  }
  endBoss() {
    this.bossDone[this.boss.def.leg] = true;
    this.score += 150 * this.scoreMul;
    this.ev('boss-clear', { name: this.boss.def.name });
    this.floater('BOSS CLEAR! +150', 1, 2.6, '#ffd166');
    this.boss = null;
    this.completeLeg();
  }

  // ---- spawning ----
  spawnPattern() {
    const r = this.rng;
    const leg = this.leg;
    const roll = r.next();
    const hz = leg.hazards;
    if (roll < CFG.cornTrailChance) {
      // Corn trail in one lane, arc or flat.
      const lane = r.int(0, 2);
      const arc = r.chance(0.5);
      const n = 5;
      for (let i = 0; i < n; i++) {
        const y = arc ? [0.5, 1.3, 1.6, 1.3, 0.5][i] : 0.5;
        this.pickups.push({ kind: 'corn', lane, x: CFG.lanes[lane], z: 70 + i * 2.4, y, taken: false });
      }
      return;
    }
    if (roll < CFG.cornTrailChance + CFG.relicChance) {
      const lane = r.int(0, 2);
      const key = r.chance(0.3) ? 'golden' : 'relic:' + r.pick(RELIC_KEYS);
      this.pickups.push({ kind: key, lane, x: CFG.lanes[lane], z: 70, y: 0.9, taken: false });
      return;
    }
    if (roll < CFG.cornTrailChance + CFG.relicChance + CFG.hayChance) {
      const lane = r.int(0, 2);
      this.hays.push({ lane, x: CFG.lanes[lane], z: 70 });
      return;
    }
    // Hazards.
    const kind = r.pick(hz);
    if (kind === 'oven' || kind === 'flame') {
      // Wall: block two lanes, leave one open.
      const open = r.int(0, 2);
      for (let l = 0; l < 3; l++) {
        if (l !== open) this.hazards.push({ kind, lane: l, x: CFG.lanes[l], z: 70, y: 0, passed: false });
      }
      return;
    }
    if (r.chance(0.45)) {
      // Double: two lanes, one free.
      const free = r.int(0, 2);
      for (let l = 0; l < 3; l++) {
        if (l === free) continue;
        const k2 = r.pick(hz);
        this.hazards.push({ kind: k2, lane: l, x: CFG.lanes[l], z: 70, y: 0, passed: false });
      }
      return;
    }
    const lane = r.int(0, 2);
    this.hazards.push({ kind, lane, x: CFG.lanes[lane], z: 70, y: 0, passed: false });
  }
  spawnBossWave(w) {
    for (const lane of w.lanes) {
      this.hazards.push({ kind: w.kind, lane, x: CFG.lanes[lane], z: 58, y: 0, passed: false, boss: true });
    }
  }

  // ---- main update ----
  update(dt, actions, sprintHeld) {
    if (this.status !== 'playing') return;
    this.time += dt;
    this.legTime += dt;
    // Timers.
    if (this.invuln > 0) this.invuln -= dt;
    if (this.freezeT > 0) this.freezeT -= dt;
    if (this.searchT > 0) this.searchT -= dt;
    if (this.grabT > 0) { this.grabT -= dt; if (this.grabT <= 0 && this.farmerState === 'grab') this.farmerState = 'chase'; }
    for (const k in this.relicT) if (this.relicT[k] > 0) this.relicT[k] -= dt;
    // Hidden countdown.
    if (this.hidden) {
      this.hiddenT -= dt;
      if (this.hiddenT <= 0) this.unhide(this.gap < 6);
    }
    // Actions.
    for (const a of actions) this.doAction(a);
    // Sprint + stamina.
    const wantSprint = sprintHeld && !this.sprintLocked && this.stamina > 0 && !this.hidden;
    this.sprinting = wantSprint && (this.relicT.hotsauce > 0 || this.stamina > 0);
    if (this.sprinting && this.relicT.hotsauce <= 0) {
      this.stamina -= CFG.sprintDrain * dt;
      if (this.stamina <= 0) { this.stamina = 0; this.sprintLocked = true; }
    } else if (!this.sprinting) {
      this.stamina = Math.min(CFG.staminaMax, this.stamina + CFG.staminaRegen * dt);
      if (this.sprintLocked && this.stamina >= CFG.sprintMin) this.sprintLocked = false;
    }
    // Speed.
    let sp = CFG.baseSpeed + (this.distance / 100) * CFG.speedPer100m;
    sp = Math.min(sp, CFG.maxSpeed);
    if (this.boss) sp = 12;
    if (this.sprinting) sp *= CFG.sprintMul;
    if (this.slowmo) sp *= CFG.slowmoMul;
    sp *= this.speedBoost;
    if (this.endless) sp = Math.min(22, sp + (this.distance - CFG.trackLen) / 500);
    this.speed = sp;
    this.distance += sp * dt;
    this.score += sp * dt * this.scoreMul;
    this.runPhase += dt * sp * 1.6;
    // Lane + vertical physics.
    const targetX = CFG.lanes[this.lane];
    const dx = targetX - this.laneX;
    this.laneX += Math.max(-14 * dt, Math.min(14 * dt, dx));
    this.lean = Math.max(-0.35, Math.min(0.35, dx * 0.12));
    this.vy += CFG.gravity * dt;
    this.y += this.vy * dt;
    if (this.y <= 0) {
      if (this.vy < -6) this.ev('sfx', { name: 'land' });
      this.y = 0; this.vy = 0; this.flaps = 0;
    }
    if (this.y > 0.05) this.flapT += dt;
    this.duckT = Math.max(0, this.duckT - dt);
    this.ducking = this.duckT > 0;
    // Otis gap.
    if (this.frozen) {
      this.farmerState = 'frozen';
    } else if (this.hidden) {
      this.gap = Math.min(16, this.gap + CFG.gapHideRate * dt);
      this.farmerState = 'search';
    } else {
      if (this.farmerState !== 'grab') this.farmerState = 'chase';
      this.gap += CFG.gapChaseRate * this.mode.otis * dt;
      if (this.sprinting) this.gap += CFG.gapSprintRate * dt;
      this.gap = Math.max(0, Math.min(16, this.gap));
      if (this.gap <= 0) this.grabbed();
    }
    if (this.status !== 'playing') return;
    // Boss waves / spawns.
    if (this.boss) {
      this.boss.t += dt;
      const def = this.boss.def;
      while (this.boss.wave < def.waves.length && def.waves[this.boss.wave].at <= this.boss.t) {
        this.spawnBossWave(def.waves[this.boss.wave]);
        this.boss.wave++;
      }
      if (this.boss.t >= def.dur) this.endBoss();
    } else {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnPattern();
        const p = this.progress;
        this.spawnT = CFG.spawnGap - (CFG.spawnGap - CFG.spawnGapMin) * p;
      }
      // Leg / boss triggers.
      const nextEnd = (this.legIndex + 1) * CFG.legLen;
      if (this.distance >= nextEnd) {
        const boss = this.bossForLeg(this.legIndex);
        if (boss && !this.bossDone[this.legIndex]) this.startBoss(boss);
        else this.completeLeg();
      }
    }
    // Move entities.
    const dz = sp * dt;
    for (const h of this.hazards) {
      h.z -= dz;
      if (h.kind === 'tractor') h.x += Math.sin(this.time * 2 + h.lane) * 0.6 * dt;
    }
    for (const p of this.pickups) {
      p.z -= dz;
      p.y += Math.sin(this.time * 4 + p.z) * 0.01;
      if (this.relicT.acorn > 0 && p.z > 0 && p.z < 9) {
        p.x += (this.laneX - p.x) * Math.min(1, dt * 6);
      }
    }
    for (const h of this.hays) h.z -= dz;
    this.hazards = this.hazards.filter(h => h.z > -8);
    this.pickups = this.pickups.filter(p => p.z > -8 && !p.taken);
    this.hays = this.hays.filter(h => h.z > -8);
    // Collisions.
    for (const h of this.hazards) {
      if (h.passed || Math.abs(h.z) > 1.0) continue;
      if (Math.abs(h.x - this.laneX) > 0.95) continue;
      h.passed = true;
      if (this.hidden) continue;
      if (WALL.has(h.kind)) { this.stumble(h); continue; }
      if (LOW.has(h.kind)) { if (this.y < 0.9) this.stumble(h); continue; }
      if (HIGH.has(h.kind)) { if (!this.ducking) this.stumble(h); continue; }
    }
    for (const p of this.pickups) {
      if (p.taken || Math.abs(p.z) > 1.1) continue;
      if (Math.abs(p.x - this.laneX) > 1.05) continue;
      if (Math.abs(p.y - Math.max(this.y, 0.5)) > 1.3) continue;
      p.taken = true;
      this.collect(p);
    }
    // Escape.
    if (!this.endless && this.distance >= CFG.trackLen) {
      this.status = 'escaped';
      const bonus = Math.round((CFG.escapeBonus + CFG.lifeBonus * this.lives) * this.scoreMul);
      this.score += bonus;
      this.ev('escape', { score: Math.round(this.score), bonus });
      this.ev('sfx', { name: 'escape' });
    }
    // Floaters age.
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter(f => f.t < 1.4);
    if (this.status !== 'playing') return;
  }

  resumeEndless() {
    this.endless = true;
    this.status = 'playing';
  }

  // ---- autopilot (self-test): returns { actions, sprint } ----
  auto() {
    const actions = [];
    let sprint = false;
    const tx = this.laneX, ty = this.y;
    // Hide when Otis is close and a haystack is near.
    if (this.gap < 3.5 && !this.hidden) {
      const hayHere = this.hays.find(h => h.lane === this.lane && h.z >= 0 && h.z < 3.5);
      if (hayHere) { actions.push('duck'); return { actions, sprint }; }
      const hayNear = this.hays.find(h => Math.abs(h.lane - this.lane) === 1 && h.z >= 0 && h.z < 9);
      if (hayNear) { actions.push(hayNear.lane < this.lane ? 'left' : 'right'); return { actions, sprint }; }
    }
    // Nearest threat in my lane.
    let threat = null;
    for (const h of this.hazards) {
      if (h.z < 0 || h.z > 16) continue;
      if (Math.abs(h.x - tx) > 0.95) continue;
      if (!threat || h.z < threat.z) threat = h;
    }
    if (threat) {
      if (WALL.has(threat.kind)) {
        // Switch to a lane with no wall hazard ahead.
        let best = -1;
        for (let l = 0; l < 3; l++) {
          if (l === this.lane) continue;
          const blocked = this.hazards.some(h => h.z > 0 && h.z < 16 && Math.abs(h.x - CFG.lanes[l]) < 0.95 && WALL.has(h.kind));
          if (!blocked) { best = l; break; }
        }
        if (best >= 0) actions.push(best < this.lane ? 'left' : 'right');
        else if (ty < 0.1) actions.push('jump');
      } else if (HIGH.has(threat.kind)) {
        if (threat.z < 9) actions.push('duck');
      } else if (LOW.has(threat.kind)) {
        if (threat.z < 8 && ty < 0.1) actions.push('jump');
        else if (threat.z < 4 && ty > 0.1 && this.flaps < this.maxFlaps) actions.push('jump');
      }
    } else {
      // No threat: drift toward the nearest corn.
      let corn = null;
      for (const p of this.pickups) {
        if (p.z < 0 || p.z > 8 || p.taken) continue;
        if (!corn || p.z < corn.z) corn = p;
      }
      if (corn) {
        const cl = corn.lane;
        if (cl < this.lane) actions.push('left');
        else if (cl > this.lane) actions.push('right');
      }
    }
    if (this.stamina > 60 && this.gap < 10) sprint = true;
    return { actions, sprint };
  }
}
