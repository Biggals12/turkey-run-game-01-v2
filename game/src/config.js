// FEAST OR FLEE — tuning, legs, relics, modes, bosses. Every number in one place.
export const CFG = {
  title: 'FEAST OR FLEE',
  subtitle: "A Turkey's Great Escape",
  turkeyName: 'Wattle',
  farmerName: 'Otis',
  cookName: 'Mabel',
  chefName: 'Brisket',

  lanes: [-2.4, 0, 2.4],
  trackLen: 1500,          // metres to freedom
  legLen: 250,             // 6 legs x 250m
  baseSpeed: 11,           // m/s
  speedPer100m: 0.35,
  maxSpeed: 19,
  sprintMul: 1.45,
  slowmoMul: 0.55,

  gravity: -26,
  jumpV: 9.5,
  flapV: 7.0,
  maxFlaps: 1,             // +1 with Clover relic
  duckTime: 0.55,

  staminaMax: 100,
  sprintDrain: 26,         // per second
  staminaRegen: 15,        // per second (not while sprinting)
  sprintMin: 25,           // must recharge to this before sprinting again

  gapStart: 14,            // Otis starts 14m behind
  gapStumble: -4,          // stumble closes the gap
  gapChaseRate: -0.25,     // Otis gains per second while chasing
  gapSprintRate: 0.8,      // gap opens per second while sprinting
  gapHideRate: 2.5,        // gap opens per second while hidden
  gapCorn: 1.2,            // per corn
  gapGoldenCorn: 3.0,
  gapResetAfterGrab: 8,    // gap after Otis grabs you
  grabInvuln: 1.2,         // seconds of mercy after a grab
  freezeTime: 4,           // Cranberry: Otis frozen (s)

  lives: { stroll: 4, classic: 3, roast: 2 },
  scoreMul: { stroll: 1.0, classic: 1.0, roast: 1.5 },
  otisMul: { stroll: 0.75, classic: 1.0, roast: 1.3 },

  spawnGap: 0.85,          // seconds between hazard spawns (start)
  spawnGapMin: 0.55,       // (end)
  cornTrailChance: 0.34,
  relicChance: 0.16,
  hayChance: 0.10,         // haystack spawn chance per spawn tick

  legBonus: 250,
  escapeBonus: 500,
  lifeBonus: 100,          // per life kept at escape
  comboStep: 0.05,         // per consecutive corn
  comboMax: 2.0,

  // Legs: name, sky, fog, ground, grass, accent, props, hazards, par seconds.
  legs: [
    { name: 'FARMYARD', sub: 'Sunset on Otis Farm', sky: 0xff9a52, fog: 0xf7b267, ground: 0x8a5a2b, grass: 0x7a8c3f, accent: 0xffd166, props: ['fence', 'hay', 'pumpkin', 'barn'], hazards: ['fence', 'haybale', 'pumpkin'], par: 20 },
    { name: 'CORNFIELD', sub: 'Tall corn, taller scarecrow', sky: 0xf2c14e, fog: 0xe8c25a, ground: 0x6b4a1f, grass: 0x9aa83c, accent: 0xffe066, props: ['cornwall', 'scarecrow', 'crow', 'tractor'], hazards: ['haybale', 'pumpkin', 'fence'], par: 19 },
    { name: 'BIG RED BARN', sub: 'Barrels, beams and haylofts', sky: 0xd98a5f, fog: 0xc07a52, ground: 0x5d3a22, grass: 0x8a6a3b, accent: 0xffb703, props: ['barrel', 'beam', 'lamp', 'hay'], hazards: ['barrel', 'beam', 'haybale'], par: 19 },
    { name: 'FARMHOUSE KITCHEN', sub: 'Ovens glowing, knives swinging', sky: 0x9c6b43, fog: 0x8a5a3a, ground: 0x6e5847, grass: 0x9c6644, accent: 0xff6d00, props: ['oven', 'table', 'kniferack', 'pot'], hazards: ['oven', 'knife', 'stool'], par: 18 },
    { name: 'FEAST HALL', sub: 'The long table is set. For you.', sky: 0x6b4a7a, fog: 0x5a4066, ground: 0x4a2f45, grass: 0x7a4a5e, accent: 0xffd166, props: ['feasttable', 'candle', 'chandelier', 'pie'], hazards: ['knife', 'oven', 'chair'], par: 18 },
    { name: 'WILDWOOD', sub: 'Fireflies. The fence. Freedom.', sky: 0x2a4a7a, fog: 0x33507a, ground: 0x2d4a22, grass: 0x386641, accent: 0x90e0a0, props: ['pine', 'firefly', 'stump', 'gate'], hazards: ['stump', 'fence', 'branch'], par: 17 },
  ],

  // Relics: key, label, color, effect. Corn is the base pickup, not a relic.
  relics: {
    golden:  { label: 'GOLDEN CORN', color: 0xffd700, score: 100, gap: 3.0 },
    feather: { label: 'FEATHER SHIELD', color: 0xffffff, shield: 1 },
    drumstick:{ label: 'DRUMSTICK +1 LIFE', color: 0x8b4513, life: 1 },
    wishbone:{ label: 'WISHBONE x2 SCORE', color: 0xf1fa8c, mul: 2, dur: 10 },
    hotsauce:{ label: 'HOT SAUCE: FREE SPRINT', color: 0xff3300, freeSprint: 1, dur: 8 },
    acorn:   { label: 'ACORN MAGNET', color: 0x9c6644, magnet: 1, dur: 8 },
    clover:  { label: 'CLOVER: EXTRA FLAP', color: 0x38b000, extraFlap: 1, dur: 12 },
    gravy:   { label: 'GRAVY SLOW-MO', color: 0xdda15e, slowmo: 1, dur: 5 },
    cranberry:{ label: 'CRANBERRY FREEZE', color: 0xba181b, freeze: 1, dur: 4 },
    pie:     { label: 'PUMPKIN PIE: SHIELD+SPEED', color: 0xe07a1f, shield: 1, speed: 1, dur: 6 },
    turnip:  { label: 'TURNIP: FULL STAMINA', color: 0xe9ecef, stamina: 100 },
    maple:   { label: 'MAPLE LEAF +50', color: 0xbc6c25, score: 50 },
  },

  modes: {
    stroll:  { label: 'FARM STROLL', desc: '4 lives · slower Otis · easy', lives: 4, otis: 0.75, mul: 1.0 },
    classic: { label: 'THANKSGIVING DAY', desc: '3 lives · classic chase', lives: 3, otis: 1.0, mul: 1.0 },
    roast:   { label: 'WELL DONE', desc: '2 lives · faster Otis · score x1.5', lives: 2, otis: 1.3, mul: 1.5 },
  },
  modeOrder: ['stroll', 'classic', 'roast'],

  // Bosses: scripted set-pieces at the end of legs 2, 4 and 5.
  // Each wave: { at: seconds into boss, kind, lanes: [lane indexes] }.
  bosses: [
    { leg: 1, name: "OTIS'S TRACTOR", sub: 'Dodge the hay!', dur: 18,
      waves: [
        { at: 1, kind: 'haybale', lanes: [0] }, { at: 3, kind: 'haybale', lanes: [2] },
        { at: 5, kind: 'haybale', lanes: [0, 1] }, { at: 7, kind: 'haybale', lanes: [1, 2] },
        { at: 9, kind: 'tractor', lanes: [1] }, { at: 11, kind: 'haybale', lanes: [0, 2] },
        { at: 13, kind: 'haybale', lanes: [1] }, { at: 15, kind: 'tractor', lanes: [0, 2] },
      ] },
    { leg: 3, name: "MABEL'S KNIFE STORM", sub: 'Duck the flying knives!', dur: 18,
      waves: [
        { at: 1, kind: 'knife', lanes: [0, 1] }, { at: 3, kind: 'knife', lanes: [1, 2] },
        { at: 5, kind: 'knife', lanes: [0, 2] }, { at: 7, kind: 'knife', lanes: [0, 1, 2] },
        { at: 9, kind: 'knife', lanes: [1] }, { at: 11, kind: 'knife', lanes: [0, 2] },
        { at: 13, kind: 'knife', lanes: [0, 1] }, { at: 15, kind: 'knife', lanes: [1, 2] },
      ] },
    { leg: 4, name: "BRISKET'S OVEN GAUNTLET", sub: 'Time the flame walls!', dur: 18,
      waves: [
        { at: 1, kind: 'flame', lanes: [0, 1] }, { at: 3, kind: 'flame', lanes: [1, 2] },
        { at: 5, kind: 'flame', lanes: [0, 2] }, { at: 7, kind: 'flame', lanes: [0, 1] },
        { at: 9, kind: 'flame', lanes: [1] }, { at: 11, kind: 'flame', lanes: [0, 1] },
        { at: 13, kind: 'flame', lanes: [1, 2] }, { at: 15, kind: 'flame', lanes: [0, 2] },
      ] },
  ],
};
