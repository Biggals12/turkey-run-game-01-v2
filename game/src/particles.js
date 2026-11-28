// Particle pool: small meshes with velocity, gravity and life. Reused, never allocated per frame.
export class Particles {
  constructor(scene) {
    const T = globalThis.THREE;
    this.T = T;
    this.group = new T.Group();
    scene.add(this.group);
    this.pool = [];
    const geo = new T.TetrahedronGeometry(0.09);
    for (let i = 0; i < 90; i++) {
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      m.visible = false;
      this.group.add(m);
      this.pool.push({ m, vx: 0, vy: 0, vz: 0, life: 0, max: 1, grav: 0, spin: 0 });
    }
    this.next = 0;
  }
  _one(x, y, z, color, vx, vy, vz, life, grav, size) {
    const p = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    p.m.visible = true;
    p.m.position.set(x, y, z);
    p.m.material.color.setHex(color);
    p.m.material.opacity = 1;
    p.m.scale.setScalar(size || 1);
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = life; p.max = life; p.grav = grav;
    p.spin = (Math.random() - 0.5) * 9;
  }
  burst(x, y, z, color, n, speed, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this._one(x, y, z, color, Math.cos(a) * s, up + Math.random() * speed * 0.6, Math.sin(a) * s - 1.5,
        0.5 + Math.random() * 0.5, -6, 0.7 + Math.random() * 0.7);
    }
  }
  feathers(x, y, z) { this.burst(x, y, z, 0xffffff, 14, 2.2, 2.5); this.burst(x, y, z, 0xd9c08a, 8, 1.8, 2.0); }
  leaves(x, y, z) { this.burst(x, y, z, 0xe07a1f, 6, 1.2, 0.8); }
  dust(x, y, z) { this.burst(x, y, z, 0xc9a06a, 5, 0.9, 0.6); }
  update(dt) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.m.visible = false; continue; }
      p.vy += p.grav * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      if (p.m.position.y < 0.03) { p.m.position.y = 0.03; p.vy = 0; }
      p.m.rotation.x += p.spin * dt;
      p.m.rotation.y += p.spin * 0.7 * dt;
      p.m.material.opacity = Math.max(0, p.life / p.max);
    }
  }
}
