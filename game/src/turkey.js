// Wattle the turkey: low-poly model from three.js primitives + run/flap/duck animation.
// THREE is the global from game/vendor/three.min.js (classic script tag).
export function buildTurkey() {
  const T = globalThis.THREE;
  const g = new T.Group();
  const brown = 0x7a4a21, breast = 0xa06a35, dark = 0x5d3418, cream = 0xd9c08a;
  const body = new T.Mesh(new T.SphereGeometry(0.55, 18, 14), new T.MeshLambertMaterial({ color: brown }));
  body.scale.set(1, 0.92, 1.25);
  body.position.y = 0.62;
  g.add(body);
  const chest = new T.Mesh(new T.SphereGeometry(0.4, 14, 10), new T.MeshLambertMaterial({ color: breast }));
  chest.scale.set(0.9, 0.85, 0.9);
  chest.position.set(0, 0.55, 0.42);
  g.add(chest);
  const head = new T.Mesh(new T.SphereGeometry(0.26, 14, 10), new T.MeshLambertMaterial({ color: 0xc0392b }));
  head.position.set(0, 1.18, 0.52);
  g.add(head);
  const beak = new T.Mesh(new T.ConeGeometry(0.09, 0.28, 8), new T.MeshLambertMaterial({ color: 0xf39c12 }));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 1.14, 0.82);
  g.add(beak);
  const wattle = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 8), new T.MeshLambertMaterial({ color: 0xe74c3c }));
  wattle.rotation.x = Math.PI;
  wattle.position.set(0, 0.98, 0.72);
  g.add(wattle);
  const eyeGeo = new T.SphereGeometry(0.045, 8, 6);
  const eyeMat = new T.MeshBasicMaterial({ color: 0x111111 });
  const eL = new T.Mesh(eyeGeo, eyeMat); eL.position.set(-0.12, 1.26, 0.72); g.add(eL);
  const eR = new T.Mesh(eyeGeo, eyeMat); eR.position.set(0.12, 1.26, 0.72); g.add(eR);
  // Tail fan: 5 banded feathers.
  const tail = new T.Group();
  tail.position.set(0, 0.78, -0.62);
  for (let i = -2; i <= 2; i++) {
    const f = new T.Mesh(new T.BoxGeometry(0.16, 0.85, 0.05), new T.MeshLambertMaterial({ color: i % 2 === 0 ? dark : cream }));
    f.position.set(i * 0.17, 0.32, 0);
    f.rotation.z = -i * 0.38;
    f.rotation.x = -0.35;
    tail.add(f);
  }
  g.add(tail);
  // Wings.
  const wingGeo = new T.BoxGeometry(0.12, 0.5, 0.7);
  const wingMat = new T.MeshLambertMaterial({ color: dark });
  const wL = new T.Mesh(wingGeo, wingMat); wL.position.set(-0.58, 0.72, 0.05); g.add(wL);
  const wR = new T.Mesh(wingGeo, wingMat); wR.position.set(0.58, 0.72, 0.05); g.add(wR);
  // Legs.
  const legGeo = new T.CylinderGeometry(0.05, 0.05, 0.42, 6);
  const legMat = new T.MeshLambertMaterial({ color: 0xe67e22 });
  const lL = new T.Mesh(legGeo, legMat); lL.position.set(-0.2, 0.21, 0); g.add(lL);
  const lR = new T.Mesh(legGeo, legMat); lR.position.set(0.2, 0.21, 0); g.add(lR);
  // Blob shadow.
  const shadow = new T.Mesh(new T.CircleGeometry(0.55, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);
  return { group: g, body, head, tail, wL, wR, lL, lR, shadow };
}

// Animate the turkey. s: { runPhase, y, ducking, hidden, flapT, sprinting, speed }.
export function animateTurkey(t, s, dt) {
  const g = t.group;
  g.position.y = s.y;
  g.rotation.z = s.lean || 0;
  const targetScaleY = s.ducking ? 0.62 : 1;
  g.scale.y += (targetScaleY - g.scale.y) * Math.min(1, dt * 14);
  // Run bob + leg swing.
  const p = s.runPhase;
  const swing = Math.sin(p) * 0.55;
  t.lL.rotation.x = swing;
  t.lR.rotation.x = -swing;
  t.group.position.y = s.y + Math.abs(Math.sin(p)) * 0.06;
  // Wings: tucked while running, spread on flap / in air.
  const air = s.y > 0.05;
  const flap = air ? Math.sin(s.flapT * 14) * 0.9 : 0;
  t.wL.rotation.z = 0.25 + flap + (air ? 0.45 : Math.sin(p) * 0.08);
  t.wR.rotation.z = -0.25 - flap - (air ? 0.45 : Math.sin(p) * 0.08);
  // Tail fans up when sprinting.
  t.tail.rotation.x = s.sprinting ? -0.25 : 0;
  // Hidden: sink slightly + fade via scale.
  const target = s.hidden ? 0.55 : 1;
  t.body.scale.x += (target - t.body.scale.x) * Math.min(1, dt * 8);
  t.shadow.material.opacity = Math.max(0.05, 0.28 - s.y * 0.12);
}
