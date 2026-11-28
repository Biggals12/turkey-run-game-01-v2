// Otis the farmer: low-poly chaser from three.js primitives.
// The world owns the AI (states + gap); this file only builds and poses him.
export function buildFarmer() {
  const T = globalThis.THREE;
  const g = new T.Group();
  const skin = 0xf1c27d, shirt = 0xc0392b, denim = 0x2e5fa3, straw = 0xf4d35e, steel = 0xdfe3e6;
  const torso = new T.Mesh(new T.BoxGeometry(0.85, 1.0, 0.5), new T.MeshLambertMaterial({ color: shirt }));
  torso.position.y = 1.35;
  g.add(torso);
  const overalls = new T.Mesh(new T.BoxGeometry(0.9, 0.55, 0.52), new T.MeshLambertMaterial({ color: denim }));
  overalls.position.y = 0.95;
  g.add(overalls);
  const head = new T.Mesh(new T.SphereGeometry(0.34, 14, 10), new T.MeshLambertMaterial({ color: skin }));
  head.position.y = 2.15;
  g.add(head);
  const nose = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), new T.MeshLambertMaterial({ color: 0xe0a060 }));
  nose.position.set(0, 2.12, 0.34);
  g.add(nose);
  const hatTop = new T.Mesh(new T.CylinderGeometry(0.26, 0.3, 0.22, 12), new T.MeshLambertMaterial({ color: straw }));
  hatTop.position.y = 2.42;
  g.add(hatTop);
  const brim = new T.Mesh(new T.CylinderGeometry(0.48, 0.48, 0.05, 14), new T.MeshLambertMaterial({ color: straw }));
  brim.position.y = 2.32;
  g.add(brim);
  const armGeo = new T.CylinderGeometry(0.09, 0.09, 0.85, 8);
  const armMat = new T.MeshLambertMaterial({ color: shirt });
  const aL = new T.Mesh(armGeo, armMat); aL.position.set(-0.52, 1.35, 0); g.add(aL);
  const aR = new T.Mesh(armGeo, armMat); aR.position.set(0.52, 1.35, 0); g.add(aR);
  const legGeo = new T.CylinderGeometry(0.11, 0.11, 0.85, 8);
  const legMat = new T.MeshLambertMaterial({ color: denim });
  const lL = new T.Mesh(legGeo, legMat); lL.position.set(-0.22, 0.45, 0); g.add(lL);
  const lR = new T.Mesh(legGeo, legMat); lR.position.set(0.22, 0.45, 0); g.add(lR);
  // Carving knife in the right hand.
  const knife = new T.Group();
  const blade = new T.Mesh(new T.BoxGeometry(0.06, 0.7, 0.02), new T.MeshLambertMaterial({ color: steel, emissive: 0x222222 }));
  blade.position.y = 0.4;
  knife.add(blade);
  const handle = new T.Mesh(new T.BoxGeometry(0.07, 0.22, 0.04), new T.MeshLambertMaterial({ color: 0x3b2f2f }));
  handle.position.y = -0.02;
  knife.add(handle);
  knife.position.set(0.52, 0.9, 0.25);
  knife.rotation.x = 0.5;
  g.add(knife);
  const shadow = new T.Mesh(new T.CircleGeometry(0.7, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);
  return { group: g, torso, head, aL, aR, lL, lR, knife, shadow, hatTop };
}

// Pose Otis. s: { state: 'chase'|'search'|'frozen'|'grab', runPhase, gap, dt }.
export function animateFarmer(f, s, dt) {
  const p = s.runPhase;
  if (s.state === 'frozen') {
    f.lL.rotation.x = 0; f.lR.rotation.x = 0;
    f.aL.rotation.x = 0; f.aR.rotation.x = 0;
    f.group.rotation.x = 0;
    return;
  }
  if (s.state === 'search') {
    // Slow prowl, head turning, hand shading eyes.
    f.lL.rotation.x = Math.sin(p * 0.4) * 0.3;
    f.lR.rotation.x = -Math.sin(p * 0.4) * 0.3;
    f.aL.rotation.x = -0.4;
    f.aR.rotation.x = -2.4; // hand to brow
    f.head.rotation.y = Math.sin(p * 0.25) * 0.7;
    f.group.rotation.x = 0;
    return;
  }
  if (s.state === 'grab') {
    // Lunge: arms forward, leaning hard.
    f.aL.rotation.x = -1.5; f.aR.rotation.x = -1.5;
    f.lL.rotation.x = 0.5; f.lR.rotation.x = -0.3;
    f.group.rotation.x = 0.3;
    return;
  }
  // Chase: pumping run, knife raised, leaning forward.
  f.lL.rotation.x = Math.sin(p) * 0.8;
  f.lR.rotation.x = -Math.sin(p) * 0.8;
  f.aL.rotation.x = -Math.sin(p) * 0.7 - 0.3;
  f.aR.rotation.x = Math.sin(p) * 0.7 - 1.1;
  f.knife.rotation.x = 0.5 + Math.sin(p) * 0.25;
  f.head.rotation.y = 0;
  f.group.rotation.x = 0.12;
  // The closer he is, the bigger he looms (scale by gap handled by caller via group.scale).
}
