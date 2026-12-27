// Ravenfield engine: hex glen, deterministic and integer-only.
// Positions are axial hex coords stored as x = q, y = r. Same seed + same orders = same battle everywhere.
(function (root) {
  const R = 10, W = 2 * R + 1, MAXUNITS = 30, WIN_VP = 12, MAXTURNS = 12, START_GOLD = 12, INCOME = 6, HAM_GOLD = 4, OBJ_GOLD = 0, FORK_COST = 4, ELITE_COST = 8, TOWER = 5, RECRUITS = 99, ARMY = 6, ARMY_HAM = 2;
  const GRASS = 0, HILL = 1, FOREST = 2, MARSH = 3, RIVER = 4, FORD = 5, BRIDGE = 6, WALL = 7, CAMP = 8, HAMLET = 9;
  const TERRAIN = [
    { name: 'Grass', cost: 1, def: 0, adef: 0, note: 'Open ground.' },
    { name: 'Hill', cost: 2, def: 0, adef: 15, note: 'Slow to climb. Archers here reach 1 hex further, hit harder and see further.' },
    { name: 'Forest', cost: 2, def: 25, adef: 100, note: 'Slow, slower still for horse. +25% defence. Arrows do half damage.' },
    { name: 'Marsh', cost: 2, def: -25, adef: 0, note: 'Slow and boggy. −25% defence.' },
    { name: 'River', cost: 99, def: 0, adef: 0, note: 'Too deep or too fast to wade. Cross at a bridge or a ford.' },
    { name: 'Ford', cost: 2, def: -25, adef: -15, note: 'Shallow crossing. Slow, −25% defence.' },
    { name: 'Old Bridge', cost: 1, def: 0, adef: 0, note: 'The only fast crossing. Worth glory every turn you hold it.' },
    { name: 'Stone dyke', cost: 2, def: 50, adef: 40, note: 'Slow to cross. +50% defence, +40% against arrows.' },
    { name: 'Camp', cost: 1, def: 10, adef: 0, note: 'Your base. New battalions muster here.' },
    { name: 'Hamlet', cost: 1, def: 25, adef: 25, note: 'Cottages and kailyards. +25% defence.' }
  ];
  // three lines; each can fork once into one of two sidegrades, which then replaces that line's recruit.
  // traits: pike (2 full anti-horse and brace, 1 lighter), cav, charge, range/ratk, shield (blocks most arrows),
  // armour (some arrows), skirm (shoots while walking), slip (no Hold swipe), sight
  // clan traits: woods (forest costs 1), ambush (+50% attacking from woods), boat (river passable at half cost,
  // +50% attacking from it), high (triple slope edge), twice (two melee rounds), terror (morale shock per blow), jav (throw range)
  const UNITS = {
    // each line forks deep (further into its job) or broad (tougher, quicker, gives up its edge)
    levy:     { line: 'spear', name: 'Levy spears',  short: 'Spears', cost: 6, men: 12, move: 3, atk: 3, def: 3, pike: 2, note: 'Stop horse cold, best when holding.' },
    pikemen:  { line: 'spear', name: 'Pikemen',      short: 'Pikes',  cost: 7, men: 12, move: 2, atk: 3, def: 4, pike: 2, wall: 1, note: 'Stop horse cold, even from the side when holding. Slow.' },
    swords:   { line: 'spear', name: 'Swordsmen',    short: 'Swords', cost: 6, men: 11, move: 4, atk: 3, def: 3, note: 'Tough and quick, but horse rides them down.' },
    archer:   { line: 'bow',   name: 'Bowmen',       short: 'Bows',   cost: 7, men: 10, move: 3, atk: 2, def: 2, ratk: 3, range: 3, note: 'Shoot anything within 3 hexes while holding or attacking. Weak up close.' },
    longbow:  { line: 'bow',   name: 'Longbowmen',   short: 'Longbows', cost: 7, men: 8, move: 2, atk: 2, def: 2, ratk: 3, range: 4, note: 'Shoot from 4 hexes away. Slow.' },
    hunter:   { line: 'bow',   name: 'Hunters',      short: 'Hunters', cost: 7, men: 10, move: 3, atk: 3, def: 3, ratk: 3, range: 2, note: 'Short bows, but they hold their own up close.' },
    horse:    { line: 'horse', name: 'Riders',       short: 'Horse',  cost: 7, men: 10,  move: 5, atk: 4, def: 3, charge: 1, cav: 1, sight: 4, note: 'Fast. Charge, ride down archers. Keep clear of spears.' },
    knight:   { line: 'horse', name: 'Knights',      short: 'Knights', cost: 8, men: 6, move: 4, atk: 6, def: 5, charge: 1, cav: 1, armour: 1, sight: 4, note: 'Heavy charge and armour. Slower.' },
    hobelar:  { line: 'horse', name: 'Hobelars',     short: 'Hobelars', cost: 8, men: 10, move: 5, atk: 4, def: 4, cav: 1, foot: 1, sight: 4, note: 'Ride in and fight on foot. Spears hurt them less.' },
    // elites: a second step down each fork, stronger and dearer, further into the same idea
    schiltron: { line: 'spear', tier: 2, name: 'Schiltron',   short: 'Schiltron', cost: 12, men: 12, move: 2, atk: 4, def: 5, pike: 2, wall: 2, note: 'A ring of pikes that horse cannot break from any side.' },
    household: { line: 'spear', tier: 2, name: 'Household men', short: 'Household', cost: 12, men: 14, move: 4, atk: 4, def: 4, armour: 1, note: 'Mailed and steady against anything but horse.' },
    yeoman:   { line: 'bow',   tier: 2, name: 'Yeomen',      short: 'Yeomen', cost: 13, men: 10, move: 2, atk: 2, def: 2, ratk: 4, range: 5, pierce: 1, note: 'Shoot from 5 hexes away. Arrows go through shields and armour.' },
    woodsman: { line: 'bow',   tier: 2, name: 'Woodsmen',    short: 'Woods',  cost: 10, men: 12, move: 4, atk: 4, def: 3, ratk: 3, range: 2, woods: 1, sight: 4, note: 'Strong up close, move well through forests, see further.' },
    barded:   { line: 'horse', tier: 2, name: 'Barded knights', short: 'Barded', cost: 10, men: 6, move: 4, atk: 7, def: 6, charge: 1, heavy: 1, cav: 1, armour: 1, sight: 4, note: 'Armoured horses. The heaviest charge on the field.' },
    sergeant: { line: 'horse', tier: 2, name: 'Mounted sergeants', short: 'Sergeants', cost: 9, men: 10, move: 5, atk: 5, def: 5, cav: 1, foot: 1, armour: 1, sight: 4, note: 'Mailed riders who fight on foot. Spears hurt them less.' },
    // kept for clans: not offered by any fork, still here so old games replay
    highland: { clan: 1, line: 'spear', name: 'Highlanders',  short: 'Clans',  cost: 6, men: 12, move: 4, atk: 4, def: 3, pike: 1, charge: 1, note: 'Fast and fierce. Lighter against horse.' },
    maa:      { clan: 1, line: 'spear', name: 'Men-at-arms',  short: 'Shields', cost: 6, men: 12, move: 2, atk: 3, def: 3, pike: 1, shield: 1, note: 'Shields stop most arrows. Slow. Lighter against horse.' },
    gallow:   { clan: 1, line: 'spear', tier: 2, name: 'Gallowglass', short: 'Axes',   cost: 12, men: 12, move: 4, atk: 6, def: 4, pike: 1, charge: 1, note: 'Axe-armed mercenaries. Brutal charge.' },
    retinue:  { clan: 1, line: 'spear', tier: 2, name: 'Retinue',     short: 'Retinue', cost: 12, men: 12, move: 2, atk: 4, def: 5, pike: 1, shield: 1, armour: 1, note: 'Heavy shields and mail. Very hard to break.' },
    pricker:  { clan: 1, line: 'horse', name: 'Prickers',    short: 'Prickers', cost: 8, men: 8, move: 6, atk: 4, def: 3, cav: 1, slip: 1, sight: 4, note: 'Very fast. Slip past holding lines. No charge.' },
    reiver:   { clan: 1, line: 'horse', tier: 2, name: 'Reivers',     short: 'Reivers', cost: 10, men: 8, move: 6, atk: 5, def: 3, cav: 1, slip: 1, plunder: 1, sight: 5, note: 'Border raiders. A hamlet held with them beside it pays double.' },
    // clan units: their own category. A player picks one clan, once, and can then recruit its unit.
    skirm:    { clan: 1, line: 'clan', name: 'Skirmishers',   short: 'Skirm',   cost: 7, men: 8,  move: 4, atk: 2, def: 2, ratk: 3, range: 3, skirm: 1, note: 'Shoot even while walking. Fast but few.' },
    forestr:  { clan: 1, line: 'clan', name: 'Forest riders', short: 'Forest',  cost: 7, men: 8,  move: 5, atk: 4, def: 3, charge: 1, cav: 1, woods: 1, ambush: 1, sight: 4, note: 'Move well through forests and strike hard out of the trees.' },
    boatmen:  { clan: 1, line: 'clan', name: 'Boatmen',       short: 'Boats',   cost: 6, men: 12, move: 3, atk: 3, def: 3, boat: 1, note: 'Ride the river twice as far as they march, and strike hard from the water.' },
    scout:    { clan: 1, line: 'clan', name: 'Scouts',        short: 'Scouts',  cost: 4, men: 6,  move: 6, atk: 2, def: 2, cav: 1, sight: 6, note: 'Cheap, very fast, see far. Weak in a fight.' },
    shieldwall: { clan: 1, line: 'clan', name: 'Shield wall', short: 'Wall',    cost: 6, men: 11, move: 3, atk: 3, def: 3, high: 1, note: 'Very hard to shift from high ground. Shields stop arrows on hills.' },
    berserk:  { clan: 1, line: 'clan', name: 'Berserkers',    short: 'Berserk', cost: 5, men: 10, move: 4, atk: 4, def: 2, twice: 1, note: 'Strike twice in every melee, but take blows twice. Few and lightly armed.' },
    terror:   { clan: 1, line: 'clan', name: 'Howlers',       short: 'Howlers', cost: 6, men: 9, move: 4, atk: 3, def: 3, terror: 1, note: 'Every blow they land shakes the enemy\'s nerve.' },
    javelin:  { clan: 1, line: 'clan', name: 'Javelinmen',    short: 'Javelins', cost: 6, men: 9, move: 3, atk: 4, def: 3, ratk: 3, jav: 2, note: 'Throw javelins at enemies 2 hexes off before the clash. Strong up close.' }
  };
  // the eight clans; a clan is named by the unit it brings
  const CLANS = { skirm: 'Heath', forestr: 'Wood', boatmen: 'River', scout: 'Moor', shieldwall: 'Hill', berserk: 'Wolf', terror: 'Raven', javelin: 'Stag' };
  const CLAN_KEYS = Object.keys(CLANS);
  const TYPES = Object.keys(UNITS).filter(k => !UNITS[k].clan);
  const LINES = { spear: { name: 'Spears', base: 'levy', forks: ['pikemen', 'swords'] }, bow: { name: 'Bows', base: 'archer', forks: ['longbow', 'hunter'] }, horse: { name: 'Horse', base: 'horse', forks: ['knight', 'hobelar'] } };
  const ELITE = { pikemen: 'schiltron', swords: 'household', longbow: 'yeoman', hunter: 'woodsman', knight: 'barded', hobelar: 'sergeant' };
  // clan pairs, for later: highland → gallow, maa → retinue, pricker → reiver
  const LKEYS = Object.keys(LINES);
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const CAMPS = DIRS.map(([a, b]) => [a * (R - 1), b * (R - 1)]);
  const SEAT_CAMPS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };

  // what holding each objective gives besides glory: the bridge speeds your march, the towers watch far
  // sites: the Old Bridge at the centre (+1 march to the holder), watchtowers (sight), hamlets (silver).
  // every army gets a home hamlet; between each pair of neighbouring armies, at equal distance from both,
  // stand a contested watchtower (out between the two camps) and a contested hamlet (further in, toward the bridge),
  // so the centre is the bridge fight and the towers are fought over on the flanks.
  const TOWER_NAMES = ['Dunmore', 'Craigend', 'Ardoch', 'Cairnhill', 'Tullich', 'Balgair'];
  const HAM_POOL = ['Kirkton', 'Milton', 'Braeside', 'Mains', 'Cotton', 'Haugh', 'Muirton', 'Netherton', 'Burnside', 'Townhead', 'Westerton', 'Boghall'];
  function siteLayout(seats) {
    const objs = [[0, 0]], perk = ['march'], hamlets = [], hamHome = [], pairs = [null], hamPairs = [];
    seats.forEach(c => { hamlets.push([DIRS[c][0] * 6, DIRS[c][1] * 6]); hamHome.push(c); hamPairs.push(null); });
    if (seats.length > 1) seats.forEach((a, k) => {
      const b = seats[(k + 1) % seats.length], gap = (b - a + 6) % 6 || 6;
      let tw, hm;
      if (gap % 2 === 0) { const c = (a + gap / 2) % 6; tw = [DIRS[c][0] * 7, DIRS[c][1] * 7]; hm = [DIRS[c][0] * 4, DIRS[c][1] * 4]; }
      else { const mm = (a + (gap - 1) / 2) % 6, e = [DIRS[mm][0] + DIRS[(mm + 1) % 6][0], DIRS[mm][1] + DIRS[(mm + 1) % 6][1]]; const k = gap === 1 ? 4 : 3; tw = [e[0] * k, e[1] * k]; hm = [e[0] * 2, e[1] * 2]; }
      objs.push(tw); perk.push('tower'); pairs.push([a, b]); hamlets.push(hm); hamHome.push(-1); hamPairs.push([a, b]);
    });
    return { objs, perk, hamlets, hamHome, pairs, hamPairs };
  }
  // a small start (one of each line) and a small cap: every hamlet you hold is room for two more battalions.
  // Battalions over the cap (after losing a hamlet) stay in the field but can't be replaced until there's room again.
  const START_ARMY = ['horse', 'levy', 'archer'];
  const armyCap = (s, seat) => ARMY + ARMY_HAM * (s.ham || []).filter(o => o === seat).length;

  function hash(...xs) {
    let h = 2166136261 >>> 0;
    for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= 124; h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % 1000000; };
  }
  const inB = (q, r) => Math.abs(q) <= R && Math.abs(r) <= R && Math.abs(q + r) <= R;
  const I = (q, r) => (r + R) * W + (q + R);
  const hd = (a, b, c, d) => (Math.abs(a - c) + Math.abs(b - d) + Math.abs(a + b - c - d)) / 2;
  const CELLS = [];
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (inB(q, r)) CELLS.push([q, r]);
  const clone = s => JSON.parse(JSON.stringify(s));
  // facing: index of the hex direction closest to (dq, dr), integer cube dot product
  function dirToward(q1, r1, q2, r2) {
    const dq = q2 - q1, dr = r2 - r1; let best = 0, bv = -1e9;
    DIRS.forEach(([a, b], i) => { const v = dq * a + dr * b + (dq + dr) * (a + b); if (v > bv) { bv = v; best = i; } });
    return best;
  }

  // ---------- map ----------
  const mapCache = {};
  // highland glen: a height field from layered noise and ridges; the main river finds its way down the valleys
  // from the Old Bridge at the centre to two far edges; burns run off the high ground into it; water carves
  // its valleys; woods gather on sheltered, damp slopes; marsh lies on flat ground by the water.
  // Only + - * / and sqrt are used on floats, so every device builds the same glen.
  // ---------- fine ground and water: rain, erosion, gathering, standing water ----------
  // Deterministic on every machine: only + - * / sqrt, floor, abs, min, max and integer hashing, so every
  // player who builds a map from the same seed gets the same water to the last bit.
  const FS = 0.62, FSQ3 = Math.sqrt(3), FHSC = 2.3, FEXT = 27, FAXC = 12.6, FAXS = 0.12;
  const FAXH = (() => { const a = [0]; let x = 0, st = FAXS; while (x < FEXT - 1e-6) { if (x >= FAXC - 1e-6) st *= 1.06; x = Math.min(FEXT, x + st); a.push(x); } return a; })();
  const FAX = FAXH.slice(1).map(v => -v).reverse().concat(FAXH), FGN = FAX.length, FAXM = FAXH.length - 1;
  function faxF(v) {
    const a = Math.min(FEXT, Math.abs(v)); let lo;
    if (a <= FAXC) lo = Math.min(FAXM - 1, Math.floor(a / FAXS + 1e-9));
    else { lo = 0; let hi = FAXM; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (FAXH[mid] <= a) lo = mid; else hi = mid; } }
    if (lo >= FAXM) lo = FAXM - 1;
    const f = lo + (a - FAXH[lo]) / (FAXH[lo + 1] - FAXH[lo]);
    return FAXM + (v < 0 ? -f : f);
  }
  const fhx = (q, r) => [FS * FSQ3 * (q + r / 2), FS * 1.5 * r];
  const ftoFrac = (x, z) => [(FSQ3 / 3 * x - z / 3) / FS, (2 / 3 * z) / FS];
  function fcube(fq, fr) { const fs = -fq - fr; let q = Math.round(fq), r = Math.round(fr); const s = Math.round(fs); const dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s - fs); if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s; return [q, r]; }
  const ihash = (a, b, s) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return h >>> 0; };
  const fvn = (x, z, s) => {
    const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0;
    const a = (ihash(x0, z0, s) % 1000) / 1000, b = (ihash(x0 + 1, z0, s) % 1000) / 1000, c = (ihash(x0, z0 + 1, s) % 1000) / 1000, d = (ihash(x0 + 1, z0 + 1, s) % 1000) / 1000;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  };
  const fss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const flen = (x, z) => Math.sqrt(x * x + z * z);
  const fq375 = q => { const a = Math.sqrt(q), b = Math.sqrt(a); return Math.sqrt(a * b); };
  const fs25 = s => Math.sqrt(Math.sqrt(s));
  // P: { e, seed, lines: [[[q,r],...] upstream to downstream], marsh: Set, loch: Set, burns: [[[q,r],...]], arch, rain }
  function* fineSimG(P) {
    const GN = FGN, AX = FAX, N = GN * GN, sd = hash(P.seed, 'fine') % 100000, RAINM = P.rain || 1, RAIN = 0.7 * RAINM;
    const ixOf = k => k % GN, izOf = k => (k / GN) | 0, NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const dist = (a, b) => flen(AX[ixOf(a)] - AX[ixOf(b)], AX[izOf(a)] - AX[izOf(b)]);
    const box = (x, z, rad, f) => { const x0 = Math.max(0, Math.floor(faxF(x - rad))), x1 = Math.min(GN - 1, Math.ceil(faxF(x + rad))), z0 = Math.max(0, Math.floor(faxF(z - rad))), z1 = Math.min(GN - 1, Math.ceil(faxF(z + rad))); for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) f(iz * GN + ix, AX[ix], AX[iz]); };
    const radOf = (x, z) => { const [fq, fr] = ftoFrac(x, z); return Math.max(Math.abs(fq), Math.abs(fr), Math.abs(fq + fr)); };
    const outOf = (x, z) => radOf(x, z) - (R + 0.5);
    // hex heights, blended into ground; beyond the glen the hills run on and rise
    const th = new Float32Array(W * W);
    CELLS.forEach(([q, r]) => { const k = I(q, r); th[k] = 0.02 + P.e[k] * FHSC + (hash(q, r, P.seed) % 9) / 120; });
    const thAt = (qq, rr) => { if (inB(qq, rr)) return th[I(qq, rr)]; const d = Math.max(Math.abs(qq), Math.abs(rr), Math.abs(qq + rr)), k = R / d; const [a, b] = fcube(qq * k, rr * k); return inB(a, b) ? Math.max(0, th[I(a, b)]) : 0; };
    const HB = [[0, 0], ...DIRS, [2, -1], [1, 1], [-1, 2], [-2, 1], [-1, -1], [1, -2], [2, 0], [0, 2], [-2, 2], [-2, 0], [0, -2], [2, -2]];
    const heightRaw = (x, z) => {
      const [fq, fr] = ftoFrac(x, z), rad = Math.max(Math.abs(fq), Math.abs(fr), Math.abs(fq + fr));
      // the hexes' heights are read through a slow warp and blended wide, so the ground keeps their shape but not their outlines
      const wa = P.arch === 'glen' ? 0.8 * fss(0.7, 2.6, flen(x, z)) : 0.8, wx = x + (fvn(x * 0.42, z * 0.42, sd + 101) - 0.5) * wa, wz = z + (fvn(x * 0.42 + 5.3, z * 0.42, sd + 102) - 0.5) * wa, [q, r] = fcube(...ftoFrac(wx, wz));
      let ws = 0, hs = 0;
      for (const [dq, dr] of HB) { const [cx, cz] = fhx(q + dq, r + dr), w = Math.max(0, 1.5 - flen(wx - cx, wz - cz) / (FS * FSQ3)), w2 = w * w; ws += w2; hs += w2 * thAt(q + dq, r + dr); }
      let h = ws ? hs / ws : 0;
      const out = (rad - (R + 0.5)) * FS * 1.5;
      if (out > 0) h += Math.min(out, 9) * 0.2 + Math.max(0, out - 9) * 0.06 + (fvn(x / 4, z / 4, sd + 7) - 0.3) * Math.min(1, out / 3) * 1.6;
      return h;
    };
    const h = new Float32Array(N), base = new Float32Array(N);
    for (let iz = 0; iz < GN; iz++) { if (iz % 40 === 39) yield { stage: 'tick' }; for (let ix = 0; ix < GN; ix++) base[iz * GN + ix] = heightRaw(AX[ix], AX[iz]); }
    yield { stage: 'ground', GN, AX, h: base };
    // the intended rivers as lines through their hex centres; distance from each point of ground to them
    const lineD = new Float32Array(N).fill(99);
    // a course through hex centres, corners cut, then set wandering a little either side
    const wander = (L, amp, salt) => {
      let P2 = L.map(c => fhx(...c));
      for (let it = 0; it < 3; it++) { if (P2.length < 3) break; const o = [P2[0]]; for (let i = 0; i < P2.length - 1; i++) { const [ax, az] = P2[i], [bx, bz] = P2[i + 1]; o.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); } o.push(P2[P2.length - 1]); P2 = o; }
      const pts = []; let sAcc = 0;
      for (let i = 0; i < P2.length - 1; i++) { const [ax, az] = P2[i], [bx, bz] = P2[i + 1], l = flen(bx - ax, bz - az) || 1e-6, n = Math.max(1, Math.ceil(l / 0.08)), nx = -(bz - az) / l, nz = (bx - ax) / l;
        for (let j = 0; j < n; j++) { const u = j / n, sAt = sAcc + l * u, pin = Math.min(1, sAt / 0.6), o = ((fvn(sAt * 0.7, salt, sd + 91) - 0.5) * 2 + (fvn(sAt * 2.1, salt + 3, sd + 92) - 0.5) * 0.8) * amp * pin; pts.push([ax + (bx - ax) * u + nx * o, az + (bz - az) * u + nz * o]); }
        sAcc += l; }
      if (P2.length) pts.push(P2[P2.length - 1]); return pts;
    };
    const easeLine = (L, salt) => {
      let P2 = L.map(c => fhx(...c));
      for (let it = 0; it < 3; it++) { if (P2.length < 3) break; const o = [P2[0]]; for (let i = 0; i < P2.length - 1; i++) { const [ax, az] = P2[i], [bx, bz] = P2[i + 1]; o.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); } o.push(P2[P2.length - 1]); P2 = o; }
      let pts = []; for (let i = 0; i < P2.length - 1; i++) { const [ax, az] = P2[i], [bx, bz] = P2[i + 1], l = flen(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.1)); for (let j = 0; j < n; j++) pts.push([ax + (bx - ax) * j / n, az + (bz - az) * j / n]); }
      if (P2.length) pts.push(P2[P2.length - 1]);
      for (let it = 0; it < 3; it++) { const X = pts.map(p => p[0]), Z = pts.map(p => p[1]); pts = pts.map((p, i) => { if (i < 2 || i > pts.length - 3) return p; let sx = 0, sz = 0, n = 0; for (let j = i - 8; j <= i + 8; j++) if (j >= 0 && j < pts.length) { sx += X[j]; sz += Z[j]; n++; } return [sx / n, sz / n]; }); }
      let sAcc = 0; return pts.map((p, i) => {
        if (i) sAcc += flen(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = flen(b[0] - a[0], b[1] - a[1]) || 1, hold = P.arch === 'glen' ? fss(0.4, 1.4, flen(p[0], p[1])) : 1;
        const o = (fvn(sAcc * 0.32, salt, sd + 95) - 0.5) * 0.6 * hold * Math.min(1, sAcc / 1.5);
        return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o];
      });
    };
    const linePts = P.lines.map(L => { const pts = []; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = fhx(...L[i]), [bx, bz] = fhx(...L[i + 1]); for (let j = 0; j < 8; j++) pts.push([ax + (bx - ax) * j / 8, az + (bz - az) * j / 8]); } if (L.length) pts.push(fhx(...L[L.length - 1])); return pts; });
    const lineFl = new Float32Array(N).fill(-9);
    linePts.forEach(pts => {
      // the valley floor along the line: never rising downstream
      const fl = pts.map(([px, pz]) => heightRaw(px, pz)); for (let i = 1; i < fl.length; i++) fl[i] = Math.min(fl[i], fl[i - 1] - 0.002);
      pts.forEach(([px, pz], i) => box(px, pz, 3.2, (k, x, z) => { const d = flen(x - px, z - pz); if (d < lineD[k]) { lineD[k] = d; lineFl[k] = fl[i]; } }));
    });
    const burnD = new Float32Array(N).fill(99);
    (P.burns || []).forEach((L, i) => wander(L, 0.55, 41 + i * 7).forEach(([px, pz]) => box(px, pz, 0.7, (k, x, z) => { const d = flen(x - px, z - pz); if (d < burnD[k]) burnD[k] = d; })));
    for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) {
      const k = iz * GN + ix, x = AX[ix], z = AX[iz];
      let v = base[k];
      // crags beyond the glen: steep ground breaks into bands with steps between
      if (ix > 0 && iz > 0 && ix < GN - 1 && iz < GN - 1) {
        const gx = (base[k + 1] - base[k - 1]) / (AX[ix + 1] - AX[ix - 1]), gz = (base[k + GN] - base[k - GN]) / (AX[iz + 1] - AX[iz - 1]);
        const str = fss(0.45, 1.2, flen(gx, gz)) * 0.6 * fss(1.5, 3.2, lineD[k]) * fss(0, 1.5, outOf(x, z) - 0.1);
        if (str > 0) { const B = FHSC / 5, f0 = (v - 0.02) / B, n = Math.floor(f0), f = f0 - n, t2 = Math.abs(2 * f - 1), g = 0.5 + 0.5 * (2 * f - 1 < 0 ? -1 : 1) * t2 * t2; v = 0.02 + B * (n + f + (g - f) * str); }
      }
      // small relief everywhere, gentler on the glen floor near the river
      const fl0 = 0.3 + 0.7 * fss(0.3, 1.6, lineD[k]);
      v += fss(0, 3, outOf(x, z)) * (fvn(x * 0.55, z * 0.55, sd + 79) - 0.5) * 0.5 + fl0 * ((fvn(x * 0.9, z * 0.9, sd + 80) - 0.5) * 0.09 + (fvn(x * 1.9, z * 1.9, sd + 81) - 0.5) * 0.075 + (fvn(x * 3.3 + 7.7, z * 3.3, sd + 83) - 0.5) * 0.04 + (fvn(x * 4.1, z * 4.1, sd + 82) - 0.5) * 0.02);
      // the river's line is a little lower than its banks, and the burns' lines score the hillside
      if (lineD[k] < 1.5) { const u = 1 - lineD[k] / 1.5; v -= 0.1 * u * u; }
      // in the glen the ground dips where the old bridge stands, so the river passes under it
      if (P.arch === 'glen' && lineD[k] < 0.6) { const dc = flen(x, z), u = 1 - lineD[k] / 0.6; v -= 0.14 * u * u * (1 - fss(1.0, 2.4, dc)); }
      // and the glen narrows there: rock rises either side of the water, where an old bridge would be built
      if (P.arch === 'glen' && lineD[k] < 1.8) { const dc = flen(x, z), d = lineD[k]; v += 0.2 * fss(0.35, 0.75, d) * (1 - fss(1.1, 1.8, d)) * (1 - fss(1.2, 2.6, dc)); }
      if (burnD[k] < 0.5) { const u = 1 - burnD[k] / 0.5; v -= 0.035 * u * u; }
      h[k] = v;
    }
    yield { stage: 'tick' };
    // bogs: intended marsh hexes sit in shallow hollows
    for (const [q, r] of CELLS) {
      if (!P.marsh.has(q + ',' + r)) continue;
      const h0 = hash(q, r, P.seed); if (P.arch === 'moss' && h0 % 7 > 1) continue;
      const [hx0, hz0] = fhx(q, r), jit = P.arch === 'moss' ? 0.9 : 0, cx = hx0 + ((h0 >> 4) % 100 / 50 - 1) * jit, cz = hz0 + ((h0 >> 11) % 100 / 50 - 1) * jit, r0 = (P.arch !== 'glen' ? 0.34 : 0.24) + (h0 % 7) / (P.arch !== 'glen' ? 22 : 60);
      if (lineD[Math.round(faxF(cz)) * GN + Math.round(faxF(cx))] < 1.2) continue;
      box(cx, cz, r0 * 1.8 + 0.3, (k, x, z) => { const d = flen(x - cx, z - cz), R2 = r0 * (1 + 0.9 * (fvn(x * 1.4 + 11, z * 1.4, sd + 47) - 0.5)) * (1 + 0.45 * (fvn(x * 3.5, z * 3.5, sd + 48) - 0.5)); h[k] -= (0.08 + 0.05 * fvn(x * 2.5, z * 2.5, sd + 49)) * (1 - fss(R2 * 0.55, R2 + 0.12, d)); });
    }
    // each river's valley runs on beyond the glen at both ends, winding: down off the map below, up into the hills above
    const valley = (q, r, sign, salt) => {
      const [cx, cz] = fhx(q, r), l = flen(cx, cz) || 1, ux = cx / l, uz = cz / l, vx = -uz, vz = ux, v0 = h[Math.round(faxF(cz)) * GN + Math.round(faxF(cx))];
      let last = null;
      for (let s = -0.6; s < 40; s += 0.15) {
        const o = (fvn(s * 0.22, salt, sd + 93) - 0.5) * 3.2 * Math.min(1, Math.max(0, s) / 4), px = cx + ux * s + vx * o, pz = cz + uz * s + vz * o, lv = v0 + sign * 0.022 * Math.max(0, s);
        if (Math.abs(px) > FEXT - 0.3 || Math.abs(pz) > FEXT - 0.3) break; last = [px, pz];
        box(px, pz, 2.4, (k, x, z) => { const d = flen(x - px, z - pz), tgt = lv + 0.16 * Math.max(0, d - 0.4) * Math.max(0, d - 0.4) * 2, w = 1 - fss(1.2, 2.4, d); if (tgt < h[k]) h[k] += (tgt - h[k]) * w; });
      }
      return last;
    };
    const riverIn = [];
    P.lines.forEach((L, i) => {
      if (L.length < 2) return;
      valley(...L[L.length - 1], -1, 3 + i);
      const [q, r] = L[0]; if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) >= R) { const far = valley(q, r, 1, 9 + i); if (far) riverIn.push(far); }
    });
    const area = new Float32Array(N);
    for (let k = 0; k < N; k++) { const ix = ixOf(k), iz = izOf(k); area[k] = ((AX[Math.min(GN - 1, ix + 1)] - AX[Math.max(0, ix - 1)]) / 2) * ((AX[Math.min(GN - 1, iz + 1)] - AX[Math.max(0, iz - 1)]) / 2); }
    const sink = new Uint8Array(N), inflow = new Float32Array(N);
    yield { stage: 'valleys', GN, AX, h };
    // a river that enters at the glen's edge brings the water of the land beyond it
    riverIn.forEach(([x, z]) => { inflow[Math.round(faxF(z)) * GN + Math.round(faxF(x))] += 90 * RAINM; });
    // beyond the watershed, a couple of hexes past the glen's edge, rain runs off into the next glens
    const outLv = new Float32Array(N);
    const rainW = new Float32Array(N);
    for (let k = 0; k < N; k++) { const ix = ixOf(k), iz = izOf(k); if (ix === 0 || iz === 0 || ix === GN - 1 || iz === GN - 1) sink[k] = 1; rainW[k] = 1 - fss(1.6, 2.6, outOf(AX[ix], AX[iz])); }
    yield { stage: 'tick' };
    // routing: fill every hollow to its spill point (priority flood), who drains to whom, how much passes
    const Q0 = 3, CW = 0.05, CD = 0.0065, QC = 2.5;
    const F = new Float32Array(N), par = new Int32Array(N), ord = new Int32Array(N), fdone = new Uint8Array(N), hk = new Int32Array(N), hv = new Float32Array(N);
    const rec = new Int32Array(N), acc = new Float32Array(N), slope = new Float32Array(N), wts = new Float32Array(8), nbk = new Int32Array(8);
    // each point's eight neighbours and how far each is, worked out once
    const NBI = new Int32Array(N * 8).fill(-1), NBD = new Float64Array(N * 8), NBW = new Float64Array(N * 8);
    for (let k = 0; k < N; k++) { const ix = ixOf(k), iz = izOf(k); for (let j = 0; j < 8; j++) { const [dx, dz] = NB[j], nx = ix + dx, nz = iz + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue; const n = nz * GN + nx; NBI[k * 8 + j] = n; NBD[k * 8 + j] = dist(k, n); NBW[k * 8 + j] = dx && dz ? 0.354 : 0.5; } }
    const flood = () => {
      let hn = 0, no = 0; fdone.fill(0); par.fill(-1);
      const push = (k, v) => { let i = hn++; while (i > 0) { const pa = (i - 1) >> 1; if (hv[pa] < v || (hv[pa] === v && hk[pa] < k)) break; hk[i] = hk[pa]; hv[i] = hv[pa]; i = pa; } hk[i] = k; hv[i] = v; };
      const pop = () => { const k = hk[0], lk = hk[--hn], lv = hv[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && (hv[c + 1] < hv[c] || (hv[c + 1] === hv[c] && hk[c + 1] < hk[c]))) c++; if (hv[c] > lv || (hv[c] === lv && hk[c] > lk)) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = lk; hv[i] = lv; return k; };
      for (let k = 0; k < N; k++) if (sink[k]) { F[k] = h[k]; fdone[k] = 1; push(k, F[k]); }
      while (hn) { const c = pop(); ord[no++] = c; const b8 = c * 8; for (let j = 0; j < 8; j++) { const n = NBI[b8 + j]; if (n < 0 || fdone[n]) continue; fdone[n] = 1; F[n] = Math.max(h[n], F[c] + 1e-5); par[n] = c; push(n, F[n]); } }
      for (let k = 0; k < N; k++) {
        rec[k] = -1; slope[k] = 0; if (sink[k]) continue;
        if (F[k] - h[k] > 1e-4) { rec[k] = par[k]; continue; }
        let best = -1, bs = 0; const b8 = k * 8;
        for (let j = 0; j < 8; j++) { const n = NBI[b8 + j]; if (n < 0 || F[n] >= F[k]) continue; const sl = (F[k] - F[n]) / NBD[b8 + j]; if (sl > bs) { bs = sl; best = n; } }
        rec[k] = best >= 0 ? best : par[k]; slope[k] = bs;
      }
      for (let k = 0; k < N; k++) acc[k] = area[k] * RAIN * rainW[k] + inflow[k];
      // thin sheet flow spreads over every lower neighbour; once gathered into a channel it keeps to one path
      for (let i = N - 1; i >= 0; i--) {
        const k = ord[i]; if (sink[k]) continue; const a = acc[k];
        if (a > QC || F[k] - h[k] > 1e-4) { if (rec[k] >= 0) acc[rec[k]] += a; continue; }
        let sw = 0, nn = 0; const b8 = k * 8;
        for (let j = 0; j < 8; j++) { const n = NBI[b8 + j]; if (n < 0 || F[n] >= F[k]) continue; const w = (F[k] - F[n]) / NBD[b8 + j] * NBW[b8 + j]; wts[nn] = w; nbk[nn++] = n; sw += w; }
        if (!sw) { if (rec[k] >= 0) acc[rec[k]] += a; continue; }
        for (let j = 0; j < nn; j++) acc[nbk[j]] += a * wts[j] / sw;
      }
    };
    yield { stage: 'tick' };
    // erosion: running water wears the ground (stream power on gathered flow), the cut eased into the ground round it
    const NI = 24, KE = 0.22 / NI;
    {
      const h0 = h.slice(), Ic = new Float32Array(N), Is = new Float32Array(N), T = new Float32Array(N), cap = new Float32Array(N);
      for (let k = 0; k < N; k++) { const x = AX[ixOf(k)], z = AX[izOf(k)]; cap[k] = 0.14 + 0.22 * fss(0, 3, outOf(x, z)); }
      yield { stage: 'tick' };
      for (let it = 0; it < NI; it++) {
        flood();
        yield { stage: 'tick' };
        for (let k = 0; k < N; k++) {
          const r = rec[k]; if (r < 0 || F[k] - h[k] > 1e-4) continue;
          const dh = h[k] - h[r], ex = acc[k] - Q0; if (dh <= 0 || ex <= 0) continue;
          let dr = 0; for (let j = 0; j < 8; j++) if (NBI[k * 8 + j] === r) { dr = NBD[k * 8 + j]; break; } if (!dr) dr = dist(k, r);
          Ic[k] = Math.min(cap[k], Ic[k] + Math.min(KE * Math.sqrt(ex) * (dh / dr), 0.4 * dh));
        }
        Is.set(Ic);
        for (let pass = 0; pass < 2; pass++) { T.set(Is); for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) { const k = iz * GN + ix; Is[k] = (4 * T[k] + 2 * (T[k - 1] + T[k + 1] + T[k - GN] + T[k + GN]) + T[k - GN - 1] + T[k - GN + 1] + T[k + GN - 1] + T[k + GN + 1]) / 16; } }
        for (let k = 0; k < N; k++) h[k] = h0[k] - Is[k];
        yield { stage: 'erosion', it, NI, GN, AX, h };
      }
    }
    flood();
    // inside the glen a hollow silts up flat unless it lies in a bog or a loch; slight ones everywhere silt up
    const hexOf = new Int32Array(N).fill(-1);
    for (let k = 0; k < N; k++) { const x = AX[ixOf(k)], z = AX[izOf(k)], [q, r] = fcube(...ftoFrac(x, z)); if (inB(q, r)) hexOf[k] = I(q, r); }
    {
      const seen = new Uint8Array(N);
      for (let k0 = 0; k0 < N; k0++) {
        if (seen[k0] || F[k0] - h[k0] <= 1e-4) continue;
        const comp = [k0]; seen[k0] = 1; let dp = 0, deep = k0;
        for (let i = 0; i < comp.length; i++) { const c = comp[i]; if (F[c] - h[c] > dp) { dp = F[c] - h[c]; deep = c; } for (const [dx, dz] of NB) { const nx = ixOf(c) + dx, nz = izOf(c) + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue; const n = nz * GN + nx; if (!seen[n] && F[n] - h[n] > 1e-4) { seen[n] = 1; comp.push(n); } } }
        const hk0 = hexOf[deep], inGlen = hk0 >= 0 && outOf(AX[ixOf(deep)], AX[izOf(deep)]) < 0, key = hk0 >= 0 ? ((hk0 % W) - R) + ',' + (((hk0 / W) | 0) - R) : '';
        const keeps = !inGlen || P.marsh.has(key) || P.loch.has(key);
        if (dp < 0.012 || comp.length < 3 || !keeps) comp.forEach(c => { h[c] = F[c]; });
      }
    }
    flood();
    yield { stage: 'silt', GN, AX, h };
    // standing water: each hollow fills until evaporation off its surface matches what drains in
    const EV = 0.7 * 2.5, lake = new Int32Array(N).fill(-1), lakes = [], lv = new Float32Array(N).fill(-9);
    {
      const seen = new Uint8Array(N);
      for (let k0 = 0; k0 < N; k0++) {
        if (seen[k0] || F[k0] - h[k0] <= 1e-4) continue;
        const comp = [k0]; seen[k0] = 1;
        for (let i = 0; i < comp.length; i++) { const c = comp[i]; for (const [dx, dz] of NB) { const nx = ixOf(c) + dx, nz = izOf(c) + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue; const n = nz * GN + nx; if (!seen[n] && F[n] - h[n] > 1e-4) { seen[n] = 1; comp.push(n); } } }
        const inC = new Set(comp); let out = -1, ar = 0;
        comp.forEach(c => { ar += area[c]; if (rec[c] >= 0 && !inC.has(rec[c]) && (out < 0 || acc[c] > acc[out])) out = c; });
        if (out < 0) continue;
        const supply = acc[out]; let level = F[out], full = true;
        if (supply < EV * ar) {
          full = false; const srt = comp.slice().sort((a, b) => h[a] - h[b] || a - b); let a2 = 0; level = h[srt[0]];
          for (const c of srt) { a2 += area[c]; level = h[c]; if (a2 * EV >= supply) break; }
          for (let c = rec[out], i = 0; c >= 0 && i < N; c = rec[c], i++) acc[c] = Math.max(0, acc[c] - supply);
        }
        let cells = comp.filter(c => h[c] < level);
        if (!full && cells.length < 4) { const srt = comp.slice().sort((a, b) => h[a] - h[b] || a - b); if (srt.length >= 2) { level = h[srt[Math.min(srt.length - 1, 4)]]; cells = comp.filter(c => h[c] < level); } }
        if (!cells.length) continue;
        const li = lakes.length; lakes.push({ cells, lv: level, full, out, area: ar }); cells.forEach(c => { lake[c] = li; lv[c] = level; });
      }
    }
    yield { stage: 'lakes', GN, AX, h, lake, lv };
    // running water: what doesn't soak in runs off; width ~ Q^0.5, depth ~ Q^0.375 / S^0.25, never above its lower bank
    const Hs = (x, z) => { const u = Math.min(GN - 1.001, Math.max(0, faxF(x))), w = Math.min(GN - 1.001, Math.max(0, faxF(z))), x0 = Math.floor(u), z0 = Math.floor(w), fx = u - x0, fz = w - z0, i = z0 * GN + x0; return h[i] * (1 - fx) * (1 - fz) + h[i + 1] * fx * (1 - fz) + h[i + GN] * (1 - fx) * fz + h[i + GN + 1] * fx * fz; };
    const Wl = new Float32Array(N).fill(-9), dep = new Float32Array(N), half = new Float32Array(N), foam = new Float32Array(N), q = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      if (lake[k] >= 0) { Wl[k] = lv[k]; dep[k] = lv[k] - h[k]; continue; }
      const qq = Math.max(0, acc[k] - Q0); q[k] = qq; if (!qq || rec[k] < 0) continue;
      const d = CD * fq375(qq) / fs25(Math.max(0.02, slope[k])); if (d < 0.004) continue;
      const hw = CW * Math.sqrt(qq) * 0.5, r = rec[k], l = dist(k, r) || 1, tx = (AX[ixOf(r)] - AX[ixOf(k)]) / l, tz = (AX[izOf(r)] - AX[izOf(k)]) / l, x = AX[ixOf(k)], z = AX[izOf(k)];
      const bank = Math.min(Hs(x - tz * (hw + 0.06), z + tx * (hw + 0.06)), Hs(x + tz * (hw + 0.06), z - tx * (hw + 0.06)));
      dep[k] = Math.max(0.004, Math.min(d, bank - 0.002 - h[k])); half[k] = hw; Wl[k] = h[k] + dep[k];
      foam[k] = fss(0.12, 0.4, slope[k]) * fss(0.2, 2.5, qq);
    }
    // downstream first: water never stands lower upstream than the water it runs into
    for (let i = 0; i < N; i++) { const k = ord[i]; if (Wl[k] <= -9 || lake[k] >= 0) continue; const r = rec[k]; if (r >= 0 && Wl[r] > -9 && Wl[r] > Wl[k]) { Wl[k] = Wl[r]; dep[k] = Wl[k] - h[k]; } }
    return { GN, AX, N, h, W: Wl, lake, lakes, lv, q, half, dep, rec, slope, foam, acc, ord, hexOf, area };
  }
  function genMap(seed, n) { const it = genMapG(seed, n); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
  function* genMapG(seed, n) {
    if (!SEAT_CAMPS[n]) n = 2;
    // which glen: chosen by the seed so every player in a match gets the same one (RF_ARCH overrides, for testing)
    const ARCH = (typeof globalThis !== 'undefined' && globalThis.RF_ARCH) || ['glen', 'loch', 'pass', 'two', 'moss'][hash(seed, 'arch') % 5];
    const key = seed + ':' + n + ':' + ARCH;
    if (mapCache[key]) return mapCache[key];
    const r = rng(hash(seed, 'highland'));
    const t = new Array(W * W).fill(-1);
    CELLS.forEach(([q, rr]) => { t[I(q, rr)] = GRASS; });
    const get = (q, rr) => t[I(q, rr)];
    const nearCamp = (a, b, d) => CAMPS.some(([x, y]) => hd(a, b, x, y) <= d);
    const nb = (q, rr) => DIRS.map(([a, b]) => [q + a, rr + b]).filter(([a, b]) => inB(a, b));
    const lat = (ix, iy, k) => (hash(seed, k, ix, iy) % 10000) / 10000;
    const sm = f => f * f * (3 - 2 * f);
    const vn = (x, y, k) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0), a = lat(x0, y0, k), b = lat(x0 + 1, y0, k), c = lat(x0, y0 + 1, k), d = lat(x0 + 1, y0 + 1, k); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
    const XY = (q, rr) => [q + rr / 2, rr * 0.8660254];
    // height: broad swells, a ridge line, finer knolls
    const e = new Array(W * W).fill(0);
    CELLS.forEach(([q, rr]) => {
      const [x, y] = XY(q, rr), ridge = 1 - Math.abs(2 * vn(x / 5.5 + 7, y / 5.5 + 3, 'rg') - 1);
      e[I(q, rr)] = vn(x / 7, y / 7, 'b1') * 0.5 + vn(x / 3.2, y / 3.2, 'b2') * 0.22 + vn(x / 1.7, y / 1.7, 'b3') * 0.08 + ridge * ridge * 0.42;
    });
    let lo = 1e9, hi = -1e9; CELLS.forEach(([q, rr]) => { const v = e[I(q, rr)]; if (v < lo) lo = v; if (v > hi) hi = v; });
    CELLS.forEach(([q, rr]) => { e[I(q, rr)] = (e[I(q, rr)] - lo) / Math.max(1e-6, hi - lo); });
    // PROTOTYPE glen shapes: a large landform under the same noise; water then finds its own way across it
    const ss = (a, b, x) => { const t2 = Math.min(1, Math.max(0, (x - a) / (b - a))); return t2 * t2 * (3 - 2 * t2); };
    const midXY = c => XY((DIRS[((c % 6) + 6) % 6][0] + DIRS[(c + 1) % 6][0]) * 5, (DIRS[((c % 6) + 6) % 6][1] + DIRS[(c + 1) % 6][1]) * 5);
    const kA = hash(seed, 'arch') % 6;
    if (ARCH !== 'glen') {
      const [mx, my] = midXY(kA), ul = Math.hypot(mx, my), ux = mx / ul, uy = my / ul, vx = -uy, vy = ux;
      const seg = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t2 = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return [Math.hypot(px - ax - t2 * dx, py - ay - t2 * dy), t2]; };
      CELLS.forEach(([q, rr]) => {
        const k = I(q, rr), [x0, y0] = XY(q, rr), x = x0 + 1.8 * (vn(x0 * 0.11 + 3.1, y0 * 0.11, 'wx') - 0.5), y = y0 + 1.8 * (vn(x0 * 0.11, y0 * 0.11 + 5.3, 'wy') - 0.5), a = x * ux + y * uy, b = x * vx + y * vy, n0 = e[k] - 0.5;
        let v;
        if (ARCH === 'loch') {
          // a glacial trough: U-shaped, falling from the head (a < 0) to the foot (a > 0), overdeepened into a basin
          // below a rock sill near the foot, so the water ponds into a long loch; a knoll at the loch head
          const side = 1 - Math.exp(-((b / 2.7) ** 2));
          const floor = 0.3 - 0.22 * (a + 10) / 20 - 0.34 * ss(0.1, 1.7, a) * (1 - ss(6.3, 7.5, a)) * Math.exp(-((b / 1.9) ** 2)) + 0.06 * Math.exp(-(a * a + b * b) / 1.4);
          v = floor + 0.6 * side + 0.2 * ss(4.5, 9, Math.abs(b)) + n0 * (0.1 + 0.12 * side);
        } else if (ARCH === 'pass') {
          // a mountain block along the axis with one col through its middle; low ground all round it
          const ridge = Math.exp(-((b / 2.1) ** 2)) * (1 - ss(5.2, 7.8, Math.abs(a))) * (1 - 0.62 * Math.exp(-((a / 1.3) ** 2)));
          v = 0.14 + 0.95 * ridge + n0 * 0.22 + 0.06 * ss(7, 10, Math.hypot(x, y));
        } else if (ARCH === 'two') {
          // two glens side by side, each falling to its own edge, with high ground between them
          const [d1, t1] = seg(x, y, midXY(kA), midXY(kA + 2)), [d2, t2] = seg(x, y, midXY(kA + 3), midXY(kA + 5));
          const g1 = Math.exp(-((d1 / 2.4) ** 2)), g2 = Math.exp(-((d2 / 2.4) ** 2));
          v = Math.min(0.72 - g1 * (0.72 - (0.32 - 0.24 * t1)), 0.72 - g2 * (0.72 - (0.32 - 0.24 * t2))) + n0 * 0.2;
        } else if (ARCH === 'moss') {
          // a wide shallow basin, badly drained, with one low notch out toward an edge
          const notch = Math.exp(-((b / 1.8) ** 2)) * ss(0, 5, a);
          v = 0.16 - 0.012 * a + 0.42 * ss(4.5, 9.5, Math.hypot(x, y)) * (1 - notch) - 0.1 * notch * ss(2, 10, a) + n0 * 0.07 + 0.05 * Math.exp(-(x * x + y * y) / 1.3);
        }
        e[k] = v;
      });
      let lo2 = 1e9, hi2 = -1e9; CELLS.forEach(([q, rr]) => { const v = e[I(q, rr)]; if (v < lo2) lo2 = v; if (v > hi2) hi2 = v; });
      CELLS.forEach(([q, rr]) => { e[I(q, rr)] = (e[I(q, rr)] - lo2) / Math.max(1e-6, hi2 - lo2); });
      // camps sit on a levelled platform cut into whatever slope they are on (not a pit: a pit would fill with water)
      CAMPS.forEach(([cq, cr]) => { const ce = e[I(cq, cr)]; CELLS.forEach(([q, rr]) => { const d = hd(q, rr, cq, cr); if (d <= 2) e[I(q, rr)] = ce + [0.06, 0.05, 0][d] + (e[I(q, rr)] - ce) * [0, 0.2, 0.7][d]; }); });
    }
    // cheapest way through weighted cells
    const route = (from, isEnd, weight) => {
      const dist = new Array(W * W).fill(1e9), prev = new Array(W * W).fill(-1), done = new Array(W * W).fill(false);
      dist[I(from[0], from[1])] = 0;
      for (;;) {
        let k = -1, bd = 1e9;
        for (const [q, rr] of CELLS) { const kk = I(q, rr); if (!done[kk] && dist[kk] < bd) { bd = dist[kk]; k = kk; } }
        if (k < 0) return null;
        done[k] = true;
        const q = (k % W) - R, rr = ((k / W) | 0) - R;
        if (isEnd(q, rr)) { const out = []; let c = k; while (c >= 0) { out.unshift([(c % W) - R, ((c / W) | 0) - R]); c = prev[c]; } return out; }
        for (const [a, b] of nb(q, rr)) { const w = weight(a, b); if (w >= 1e8) continue; const kk = I(a, b), nd = dist[k] + w; if (nd < dist[kk]) { dist[kk] = nd; prev[kk] = k; } }
      }
    };
    // main river: two arms from the centre to opposite edges, between the camps, following low ground with a meander
    const k0 = r() % 3, used = new Set(['0,0']);
    const arm = side => {
      const c = (k0 + side * 3) % 6, ex = (DIRS[c][0] + DIRS[(c + 1) % 6][0]) * 5, ey = (DIRS[c][1] + DIRS[(c + 1) % 6][1]) * 5;
      return route([0, 0], (q, rr) => hd(q, rr, 0, 0) === R && hd(q, rr, ex, ey) <= 3, (q, rr) => {
        if (used.has(q + ',' + rr) || nearCamp(q, rr, 2)) return 1e9;
        const [x, y] = XY(q, rr);
        return 1 + e[I(q, rr)] * 14 + vn(x / 2.2, y / 2.2, 'mz' + side) * 7 + hd(q, rr, ex, ey) * 0.25;
      });
    };
    let armA = [], armB = [], path = [], rivB = [], lochSet = null, hBurns = [], outlets = [], flow = null, deltaCells = new Set();
    const fordAlong = A => { for (let i2 = 2 + r() % 2; i2 < A.length; i2 += 3 + r() % 2) if (t[I(A[i2][0], A[i2][1])] === RIVER && !(lochSet && [A[i2], ...nb(A[i2][0], A[i2][1])].some(([a, b]) => lochSet.has(a + ',' + b))) && !nearCamp(A[i2][0], A[i2][1], 2)) t[I(A[i2][0], A[i2][1])] = FORD; };
    if (ARCH === 'glen') {
      armA = arm(0) || []; armA.forEach(([q, rr]) => used.add(q + ',' + rr));
      armB = arm(1) || [];
      path = [...armA, ...armB.slice(1)];
      path.forEach(([q, rr]) => { t[I(q, rr)] = RIVER; });
      t[I(0, 0)] = BRIDGE;
      [armA, armB].forEach(fordAlong);
    } else {
      // fill: every hollow fills to the lowest point of its rim (priority flood from the map's edge, where water leaves)
      const N = W * W, F = e.slice(), done = new Uint8Array(N), open = [];
      const rim = CELLS.filter(([q, rr]) => hd(q, rr, 0, 0) === R && !nearCamp(q, rr, 2)).sort((p1, p2) => e[I(...p1)] - e[I(...p2)]);
      outlets = [rim[0]]; if (ARCH === 'two' || ARCH === 'pass') { const o2 = rim.find(c => hd(...c, ...rim[0]) >= 9); if (o2) outlets.push(o2); }
      outlets.forEach(([q, rr]) => { open.push([q, rr]); done[I(q, rr)] = 1; });
      while (open.length) {
        let bi = 0; for (let i3 = 1; i3 < open.length; i3++) if (F[I(...open[i3])] < F[I(...open[bi])]) bi = i3;
        const [q, rr] = open.splice(bi, 1)[0];
        for (const [a, b] of nb(q, rr)) { const k = I(a, b); if (done[k]) continue; done[k] = 1; F[k] = Math.max(e[k], F[I(q, rr)] + 1e-4); open.push([a, b]); }
      }
      // flow: each hex drains to its lowest neighbour on the filled surface; count the hexes draining through each
      const down = new Int32Array(N).fill(-1), acc = new Float32Array(N);
      const isOut = new Set(outlets.map(c => I(...c)));
      CELLS.forEach(([q, rr]) => { const k = I(q, rr); acc[k] = 1; if (isOut.has(k)) return; let best = -1, bf = F[k]; for (const [a, b] of nb(q, rr)) { const kk = I(a, b); if (F[kk] < bf) { bf = F[kk]; best = kk; } } down[k] = best; });
      CELLS.map(([q, rr]) => I(q, rr)).sort((k1, k2) => F[k2] - F[k1]).forEach(k => { if (down[k] >= 0) acc[down[k]] += acc[k]; });
      const QR = k => [(k % W) - R, ((k / W) | 0) - R];
      // rivers: the main stem(s), followed up from the outlets that gather the most water
      const outs = outlets.map(c => I(...c));
      const nStems = ARCH === 'two' || ARCH === 'pass' ? 2 : 1, stems = [];
      for (const o of outs) {
        if (stems.length >= nStems) break;
        if (stems.some(st => hd(...QR(st[st.length - 1]), ...QR(o)) < 8)) continue;
        const stem = [o]; let c = o;
        for (;;) { let up = -1, ua = 0; CELLS.forEach(([q, rr]) => { const kk = I(q, rr); if (down[kk] === c && acc[kk] > ua) { ua = acc[kk]; up = kk; } }); if (up < 0 || ua < 10) break; stem.push(up); c = up; }
        stems.push(stem.reverse());
      }
      const onStem = new Set(stems.flat());
      // hollows: a small one a river runs through fills with its silt and becomes a flat it winds across;
      // a real basin stays a loch; a small one off the river is a boggy pool; one that would drown a camp silts up
      lochSet = new Set(); const lochs = [], seen = new Uint8Array(N);
      CELLS.forEach(([q0, r0]) => {
        const k0 = I(q0, r0); if (seen[k0] || F[k0] - e[k0] < 0.012) return;
        const comp = [k0]; seen[k0] = 1;
        for (let i3 = 0; i3 < comp.length; i3++) for (const [a, b] of nb(...QR(comp[i3]))) { const kk = I(a, b); if (!seen[kk] && F[kk] - e[kk] >= 0.012) { seen[kk] = 1; comp.push(kk); } }
        if (comp.some(k => nearCamp(...QR(k), 1))) { comp.forEach(k => { e[k] = F[k]; }); return; }
        if (comp.some(k => onStem.has(k)) && comp.length < 10) { comp.forEach(k => { e[k] = F[k] + 0.005; if (!onStem.has(k)) t[k] = hash(k, seed, 'flat') % 3 ? MARSH : GRASS; }); return; }
        if (Math.max(...comp.map(k => F[k] - e[k])) < 0.05) { comp.forEach(k => { t[k] = MARSH; }); return; }
        if (comp.length >= 5) { lochs.push(comp); comp.forEach(k => { t[k] = RIVER; lochSet.add(QR(k).join(',')); }); }
        else comp.forEach(k => { t[k] = MARSH; });
      });
      // a river builds a delta where it meets its loch: the mouth and the shallows beside it silt up into flats
      const deltaDone = new Set();
      deltaCells = new Set();
      stems.forEach(st => st.forEach((k, i3) => {
        if (i3 === 0 || !lochSet.has(QR(k).join(',')) || lochSet.has(QR(st[i3 - 1]).join(','))) return;
        const L = lochs.find(c => c.includes(k)); if (!L || L.length < 10 || deltaDone.has(L)) return;
        deltaDone.add(L);
        const flats = [k, ...nb(...QR(k)).map(c => I(...c)).filter(kk => L.includes(kk) && !onStem.has(kk)).sort((k1, k2) => (F[k1] - e[k1]) - (F[k2] - e[k2])).slice(0, 2)];
        flats.forEach(kk => { deltaCells.add(kk); lochSet.delete(QR(kk).join(',')); e[kk] = F[kk] + 0.006; if (!onStem.has(kk)) t[kk] = MARSH; L.splice(L.indexOf(kk), 1); });
      }));
      stems.forEach(st => st.forEach(k => { if (t[k] !== RIVER || !lochSet.has(QR(k).join(','))) t[k] = RIVER; }));
      armA = (stems[0] || []).map(QR); rivB = (stems[1] || []).map(QR);
      path = [...armA, ...rivB];
      [armA, rivB].forEach(A => {
        fordAlong(A);
        // one old bridge per river, where it is narrowest to the middle of the glen and clear of any loch
        const okB = ([q, rr]) => t[I(q, rr)] !== FORD && ![...lochSet].some(c => { const [a, b] = c.split(',').map(Number); return hd(q, rr, a, b) <= 2; }) && !deltaCells.has(I(q, rr)) && !nearCamp(q, rr, 2) && hd(q, rr, 0, 0) > 0;
        const bb = A.filter(okB).sort((p1, p2) => hd(p1[0], p1[1], 0, 0) - hd(p2[0], p2[1], 0, 0))[0];
        const bb2 = bb || A.filter(([q, rr]) => t[I(q, rr)] === RIVER && !lochSet.has(q + ',' + rr) && hd(q, rr, 0, 0) > 0).sort((p1, p2) => hd(p1[0], p1[1], 0, 0) - hd(p2[0], p2[1], 0, 0))[0];
        if (bb2) t[I(bb2[0], bb2[1])] = BRIDGE;
      });
      // burns: the smaller channels, from where they start gathering water down to the river, a loch or the edge
      CELLS.forEach(([q, rr]) => {
        const k = I(q, rr); if (acc[k] < 7 || onStem.has(k) || t[k] === RIVER || nearCamp(q, rr, 1)) return;
        if (CELLS.some(([a, b]) => { const kk = I(a, b); return down[kk] === k && acc[kk] >= 7; })) return;
        const course = [[q, rr]]; let c = down[k];
        const seep = k2 => ARCH === 'moss' && hd(...QR(k2), 0, 0) <= 6;
        if (seep(k)) return;
        while (c >= 0 && !onStem.has(c) && t[c] !== RIVER && !seep(c) && course.length < 14) { course.push(QR(c)); c = down[c]; }
        if (c >= 0) course.push(QR(c));
        const fall = course.slice(1).filter(([q2, r2], i3) => e[I(course[i3][0], course[i3][1])] - e[I(q2, r2)] > 0.004).length;
        if (course.length >= 3 && fall >= 0.7 * (course.length - 1)) hBurns.push(course);
      });
      hBurns.sort((c1, c2) => c2.length - c1.length); hBurns.length = Math.min(hBurns.length, 5);
      stems.forEach(st => {
        const head = []; let c = st[0];
        for (;;) { let up = -1, ua = 0; CELLS.forEach(([q, rr]) => { const kk = I(q, rr); if (down[kk] === c && acc[kk] > ua) { ua = acc[kk]; up = kk; } }); if (up < 0 || ua < 3 || nearCamp(...QR(up), 1)) break; head.push(QR(up)); c = up; }
        if (head.length >= 1) hBurns.unshift([...head.reverse(), QR(st[0])]);
      });
      flow = acc;
    }
    // burns: off the high ground by the steepest way down until they meet other water
    const burnCells = [], burns = [];
    const highs = CELLS.filter(([q, rr]) => get(q, rr) === GRASS && !nearCamp(q, rr, 3) && hd(q, rr, 0, 0) >= 4 && !path.some(([a, b]) => hd(a, b, q, rr) <= 3)).sort((p1, p2) => e[I(p2[0], p2[1])] - e[I(p1[0], p1[1])]);
    const nBurns = ARCH === 'glen' ? 3 + r() % 2 : 0, starts = [];
    for (const h of highs) { if (starts.length >= nBurns) break; if (starts.every(s2 => hd(s2[0], s2[1], h[0], h[1]) >= 5)) starts.push(h); }
    for (const [sq, sr] of starts) {
      const course = [[sq, sr]]; let [q, rr] = [sq, sr];
      for (let st = 0; st < 12; st++) {
        const opts = nb(q, rr).filter(([a, b]) => !course.some(([x, y]) => x === a && y === b) && !nearCamp(a, b, 1));
        if (!opts.length) break;
        opts.sort((p1, p2) => e[I(p1[0], p1[1])] - e[I(p2[0], p2[1])] || (p1[0] - p2[0]) || (p1[1] - p2[1]));
        [q, rr] = opts[0]; course.push([q, rr]);
        if ([RIVER, FORD, BRIDGE].includes(get(q, rr)) || hd(q, rr, 0, 0) === R) break;
      }
      const last = course[course.length - 1];
      if (![RIVER, FORD, BRIDGE].includes(get(last[0], last[1])) && hd(last[0], last[1], 0, 0) !== R) continue;
      course.forEach(([a, b]) => { if (get(a, b) === GRASS) { t[I(a, b)] = FORD; burnCells.push([a, b]); } });
      burns.push(course);
    }
    hBurns.forEach(course => { course.forEach(([a, b]) => { if (get(a, b) === GRASS || get(a, b) === MARSH) { t[I(a, b)] = FORD; burnCells.push([a, b]); } }); burns.push(course); });
    // water carves its valleys: land near water sinks, then slopes settle
    const dW = new Array(W * W).fill(99), qd = [];
    // the river cuts the glen; burns only score a gully down the hillside
    const isBurn = new Set(burnCells.map(([a, b]) => I(a, b)));
    CELLS.forEach(([q, rr]) => { if ([RIVER, FORD, BRIDGE].includes(get(q, rr)) && !isBurn.has(I(q, rr))) { dW[I(q, rr)] = 0; qd.push([q, rr]); } });
    for (let h2 = 0; h2 < qd.length; h2++) { const [q, rr] = qd[h2]; for (const [a, b] of nb(q, rr)) if (dW[I(a, b)] > dW[I(q, rr)] + 1) { dW[I(a, b)] = dW[I(q, rr)] + 1; qd.push([a, b]); } }
    const carve = ARCH === 'glen' ? [0, 0.38, 0.66, 0.86, 1] : [0.8, 0.9, 0.96, 1, 1];
    CELLS.forEach(([q, rr]) => { const k = I(q, rr); e[k] *= carve[Math.min(4, dW[k])]; });
    burnCells.forEach(([a, b]) => { e[I(a, b)] *= 0.8; nb(a, b).forEach(([c, d]) => { if (!isBurn.has(I(c, d))) e[I(c, d)] *= 0.95; }); });
    for (let pass = 0; pass < 3; pass++) {
      const e2 = e.slice();
      CELLS.forEach(([q, rr]) => { const k = I(q, rr); if (!dW[k]) return; const ns = nb(q, rr); let sum = 0; ns.forEach(([a, b]) => { sum += e[I(a, b)]; }); e2[k] = e[k] * 0.6 + (sum / ns.length) * 0.4; });
      CELLS.forEach(([q, rr]) => { e[I(q, rr)] = e2[I(q, rr)]; });
    }
    if (ARCH === 'glen') CAMPS.forEach(([cq, cr]) => CELLS.forEach(([q, rr]) => { const d = hd(q, rr, cq, cr); if (d <= 2) e[I(q, rr)] = Math.min(e[I(q, rr)], 0.12 + d * 0.07); }));
    if (ARCH === 'moss') CELLS.forEach(([q, rr]) => { const k = I(q, rr); if (t[k] === GRASS && hd(q, rr, 0, 0) <= 6 && !nearCamp(q, rr, 2) && (hash(q, rr, seed, 'bog') % 10) < 8) t[k] = MARSH; });
    if (ARCH !== 'glen' && [RIVER, FORD, BRIDGE, MARSH].includes(t[I(0, 0)])) t[I(0, 0)] = GRASS;
    // ---- the water decides: the lines above only shaped the ground; rain on that ground makes the rivers ----
    let fine = null;
    // per hex: extra march to wade it (wx), horse-only crossing of water too deep for foot (wh, the horse's extra), placed gravel bars (bar)
    const wx = new Int8Array(W * W), wh = new Int8Array(W * W), bar = new Uint8Array(W * W);
    {
      const intentLines = ARCH === 'glen' ? [(() => { const L = armA.slice().reverse().concat(armB.slice(1)); return L.length > 1 && e[I(...L[0])] < e[I(...L[L.length - 1])] ? L.reverse() : L; })()] : [armA, rivB].filter(L => L.length > 1);
      const marsh = new Set(CELLS.filter(([q, rr]) => t[I(q, rr)] === MARSH).map(c => c.join(','))), loch = new Set(lochSet || []);
      CELLS.forEach(([q, rr]) => { const k = I(q, rr); if ([RIVER, FORD, BRIDGE, MARSH].includes(t[k])) t[k] = GRASS; });
      yield { stage: 'hexes', e: e.slice(), t: t.slice(), lines: intentLines.map(L => L.map(c => c.slice())) };
      fine = yield* fineSimG({ e, seed, arch: ARCH, lines: intentLines, marsh, loch, burns, rain: (typeof globalThis !== 'undefined' && globalThis.RF_RAIN) || 1 });
      yield { stage: 'tick' };
      const { N: NF, W: Wl, lake, lakes, q: qf, acc: af, rec: rf, hexOf } = fine;
      const cnt = new Int32Array(W * W); for (let c = 0; c < NF; c++) if (hexOf[c] >= 0) cnt[hexOf[c]]++;
      // main stems: from where each intended river leaves the glen, up the biggest water at every fork
      const don = new Int32Array(NF).fill(-1); for (let c = 0; c < NF; c++) { const r2 = rf[c]; if (r2 >= 0 && Wl[c] > -9 && (don[r2] < 0 || af[c] > af[don[r2]])) don[r2] = c; }
      const stemCell = new Uint8Array(NF), stemsH = [];
      intentLines.forEach(L => {
        const [ox, oz] = fhx(...L[L.length - 1]); let st = -1;
        for (let c = 0; c < NF; c++) { if (Wl[c] <= -9 || lake[c] >= 0 || hexOf[c] < 0) continue; const x = FAX[c % FGN], z = FAX[(c / FGN) | 0]; if (flen(x - ox, z - oz) > 1.6) continue; if (st < 0 || af[c] > af[st]) st = c; }
        if (st < 0) return;
        const chain = []; let c = st, q0 = qf[st] || af[st];
        // down to the map's edge first, then up from the outlet
        const downC = []; for (let d = rf[st], i = 0; d >= 0 && i < 400 && hexOf[d] >= 0; d = rf[d], i++) downC.push(d);
        const upC = []; for (let i = 0; c >= 0 && i < 6000; i++) { upC.push(c); const u = don[c]; if (u < 0 || af[u] < 0.25 * af[st]) break; c = u; }
        const course = [...upC.reverse(), ...downC]; (fine.stemCells = fine.stemCells || []).push(course);
        course.forEach(cc => { stemCell[cc] = 1; const hk = hexOf[cc]; if (hk >= 0 && chain[chain.length - 1] !== hk) chain.push(hk); });
        const seen2 = new Set(); stemsH.push(chain.filter(hk => !seen2.has(hk) && seen2.add(hk)));
      });
      // lochs: big standing water the river runs through, or big enough to be a loch on its own
      lochSet = new Set();
      const lakeHex = new Map(), poolHex = new Map();
      lakes.forEach((Lk, li) => {
        const onStem = Lk.cells.some(c => stemCell[c] || (rf[c] >= 0 && stemCell[rf[c]])), big = Lk.area >= 2.5 || (onStem && Lk.area >= 1.2);
        Lk.cells.forEach(c => { const hk = hexOf[c]; if (hk < 0) return; const M = big ? lakeHex : poolHex; M.set(hk, (M.get(hk) || 0) + 1); });
        Lk.loch = big;
      });
      lakeHex.forEach((v, hk) => { if (v >= 0.45 * cnt[hk]) lochSet.add(((hk % W) - R) + ',' + (((hk / W) | 0) - R)); });
      // what each hex's water asks of a man wading it. Scale: the Glen's main river runs about 1.8 m deep, so one unit of height is 13.8 m.
      // Shoulder deep (1.4 m) or a current of depth x speed over 0.6 m2/s (enough to knock a man off his feet) stops foot; a horse manages 25% more.
      // Below that, the deeper and faster the water the more march it costs. Riffles run wider and shallower, so they're the easiest place across.
      const MPU = 13.8, CDR = 0.0065;
      const band = (d, dv, lim) => d > 1.4 * lim || dv > 0.6 * lim ? 9 : Math.max(dv < 0.12 ? 0 : dv < 0.25 ? 1 : dv < 0.4 ? 2 : 3, d < 0.5 ? 0 : d < 1.0 ? 1 : 2);
      const foot = new Int8Array(W * W), horse = new Int8Array(W * W), lkD = new Map(), chC = new Map();
      for (let c = 0; c < NF; c++) { const hk = hexOf[c]; if (hk < 0 || Wl[c] <= -9) continue;
        if (lake[c] >= 0) { (lkD.get(hk) || lkD.set(hk, []).get(hk)).push(fine.dep[c]); continue; }
        if (qf[c] > 0 && fine.half[c] > 0) (chC.get(hk) || chC.set(hk, []).get(hk)).push(c); }
      CELLS.forEach(([q, rr]) => { const k = I(q, rr), L = lkD.get(k), C = chC.get(k);
        if (L && L.length > 0.5 * cnt[k]) { L.sort((a, b) => a - b); const d = L[Math.floor(L.length * 0.2)] * MPU; foot[k] = band(d, 0, 1); horse[k] = band(d, 0, 1.25); return; }
        if (!C) return;
        let mq = 0; C.forEach(c => { if (qf[c] > mq) mq = qf[c]; });
        let f0 = 9, h0 = 9;
        C.forEach(c => { if (qf[c] < 0.5 * mq) return; const S = Math.max(0.02, fine.slope[c]), d = CDR * fq375(qf[c]) / fs25(S) * MPU, dv = Math.sqrt(qf[c]) * fs25(0.05 / S) / 16 * 0.9;
          f0 = Math.min(f0, band(d, dv, 1)); h0 = Math.min(h0, band(d, dv, 1.25)); });
        foot[k] = f0; horse[k] = h0; });
      // the same judgement at every point of water, for drawing: 1 is the most a man on foot can wade
      const wad = new Float32Array(NF);
      for (let c = 0; c < NF; c++) { if (Wl[c] <= -9) continue;
        if (lake[c] >= 0) { wad[c] = fine.dep[c] * MPU / 1.4; continue; }
        if (qf[c] > 0) { const S = Math.max(0.02, fine.slope[c]); wad[c] = Math.max(CDR * fq375(qf[c]) / fs25(S) * MPU / 1.4, Math.sqrt(qf[c]) * fs25(0.05 / S) / 16 * 0.9 / 0.6); } }
      fine.wad = wad;
      CELLS.forEach(([q, rr]) => { const k = I(q, rr), f0 = foot[k]; if (!f0) return;
        if (f0 < 9) { t[k] = FORD; wx[k] = f0; } else { t[k] = RIVER; if (horse[k] < 9) wh[k] = Math.max(1, horse[k]); } });
      poolHex.forEach((v, hk) => { if (v >= 0.2 * cnt[hk] && t[hk] === GRASS) t[hk] = MARSH; });
      const QRf = hk => [(hk % W) - R, ((hk / W) | 0) - R];
      armA = (stemsH[0] || []).map(QRf); rivB = (stemsH[1] || []).map(QRf); armB = [];
      path = [...armA, ...rivB];
      burns.length = 0; hBurns.length = 0;
      // crossings on the river as it actually runs
      [armA, rivB].forEach(A => {
        if (A.length < 2) return;
        if (ARCH === 'glen' && A === armA && [RIVER, FORD].includes(t[I(0, 0)])) { t[I(0, 0)] = BRIDGE; return; }
        const okB = ([q, rr]) => t[I(q, rr)] === RIVER && !lochSet.has(q + ',' + rr) && ![...lochSet].some(c2 => { const [a, b] = c2.split(',').map(Number); return hd(q, rr, a, b) <= 2; }) && !nearCamp(q, rr, 2) && hd(q, rr, 0, 0) > 0;
        const bb = A.filter(okB).sort((p1, p2) => hd(p1[0], p1[1], 0, 0) - hd(p2[0], p2[1], 0, 0))[0] || A.filter(([q, rr]) => [RIVER, FORD].includes(t[I(q, rr)]) && !lochSet.has(q + ',' + rr) && hd(q, rr, 0, 0) > 0).sort((p1, p2) => hd(p1[0], p1[1], 0, 0) - hd(p2[0], p2[1], 0, 0))[0];
        if (bb) t[I(bb[0], bb[1])] = BRIDGE;
      });
      // after the water: a trickle of stones laid across any long stretch nobody can wade, one every five hexes or so
      const lochNear = (q, rr) => [[q, rr], ...nb(q, rr)].some(([a, b]) => lochSet.has(a + ',' + b));
      [armA, rivB].forEach(A => {
        let run = [];
        const flush = () => { for (let i = 2; i < run.length - 2; i += 5) { const cand = [run[i], run[i - 1], run[i + 1]].find(([q, rr]) => !nearCamp(q, rr, 2) && !lochNear(q, rr)); if (cand) { const k = I(cand[0], cand[1]); t[k] = FORD; wx[k] = 1; wh[k] = 0; bar[k] = 1; } } run = []; };
        A.forEach(([q, rr]) => { if (t[I(q, rr)] === RIVER && !lochSet.has(q + ',' + rr)) run.push([q, rr]); else flush(); }); flush();
      });
      [...CELLS].forEach(([q, rr]) => { const k = I(q, rr); if (t[k] !== FORD) wx[k] = 0; if (t[k] !== RIVER) wh[k] = 0; });
      // a gravel bar is shallow water wherever it was laid
      for (let c = 0; c < NF; c++) { const hk = hexOf[c]; if (hk >= 0 && bar[hk]) fine.wad[c] = Math.min(fine.wad[c], 0.3); }
      // the hexes take their height from the ground the water shaped
      const sum = new Float64Array(W * W), wmax = new Float64Array(W * W).fill(-9);
      for (let c = 0; c < NF; c++) { const hk = hexOf[c]; if (hk < 0) continue; sum[hk] += fine.h[c]; if (Wl[c] > wmax[hk]) wmax[hk] = Wl[c]; }
      CELLS.forEach(([q, rr]) => { const k = I(q, rr); if (cnt[k]) e[k] = Math.max(0, (sum[k] / cnt[k] - 0.02) / FHSC); });
      fine.wlHex = CELLS.map(([q, rr]) => { const k = I(q, rr); return [k, wmax[k] > -9 ? (wmax[k] - 0.02) / FHSC : e[k]]; });
      fine.stems = stemsH;
      // distance to water, for woods and wet ground
      dW.fill(99); const qd2 = [];
      CELLS.forEach(([q, rr]) => { if ([RIVER, BRIDGE].includes(t[I(q, rr)])) { dW[I(q, rr)] = 0; qd2.push([q, rr]); } });
      for (let h2 = 0; h2 < qd2.length; h2++) { const [q, rr] = qd2[h2]; for (const [a, b] of nb(q, rr)) if (dW[I(a, b)] > dW[I(q, rr)] + 1) { dW[I(a, b)] = dW[I(q, rr)] + 1; qd2.push([a, b]); } }
      if (ARCH === 'moss') CELLS.forEach(([q, rr]) => { const k = I(q, rr); if (t[k] === GRASS && hd(q, rr, 0, 0) <= 6 && !nearCamp(q, rr, 2) && (hash(q, rr, seed, 'bog') % 10) < 8) t[k] = MARSH; });
      if (ARCH !== 'glen' && [RIVER, FORD, BRIDGE, MARSH].includes(t[I(0, 0)])) { t[I(0, 0)] = GRASS; wx[I(0, 0)] = 0; wh[I(0, 0)] = 0; }
    }
    // place sites now that the river is known: each keeps its fair distances but steps off the water
    const seats = SEAT_CAMPS[n], L = siteLayout(seats), wet = (a, b) => [RIVER, FORD, BRIDGE].includes(get(a, b));
    const dist = (c, a, b) => hd(a, b, CAMPS[c][0], CAMPS[c][1]);
    const taken = [[0, 0]];
    let soak = false;
    const pick = (want, ok) => {
      let best = null, bd = 1e9;
      for (const [a, b] of CELLS) { if (!ok(a, b) || (wet(a, b) && !(soak && (get(a, b) === RIVER || get(a, b) === FORD))) || nearCamp(a, b, 1) || taken.some(([x, y]) => hd(a, b, x, y) <= 1)) continue; const d = hd(a, b, want[0], want[1]); if (d < bd) { bd = d; best = [a, b]; } }
      return best;
    };
    // first try to keep the exact intended distance, then any fair spot
    const place = (want, ok, okLoose) => { const best = pick(want, ok) || (okLoose && pick(want, okLoose)) || want; taken.push(best); return best; };
    const fairAt = (pair, want, exact) => (a, b) => { const d = dist(pair[0], a, b); return d === dist(pair[1], a, b) && seats.every(c => dist(c, a, b) >= d) && (!exact || d === dist(pair[0], want[0], want[1])); };
    const fair = (pair, want) => [fairAt(pair, want, true), fairAt(pair, want, false)];
    // contested sites of one kind all share one distance from their two armies: the nearest distance every pair can manage on dry ground
    const fairD = (pair, D) => (a, b) => { const d = dist(pair[0], a, b); return d === D && d === dist(pair[1], a, b) && seats.every(c => dist(c, a, b) >= d); };
    const Ds = base => [0, 1, -1, 2, -2, 3, -3, 4, -4, 5].map(k => base + k).filter(D => D >= 4);
    const gapOf = pr => (pr[1] - pr[0] + 6) % 6 || 6;
    const tryAt = (list, pairs, D, g) => {
      const got = {};
      for (const i of list.map((x, k) => k).filter(k => pairs[k] && gapOf(pairs[k]) === g)) { const c = pick(list[i], fairD(pairs[i], D)); if (!c) return null; got[i] = c; taken.push(c); }
      return got;
    };
    const baseOf = (list, pairs, g) => { const i = pairs.findIndex(pr => pr && gapOf(pr) === g); return i < 0 ? 0 : dist(pairs[i][0], list[i][0], list[i][1]); };
    // pairs of armies the same number of corners apart share one distance; towers and contested hamlets are
    // searched together so one never takes the only spot the other could use. Dry ground first; failing that a
    // site may stand in the water, which becomes a crossing it guards.
    let tw = null, hm = null;
    const gaps = [...new Set(L.pairs.filter(Boolean).map(gapOf))];
    for (const g of gaps) {
      let done = false;
      for (const wetOk of [false, true]) {
        soak = wetOk;
        search: for (const Dt of Ds(baseOf(L.objs, L.pairs, g))) for (const Dh of Ds(baseOf(L.hamlets, L.hamPairs, g))) {
          const saved = taken.length;
          const a = tryAt(L.objs, L.pairs, Dt, g), b = a && tryAt(L.hamlets, L.hamPairs, Dh, g);
          if (a && b) { tw = Object.assign(tw || {}, a); hm = Object.assign(hm || {}, b); done = true; break search; }
          taken.length = saved;
        }
        if (done) break;
      }
      soak = false;
      if (!done) { tw = null; hm = null; break; }
    }
    [tw, hm].forEach(g => g && Object.values(g).forEach(([a, b]) => { if (get(a, b) === RIVER || get(a, b) === FORD) t[I(a, b)] = GRASS; }));
    const objs = L.objs.map((o, i) => i === 0 ? [0, 0] : tw ? tw[i] : place(o, ...fair(L.pairs[i], o)));
    const homeAt = c => (a, b) => dist(c, a, b) === 3;
    const hamlets = L.hamlets.map((h, i) => L.hamHome[i] >= 0 ? (() => { let c = pick(h, homeAt(L.hamHome[i])); if (!c) { soak = true; c = pick(h, homeAt(L.hamHome[i])); soak = false; if (c) t[I(c[0], c[1])] = GRASS; } c = c || h; taken.push(c); return c; })() : hm ? hm[i] : place(h, ...fair(L.hamPairs[i], h)));
    const sites = [...objs, ...hamlets];
    const nearObj = (a, b, d) => sites.some(([x, y]) => hd(a, b, x, y) <= d);
    const free = (a, b) => inB(a, b) && get(a, b) === GRASS && !nearCamp(a, b, 2) && !nearObj(a, b, 0);
    // high ground: the top of the height field becomes hill and moor
    const land = CELLS.filter(([q, rr]) => free(q, rr)).map(([q, rr]) => e[I(q, rr)]).sort((x, y) => x - y);
    const hillAt = land[Math.floor(land.length * 0.84)] || 1;
    CELLS.forEach(([q, rr]) => { if (free(q, rr) && e[I(q, rr)] >= hillAt) t[I(q, rr)] = HILL; });
    // woods: seeded on damp, sheltered slopes, then grown into clumps
    const wood = new Array(W * W).fill(false);
    CELLS.forEach(([q, rr]) => {
      if (!free(q, rr)) return;
      const [x, y] = XY(q, rr), k = I(q, rr), damp = 1 - Math.min(6, dW[k]) / 6;
      const score = vn(x / 2.6, y / 2.6, 'wd') * 0.75 + damp * 0.35 + (e[k] > 0.25 && e[k] < 0.7 ? 0.12 : 0);
      wood[k] = score > 0.72;
    });
    for (let pass = 0; pass < 2; pass++) {
      const w2 = wood.slice();
      CELLS.forEach(([q, rr]) => { const k = I(q, rr); if (!free(q, rr)) { w2[k] = false; return; } const c = nb(q, rr).filter(([a, b]) => wood[I(a, b)]).length; if (!wood[k] && c >= 3) w2[k] = true; if (wood[k] && c <= 1) w2[k] = false; });
      CELLS.forEach(([q, rr]) => { wood[I(q, rr)] = w2[I(q, rr)]; });
    }
    CELLS.forEach(([q, rr]) => { if (wood[I(q, rr)]) t[I(q, rr)] = FOREST; });
    // marsh: flat, low and wet
    CELLS.forEach(([q, rr]) => {
      const k = I(q, rr); if (!free(q, rr) || dW[k] > 2 || e[k] > 0.22) return;
      const flat = nb(q, rr).every(([a, b]) => Math.abs(e[I(a, b)] - e[k]) < 0.1);
      if (flat && r() % 100 < 45) t[I(q, rr)] = MARSH;
    });
    // a few stone dykes on the farmed low ground
    for (let k = 0; k < 4; k++) {
      const [sq, sr] = CELLS[r() % CELLS.length], [dq, dr] = DIRS[r() % 6], len = 2 + r() % 2;
      if (e[I(sq, sr)] > 0.45) continue;
      for (let st = 0; st < len; st++) { const x = sq + dq * st, y = sr + dr * st; if (free(x, y) && dW[I(x, y)] >= 2) t[I(x, y)] = WALL; }
    }
    CAMPS.forEach(([a, b]) => CELLS.forEach(([x, y]) => { const d = hd(a, b, x, y); if (d <= 1 && ![RIVER, FORD].includes(t[I(x, y)])) t[I(x, y)] = d ? GRASS : CAMP; }));
    hamlets.forEach(([x, y]) => { t[I(x, y)] = HAMLET; });
    objs.slice(1).forEach(([x, y]) => { t[I(x, y)] = GRASS; });
    const tn = hash(seed, 'tn'), hn = hash(seed, 'hn');
    // height bands: 5 steps of ground; fighting up a step is harder, down a step easier
    const h = new Int8Array(W * W); CELLS.forEach(([q, rr]) => { h[I(q, rr)] = Math.min(BANDS - 1, Math.floor(e[I(q, rr)] * BANDS)); });
    // nothing may be cut off: if a camp, tower or hamlet can't be reached on foot, the cheapest river crossing to it becomes a ford
    if (fine) {
      const need = [...CAMPS, ...objs, ...hamlets].filter(([q, rr]) => inB(q, rr));
      for (let guard = 0; guard < 12; guard++) {
        const cost = new Map(), prev = new Map(), s0 = CAMPS[0].join(','), dq = [[CAMPS[0][0], CAMPS[0][1]]]; cost.set(s0, 0);
        // 0-1 search: open ground is free, river costs one crossing, lochs can't be crossed
        while (dq.length) { const [q, rr] = dq.shift(), c0 = cost.get(q + ',' + rr);
          for (const [a, b] of nb(q, rr)) { const tt = t[I(a, b)], key = a + ',' + b; const w = lochSet.has(key) ? 6 : tt === RIVER ? 1 : 0, c1 = c0 + w; if (cost.has(key) && cost.get(key) <= c1) continue; cost.set(key, c1); prev.set(key, q + ',' + rr); if (w) dq.push([a, b]); else dq.unshift([a, b]); } dq.sort((u, v) => cost.get(u.join(',')) - cost.get(v.join(','))); }
        const cut = need.find(([q, rr]) => (cost.get(q + ',' + rr) || 0) > 0 || !cost.has(q + ',' + rr));
        if (!cut) break;
        let key = cut.join(','); while (key && key !== s0) { const [a, b] = key.split(',').map(Number); if (t[I(a, b)] === RIVER) { const k = I(a, b), lk = lochSet.has(key); t[k] = FORD; wx[k] = lk ? 2 : 1; wh[k] = 0; bar[k] = 1; lochSet.delete(key); for (let c = 0; c < fine.N; c++) if (fine.hexOf[c] === k) fine.wad[c] = Math.min(fine.wad[c], lk ? 0.6 : 0.3); } key = prev.get(key); }
      }
      // the colour of the water follows the rule of its hex, so what a player sees is what the hex allows:
      // wadeable hexes no deeper than their cost says, deep hexes never paler than deep
      for (let c = 0; c < fine.N; c++) { const hk = fine.hexOf[c]; if (hk < 0 || fine.W[c] <= -9) continue; const tt = t[hk];
        if (tt === FORD) fine.wad[c] = Math.min(fine.wad[c], [0.3, 0.45, 0.7, 0.9][wx[hk]] || 0.9);
        else if (tt === RIVER) fine.wad[c] = wh[hk] ? Math.min(Math.max(fine.wad[c], 1.04), 1.18) : Math.max(fine.wad[c], 1.4);
        else if (tt !== BRIDGE) fine.wad[c] = Math.min(fine.wad[c], 0.3); }
    }
    let wl = null;
    if (fine) { wl = new Array(W * W).fill(0); fine.wlHex.forEach(([k, v]) => { wl[k] = v; }); }
    else if (ARCH !== 'glen') {
      wl = e.slice(); const dn = new Uint8Array(W * W), op = [];
      outlets.forEach(([q, rr]) => { op.push([q, rr]); dn[I(q, rr)] = 1; });
      while (op.length) { let bi = 0; for (let i3 = 1; i3 < op.length; i3++) if (wl[I(...op[i3])] < wl[I(...op[bi])]) bi = i3; const [q, rr] = op.splice(bi, 1)[0]; for (const [a, b] of nb(q, rr)) { const k = I(a, b); if (dn[k]) continue; dn[k] = 1; wl[k] = Math.max(e[k], wl[I(q, rr)] + 1e-4); op.push([a, b]); } }
    }
    const m = { arch: ARCH, wl, flow: flow ? Array.from(flow) : null, rivB, lochSet: lochSet ? [...lochSet] : null, seed, n, t, e, h, river: path, fine, wx, wh, bar, riv: fine ? armA : ARCH === 'glen' ? armA.slice().reverse().concat(armB.slice(1)) : armA, burns, objs, objPerk: L.perk, objNames: objs.map((o, i) => i === 0 ? ({ glen: 'Old Bridge', loch: 'Loch-head Tower', pass: 'Bealach Tower', two: 'Midglen Tower', moss: 'Moss Tower' })[ARCH] : TOWER_NAMES[(tn + i) % TOWER_NAMES.length]),
      hamlets, hamHome: L.hamHome, hamNames: hamlets.map((h, i) => 'Hamlet ' + HAM_POOL[(hn + i * 5) % HAM_POOL.length]) };
    mapCache[key] = m;
    return m;
  }
  const tile = (m, q, r) => m.t[I(q, r)];
  // boatmen can take to the river; everyone else crosses at the bridge or a ford
  // water too deep for foot is still open to boats, and to horse where it's only a little too deep
  const passable = (m, q, r) => inB(q, r) && (m.t[I(q, r)] !== RIVER || !!m.boat || (!!m.cav && !!m.wh && m.wh[I(q, r)] > 0));
  // horse struggle in woods: a cavalry view of the map makes forest cost 3
  // boatmen: every cost doubled (and their march budget with it), the river costs 1, so they go twice as far on water
  // wading costs 1 + the water's extra; a step dearer than a battalion's whole march costs its whole march, so anyone can always wade one hex in at the start
  const cost = (m, q, r) => {
    const k = I(q, r), t = m.t[k];
    if (m.boat) return t === RIVER || t === FORD ? 1 : TERRAIN[t].cost * 2;
    let c = t === FORD ? 1 + (m.wx ? m.wx[k] : 1) : t === RIVER && m.cav && m.wh && m.wh[k] ? 1 + m.wh[k] : t === FOREST && m.woods ? 1 : t === FOREST && m.cav ? 3 : TERRAIN[t].cost;
    return m.mv && c > m.mv && c < 99 ? m.mv : c;
  };
  // what a hex is to stand in: water hexes vary with the water
  const terrainAt = (m, q, r) => {
    const k = I(q, r), t = m.t[k], T = TERRAIN[t];
    if (t === FORD) { const w = m.wx ? m.wx[k] || 1 : 1, b = m.bar && m.bar[k];
      return Object.assign({}, T, { name: b ? 'Ford' : w >= 3 ? 'Fast water' : w === 2 ? 'Wading water' : 'Shallows', cost: 1 + w, def: -(5 + 10 * w),
        note: (b ? 'A gravel bar across the water. ' : '') + `Wading costs ${1 + w} march. −${5 + 10 * w}% defence. Any battalion can wade one hex in at the start of its march.` }); }
    if (t === RIVER && m.wh && m.wh[k]) { const w = m.wh[k]; return Object.assign({}, T, { name: 'Deep water', def: -(5 + 10 * w), note: `Too deep for foot. Horse can swim it for ${1 + w} march. −${5 + 10 * w}% defence.` }); }
    return T;
  };
  const view = (m, k) => { const key = k + 'View'; if (!m[key]) { const v = Object.assign({}, m); v[k] = 1; v[key] = v; m[key] = v; } return m[key]; };
  const mFor = (m, u) => { const U = UNITS[u.type], v = U.boat ? view(m, 'boat') : U.woods ? view(m, 'woods') : U.cav ? view(m, 'cav') : m, mv = U.move * (U.boat ? 2 : 1), key = 'mv' + mv; if (!v[key]) { const w = Object.assign({}, v); w.mv = mv; v[key] = w; } return v[key]; };
  const stepOk = (m, q, r, nq, nr) => hd(q, r, nq, nr) === 1 && passable(m, nq, nr);
  function dijkstra(m, q, r, limit, blocked, endOk) {
    const dist = new Array(W * W).fill(1e9), prev = new Array(W * W).fill(-1);
    dist[I(q, r)] = 0;
    const buckets = [[I(q, r)]];
    for (let c = 0; c < buckets.length; c++) {
      const bq = buckets[c]; if (!bq) continue;
      for (const k of bq) {
        if (dist[k] !== c) continue;
        const kq = (k % W) - R, kr = ((k / W) | 0) - R;
        if (c > 0 && blocked && blocked(kq, kr)) continue;
        for (const [a, b] of DIRS) {
          const nq = kq + a, nr = kr + b;
          if (!passable(m, nq, nr)) continue;
          if (blocked && blocked(nq, nr) && !(endOk && endOk(nq, nr))) continue;
          const nc = c + cost(m, nq, nr), nk = I(nq, nr);
          if (nc > limit || nc >= dist[nk]) continue;
          dist[nk] = nc; prev[nk] = k; (buckets[nc] = buckets[nc] || []).push(nk);
        }
      }
    }
    return { dist, prev };
  }
  function pathTo(d, q, r) {
    const out = []; let k = I(q, r);
    if (!inB(q, r) || d.dist[k] >= 1e9) return null;
    while (d.prev[k] >= 0) { out.unshift([(k % W) - R, ((k / W) | 0) - R]); k = d.prev[k]; }
    return out;
  }
  function trimPath(m, path, move) {
    const out = []; let b = move;
    for (const [q, r] of path) { const c = cost(m, q, r); if (c > b) break; b -= c; out.push([q, r]); }
    return out;
  }
  // each line always recruits its base; a fork adds its specialist, an elite adds its elite
  const owned = p => { const o = new Set(); if (p) { Object.values(p.fork || {}).forEach(t => t && o.add(t)); Object.values(p.elite || {}).forEach(t => t && o.add(t)); (p.unl || []).forEach(t => o.add(t)); } return o; };
  const hasUnit = (p, ty) => owned(p).has(ty);
  const grant = (p, ty) => { const U = UNITS[ty], slot = U.tier === 2 ? 'elite' : 'fork'; if (!p[slot]) p[slot] = { spear: null, bow: null, horse: null }; if (!p[slot][U.line]) p[slot][U.line] = ty; else { if (!p.unl) p.unl = []; p.unl.push(ty); } };
  const lineType = (p, line) => (p && p.elite && p.elite[line]) || (p && p.fork && p.fork[line]) || LINES[line].base;
  const recruitsOf = (p, line) => line === 'clan' ? [clanOf(p)].filter(Boolean) : [LINES[line].base, ...LINES[line].forks.filter(f => hasUnit(p, f)), ...LINES[line].forks.map(f => ELITE[f]).filter(e => hasUnit(p, e))];
  const clanOf = p => (p && p.clan && CLANS[p.clan]) ? p.clan : null;
  const canRecruit = (p, ty) => !!UNITS[ty] && (UNITS[ty].line === 'clan' ? clanOf(p) === ty : !!LINES[UNITS[ty].line] && recruitsOf(p, UNITS[ty].line).includes(ty));
  const canFork = (p, ty) => { const U = UNITS[ty]; return !!U && !!LINES[U.line] && LINES[U.line].forks.includes(ty) && !hasUnit(p, ty); };
  const canElite = (p, ty) => { const U = UNITS[ty]; if (!U || U.tier !== 2 || !LINES[U.line] || hasUnit(p, ty)) return false; const f = LINES[U.line].forks.find(f2 => ELITE[f2] === ty); return !!f && hasUnit(p, f); };
  const unlockCost = ty => UNITS[ty].tier === 2 ? ELITE_COST : FORK_COST;
  const rangeOf = (m, u, q, r, p) => (UNITS[u.type].range || 0) + (tile(m, q, r) === HILL ? 1 : 0);
  const isBow = u => !!UNITS[u.type].range;
  // relics: one-time, army-wide, dear
  const RELICS = {
    brec:   { name: 'The Brecbennoch', cost: 24, note: '+20 morale now for every battalion. Recruits start +20.' },
    beacon: { name: 'Beacon Chain',    cost: 20, note: '+1 sight for all, +2 for towers.' },
    pipes:  { name: 'War Pipes',       cost: 28, note: 'Your battalions deal +10% damage in melee.' }
  };
  // pikes brace to the front; a pike wall also to the flanks; a schiltron all round
  const braceSide = (u, side) => side === 'front' || (side === 'flank' && UNITS[u.type].wall >= 1) || (side === 'rear' && UNITS[u.type].wall >= 2);
  const hasRelic = (p, k) => !!(p && p.relics && p.relics[k]);
  // veterans: every enemy battalion a battalion helps break (rout or destroy) is a win. 2 wins: veteran (+15 morale).
  // 4 wins: hardened veterans (also hit 20% harder). Refilled men keep the battalion's marks.
  const VET = [2, 4], vetOf = u => (u.xp || 0) >= VET[1] ? 2 : (u.xp || 0) >= VET[0] ? 1 : 0;
  const morMax = (s, u) => MOR[u.type] + (vetOf(u) >= 1 ? 15 : 0);
  // the Brecbennoch: a one-time +20 for every battalion in the field when it is bought, and recruits start +20 after that.
  // Both can sit above the usual cap; recovery never pulls them down to it.
  const BREC = 20;
  const recruitsPer = p => RECRUITS;
  // reinforcements reach a battalion near your camp, or near a hamlet you hold
  const REFILL_CAMP = 4, REFILL_HAM = 2;
  const refillCost = u => Math.ceil((UNITS[u.type].men - u.str) * UNITS[u.type].cost / UNITS[u.type].men);
  const canRefill = (m, s, u) => {
    if (u.rout || u.str >= UNITS[u.type].men || u.str <= 0) return false;
    const [cq, cr] = CAMPS[s.players[u.seat].camp];
    if (hd(u.x, u.y, cq, cr) <= REFILL_CAMP) return true;
    return (m.hamlets || []).some(([hq, hr], i) => (s.ham || [])[i] === u.seat && hd(u.x, u.y, hq, hr) <= REFILL_HAM);
  };

  // ---------- state ----------
  function freeNear(m, units, cq, cr) {
    for (let d = 0; d <= 6; d++) for (const [q, r] of CELLS) {
      if (hd(q, r, cq, cr) !== d) continue;
      if (passable(m, q, r) && tile(m, q, r) !== FORD && !units.some(u => u.x === q && u.y === r)) return [q, r];
    }
    return null;
  }
  // at: an [q, r] to muster near instead of the camp (a held hamlet)
  function addUnit(s, m, seat, type, at) {
    const p = s.players[seat], [cq, cr] = at || CAMPS[p.camp];
    const spot = freeNear(m, s.units, cq, cr); if (!spot) return null;
    const u = { id: 'u' + seat + '_' + p.nextId++, seat, type, x: spot[0], y: spot[1], str: UNITS[type].men, f: dirToward(spot[0], spot[1], 0, 0), mor: MOR[type] + (hasRelic(s.players[seat], 'brec') ? BREC : 0), rout: false };
    s.units.push(u); return u;
  }
  function newState(seed, nSeats) {
    const m = genMap(seed, nSeats), pick = SEAT_CAMPS[nSeats];
    if (!pick) throw new Error('2 to 6 armies');
    const s = { turn: 0, winner: -1, obj: m.objs.map(() => -1), ham: m.hamlets.map(() => -1), players: pick.map(c => ({ camp: c, clan: null, gold: START_GOLD, vp: 0, out: false, nextId: 0, fork: { spear: null, bow: null, horse: null }, elite: { spear: null, bow: null, horse: null } })), units: [] };
    s.players.forEach((p, seat) => START_ARMY.forEach(t => addUnit(s, m, seat, t)));
    return s;
  }

  // ---------- orders ----------
  // Three orders. walk: march along p then hold. hold: stay put (+20% defence, fight anything adjacent).
  // attack: go after enemy c (melee closes to contact, archers close to bow range and loose at it).
  // Archers that walk or hold shoot the nearest enemy in range by themselves.
  function sanitizeOrder(m, s, u, o) {
    const out = { k: 'hold', p: [], c: null };
    if (!o || typeof o !== 'object') return out;
    const foe = id => typeof id === 'string' && s.units.some(v => v.id === id && v.seat !== u.seat);
    // a route: adjacent passable steps within this turn's march
    const route = p => {
      const outP = []; if (!Array.isArray(p)) return outP;
      let q = u.x, r = u.y, b = moveOf(m, s, u);
      for (const st of p.slice(0, 8)) {
        if (!Array.isArray(st)) break;
        const nq = st[0] | 0, nr = st[1] | 0;
        if (!stepOk(mFor(m, u), q, r, nq, nr)) break;
        const c = cost(mFor(m, u), nq, nr); if (c > b) break;
        b -= c; q = nq; r = nr; outP.push([nq, nr]);
      }
      return outP;
    };
    // an attack may carry a drawn route: it marches that way first, then goes for the target
    if (o.k === 'attack' && foe(o.c)) { out.k = 'attack'; out.c = o.c; out.p = route(o.p); return out; }
    if (o.k === 'hold' && Number.isInteger(o.f) && o.f >= 0 && o.f < 6) out.f = o.f;
    // a bow on hold may watch one hex in range: it looses at the first enemy to step into that hex, not the first in range
    if (o.k === 'hold' && isBow(u) && Array.isArray(o.w)) { const q = o.w[0] | 0, r = o.w[1] | 0, d = hd(u.x, u.y, q, r); if (inB(q, r) && d >= 1 && d <= rangeOf(m, u, u.x, u.y, s.players[u.seat])) out.w = [q, r]; }
    if (o.k === 'walk') { out.p = route(o.p); if (out.p.length) out.k = 'walk'; }
    return out;
  }

  // ---------- combat math ----------
  const MOR = { levy: 70, highland: 80, maa: 80, archer: 70, longbow: 70, skirm: 70, horse: 80, knight: 90, hobelar: 80, gallow: 90, retinue: 100, yeoman: 80, woodsman: 80, barded: 100, reiver: 85, pikemen: 75, swords: 80, schiltron: 100, household: 95, sergeant: 90, pricker: 75, hunter: 70, forestr: 80, boatmen: 75, scout: 65, shieldwall: 85, berserk: 85, terror: 80, javelin: 75 };
  const WAVER = 30, RALLY = 40, TERROR = 15;
  // morale back for men you kill: a quarter of what losing them costs the other side (the user picked 1/4 after bot sims)
  const KILL_MOR = 0.25;
  // which side of `def` an attacker standing at (ax, ay) hits: 3 front hexsides, 2 flanks, 1 rear
  function sideOf(def, ax, ay) { const rel = (dirToward(def.x, def.y, ax, ay) - def.f + 6) % 6; return rel === 0 || rel === 1 || rel === 5 ? 'front' : rel === 3 ? 'rear' : 'flank'; }
  // c: { attack, charge, braced, brace, side, gang, disengage, holdB, pa, pb }
  const BANDS = 5, SLOPE = 15;
  // +1 when a stands a step above b, -1 when below
  const slope = (m, a, b) => { if (!m || !m.h) return 0; const d = m.h[I(a.x, a.y)] - m.h[I(b.x, b.y)]; return d > 0 ? 1 : d < 0 ? -1 : 0; };
  function meleeCalc(m, a, b, c) {
    const A = UNITS[a.type], B = UNITS[b.type], mods = [];
    let ap = 100, dp = 100;
    if (c.attack) { ap += 15; mods.push('attack'); }
    if (c.charge) { if (c.braced) { ap -= c.braced === 2 ? 50 : 25; mods.push('braced'); } else { ap += A.heavy ? 80 : 50; mods.push('charge'); } }
    if (c.brace) { ap += A.pike === 2 ? 50 : 25; mods.push('brace'); }
    if (b.rout) { ap += 100; mods.push('routing'); }
    else if (c.side === 'flank') { ap += 50; mods.push('flank'); }
    else if (c.side === 'rear') { ap += 100; mods.push('rear'); }
    if (c.gang) { ap += 25; mods.push('gang'); }
    if (c.disengage) { ap += 50; mods.push('disengage'); }
    if (hasRelic(c.pa, 'pipes')) { ap += 10; mods.push('pipes'); }
    if (vetOf(a) >= 2) { ap += 20; mods.push('veteran'); }
    if (A.pike && B.cav) { ap += (A.pike === 2 ? 100 : 50) / (B.foot ? 2 : 1); mods.push('antihorse'); }
    if (B.pike && A.cav) { dp += (B.pike === 2 ? 100 : 50) / (A.foot ? 2 : 1); mods.push('spearwall'); }
    if (A.cav && B.range) { ap += 100; mods.push('horsearch'); }
    if (!a.rout && (a.mor == null ? 100 : a.mor) < WAVER) { ap -= 25; mods.push('wavering'); }
    const sl = slope(m, a, b); if (sl > 0) { ap += SLOPE * (A.high ? 3 : 1); mods.push('downhill'); } else if (sl < 0) { ap -= SLOPE * (B.high ? 3 : 1); mods.push('uphill'); }
    if (A.ambush && tile(m, a.x, a.y) === FOREST) { ap += 50; mods.push('ambush'); }
    if (A.boat && tile(m, a.x, a.y) === RIVER) { ap += 50; mods.push('fromriver'); }
    const tdef = terrainAt(m, b.x, b.y).def; if (tdef) { dp += tdef; mods.push('terrain'); }
    if (c.holdB) { dp += 20; mods.push('hold'); }
    return { dmg: Math.max(1, Math.floor(a.str * A.atk * Math.max(10, ap) * 2 / (B.def * Math.max(25, dp) * 5))), mods };
  }
  function volleyDmg(m, a, b, holdB, pa, pb) {
    const A = UNITS[a.type], B = UNITS[b.type];
    const ap = 100 + (tile(m, a.x, a.y) === HILL ? 25 : 0) - (!a.rout && (a.mor == null ? 100 : a.mor) < WAVER ? 25 : 0) + (vetOf(a) >= 2 ? 20 : 0);
    const dp = 100 + terrainAt(m, b.x, b.y).adef + (holdB ? 20 : 0) + (B.shield && !A.pierce ? 100 : 0) + (B.armour && !A.pierce ? 25 : 0) + (B.cav ? 100 : 0) + (B.high && tile(m, b.x, b.y) === HILL ? 50 : 0);
    return Math.floor(a.str * A.ratk * ap * 2 / (B.def * Math.max(25, dp) * 5));
  }
  // a javelin cast: one target, no splash; horse get no shelter from it
  function javDmg(m, a, b, holdB) {
    const A = UNITS[a.type], B = UNITS[b.type];
    const ap = 100 - (!a.rout && (a.mor == null ? 100 : a.mor) < WAVER ? 25 : 0) + (vetOf(a) >= 2 ? 20 : 0);
    const dp = 100 + terrainAt(m, b.x, b.y).adef + (holdB ? 20 : 0) + (B.shield ? 100 : 0) + (B.armour ? 25 : 0) + (B.high && tile(m, b.x, b.y) === HILL ? 50 : 0);
    return Math.max(1, Math.floor(a.str * A.ratk * ap * 2 / (B.def * Math.max(25, dp) * 5)));
  }
  function matchupNotes(a, b) {
    const A = UNITS[a.type], B = UNITS[b.type], n = [];
    if (A.pike && B.cav) n.push(B.foot ? 'Spears hit horse harder' : A.pike === 2 ? 'Spears hit horse twice as hard' : 'Spears hit horse harder');
    if (B.pike && A.cav) n.push('Spears blunt horse');
    if (A.cav && B.range) n.push('Horse rides down archers (×2)');
    return n;
  }
  // what a seat can see: everything within sight of its battalions and its camp; woods hide anyone not within 1 hex of a watcher
  const moveOf = (m, s, u) => (UNITS[u.type].move + (m && m.objPerk && s && s.obj && m.objPerk.some((k, i) => k === 'march' && s.obj[i] === u.seat) ? 1 : 0)) * (UNITS[u.type].boat ? 2 : 1);
  function visibility(m, units, seat, campCell, obj, relics) {
    const bk = relics && relics.beacon ? 1 : 0;
    const cells = new Set(), mine = units.filter(u => u.seat === seat && u.str > 0);
    const look = (q, r, rad) => { for (const [cq, cr] of CELLS) if (hd(q, r, cq, cr) <= rad) cells.add(I(cq, cr)); };
    for (const u of mine) look(u.x, u.y, (UNITS[u.type].sight || 3) + bk + (tile(m, u.x, u.y) === HILL ? 2 : 0));
    if (campCell) look(campCell[0], campCell[1], 3);
    if (obj && m.objs) m.objs.forEach(([q, r], i) => { if (m.objPerk[i] === 'tower' && obj[i] === seat) look(q, r, TOWER + bk * 2); });
    const seen = new Set();
    for (const v of units) {
      if (v.seat === seat || v.str <= 0) { seen.add(v.id); continue; }
      if (!cells.has(I(v.x, v.y))) continue;
      if (tile(m, v.x, v.y) === FOREST && !mine.some(u => hd(u.x, u.y, v.x, v.y) <= 1)) continue;
      seen.add(v.id);
    }
    return { cells, seen };
  }

  // ---------- turn ----------
  function runTurn(prev, subs, m) {
    const s = clone(prev); s.turn += 1;
    const n = s.players.length;
    const report = s.players.map(() => ({ gold: 0, vp: 0, kills: 0, lost: 0, routed: 0, broke: 0, recruited: 0, built: [] }));
    const deployed = [], musters = [];
    s.players.forEach((p, seat) => {
      if (p.out) return;
      const sub = subs[seat] || {};
      if (!p.elite) p.elite = { spear: null, bow: null, horse: null };
      // a clan is chosen once, free, and holds for the rest of the battle
      if (!p.clan && typeof sub.clan === 'string' && CLANS[sub.clan]) { p.clan = sub.clan; report[seat].built.push(sub.clan); }
      // as many unlocks as the purse allows, in the order queued (a fork before its elite)
      for (const ty of [...new Set([...(Array.isArray(sub.forks) ? sub.forks : []), sub.fork].filter(t => typeof t === 'string' && UNITS[t]))].slice(0, 12)) {
        if (p.gold < unlockCost(ty)) continue;
        if (canFork(p, ty) || canElite(p, ty)) { p.gold -= unlockCost(ty); grant(p, ty); report[seat].built.push(ty); }
      }
      if (!p.relics) p.relics = {};
      for (const k of (Array.isArray(sub.relics) ? sub.relics.slice(0, 4) : [])) {
        if (!RELICS[k] || p.relics[k] || p.gold < RELICS[k].cost) continue;
        p.gold -= RELICS[k].cost; p.relics[k] = 1; report[seat].built.push(k);
        if (k === 'brec') s.units.forEach(u => { if (u.seat === seat && u.str > 0) u.mor = (u.mor == null ? morMax(s, u) : u.mor) + BREC; });
      }
      for (const id of (Array.isArray(sub.refill) ? [...new Set(sub.refill)].slice(0, MAXUNITS) : [])) {
        const u = s.units.find(v => v.id === id && v.seat === seat); if (!u || !canRefill(m, s, u)) continue;
        const c = refillCost(u); if (p.gold < c) continue;
        p.gold -= c; report[seat].refilled = (report[seat].refilled || 0) + (UNITS[u.type].men - u.str); u.str = UNITS[u.type].men;
      }
      // recruits muster at camp, or at a hamlet you hold (sub.musterAt = its index)
      const mAt = Number.isInteger(sub.musterAt) && s.ham && s.ham[sub.musterAt] === seat ? sub.musterAt : -1;
      for (const ty of (Array.isArray(sub.buys) ? sub.buys.slice(0, recruitsPer(p)) : [])) {
        const U = UNITS[ty]; if (!U || p.gold < U.cost || !canRecruit(p, ty)) continue;
        if (s.units.filter(u => u.seat === seat).length + musters.filter(x => x.seat === seat).length >= armyCap(s, seat)) break;
        // paid now, but they only take the field once this turn's marching and fighting is done
        p.gold -= U.cost; musters.push({ seat, ty, at: mAt }); report[seat].recruited++;
      }
    });
    const at = (q, r) => s.units.find(u => u.x === q && u.y === r && u.str > 0);
    const byId = id => s.units.find(u => u.id === id && u.str > 0);
    const foesNear = (u, d) => s.units.filter(o => o.str > 0 && o.seat !== u.seat && hd(u.x, u.y, o.x, o.y) <= d);
    const adjEnemies = u => s.units.filter(o => o.str > 0 && !o.rout && o.seat !== u.seat && hd(u.x, u.y, o.x, o.y) === 1);
    // start of turn: morale recovers, routed battalions may rally
    const startEv = [];
    s.units.forEach(u => {
      if (u.mor == null) u.mor = morMax(s, u);
      const engaged = adjEnemies(u).length > 0, [cq, cr] = CAMPS[s.players[u.seat].camp];
      if (u.rout) {
        u.mor = Math.min(morMax(s, u), u.mor + 20 + (hd(u.x, u.y, cq, cr) <= 3 ? 20 : 0));
        if (u.mor >= RALLY && !engaged) { u.rout = false; u.mor = RALLY; startEv.push({ type: 'rally', id: u.id }); }
      } else if (!engaged) u.mor = Math.max(u.mor, Math.min(morMax(s, u), u.mor + 12));
    });
    // orders; routed battalions ignore theirs and flee toward camp
    const ord = {};
    s.units.forEach(u => {
      const sub = subs[u.seat], o = sub && sub.orders && sub.orders[u.id];
      if (u.rout) {
        const [cq, cr] = CAMPS[s.players[u.seat].camp];
        const d = dijkstra(mFor(m, u), u.x, u.y, moveOf(m, s, u), (q, r) => !!at(q, r) && !(q === u.x && r === u.y));
        let best = null, bs = 1e9;
        for (const [q, r] of CELLS) { if (d.dist[I(q, r)] >= 1e9) continue; const near = foesNear({ x: q, y: r, seat: u.seat }, 2).length; const sc = hd(q, r, cq, cr) * 2 + near * 5; if (sc < bs) { bs = sc; best = [q, r]; } }
        ord[u.id] = { k: 'flee', p: best && (best[0] !== u.x || best[1] !== u.y) ? pathTo(d, best[0], best[1]) : [], c: null };
        startEv.push({ type: 'flee', id: u.id });
      } else {
        ord[u.id] = sanitizeOrder(m, s, u, deployed.includes(u.id) ? null : o);
        if (ord[u.id].k === 'hold' && ord[u.id].f != null) u.f = ord[u.id].f;
        if (ord[u.id].k === 'attack') { const T = s.units.find(v => v.id === ord[u.id].c); if (T && hd(u.x, u.y, T.x, T.y) === 1) u.f = dirToward(u.x, u.y, T.x, T.y); }
      }
    });
    const holding = id => ord[id].k === 'hold';
    const snap = () => s.units.map(u => ({ id: u.id, seat: u.seat, type: u.type, x: u.x, y: u.y, str: u.str, f: u.f, mor: Math.max(0, Math.round(u.mor)), rout: !!u.rout, xp: u.xp || 0, k: ord[u.id] ? ord[u.id].k : 'hold' }));
    const frames = [{ kind: 'start', units: snap(), deployed: [], ev: startEv }];
    // damage and morale bookkeeping
    const credit = {}, taken = {}, shock = {}, promoted = [];
    const byUnit = {};
    const hurt = (v, dmg, bySeat, att) => { if (dmg <= 0) return; v.str -= dmg; taken[v.id] = (taken[v.id] || 0) + dmg; if (att) gain[att] = (gain[att] || 0) + dmg * 75 / UNITS[v.type].men; if (att) (byUnit[v.id] = byUnit[v.id] || new Set()).add(att); const c = credit[v.id] = credit[v.id] || {}; c[bySeat] = (c[bySeat] || 0) + dmg; };
    const jolt = (v, amt, why) => { const j = shock[v.id] = shock[v.id] || { amt: 0, why: [] }; j.amt += amt; j.why.push(why); };
    const topCredit = id => { const c = credit[id] || {}; let best = -1, bd = -1; Object.keys(c).forEach(k => { if (c[k] > bd || (c[k] === bd && +k < best)) { bd = c[k]; best = +k; } }); return best; };
    // settle morale after a phase: losses, flank/rear shock, then routs spreading to neighbours
    const gain = {}; // morale each battalion earns this phase from the men it killed (before KILL_MOR)
    const settle = () => {
      const out = [];
      const fall = (u, amt, why) => {
        if (u.rout || u.str <= 0 || amt <= 0) return null;
        const before = u.mor; u.mor -= amt;
        const e = { id: u.id, from: Math.round(before), to: Math.max(0, Math.round(u.mor)), why };
        if (u.mor <= 0) { u.mor = 0; u.rout = true; e.rout = true; }
        out.push(e); return e;
      };
      const queue = [];
      s.units.forEach(u => {
        const dmg = taken[u.id] || 0, j = shock[u.id];
        // kills are netted against this phase's losses and shocks; a battalion that killed more than it lost gains (never above its cap)
        const amt = Math.round(dmg * 75 / UNITS[u.type].men) + (j ? j.amt : 0) - Math.round((gain[u.id] || 0) * KILL_MOR);
        const why = []; if (dmg) why.push('losses'); if (j) why.push(...j.why);
        if (amt < 0) { if (!u.rout && u.str > 0) { const b = u.mor; u.mor = Math.max(b, Math.min(morMax(s, u), b - amt)); if (u.mor > b) out.push({ id: u.id, from: Math.round(b), to: Math.round(u.mor), why: ['kills'], up: true }); } return; }
        const e = fall(u, amt, why); if (e && e.rout) queue.push(u);
      });
      s.units.filter(u => u.str <= 0 && (taken[u.id] || 0) > 0).forEach(u => queue.push(u));
      const seenR = new Set();
      const rise = (u, amt, why) => {
        if (!u || u.rout || u.str <= 0) return;
        const before = u.mor; u.mor = Math.max(before, Math.min(morMax(s, u), u.mor + amt));
        if (u.mor > before) out.push({ id: u.id, from: Math.round(before), to: Math.round(u.mor), why: [why], up: true });
      };
      while (queue.length) {
        const r = queue.shift(); if (seenR.has(r.id)) continue; seenR.add(r.id);
        const victors = [...(byUnit[r.id] || [])].map(id => s.units.find(x => x.id === id)).filter(x => x && x.seat !== r.seat);
        victors.forEach(k => { rise(k, 15, 'enemy broke'); const v0 = vetOf(k); k.xp = (k.xp || 0) + 1; if (vetOf(k) > v0) promoted.push({ id: k.id, lvl: vetOf(k) }); });
        s.units.filter(f => f.seat !== r.seat && !victors.includes(f) && f.str > 0 && hd(f.x, f.y, r.x, r.y) <= 2).forEach(f => rise(f, 8, 'enemy broke nearby'));
        if (r.str > 0) { const b = topCredit(r.id); if (b >= 0 && b !== r.seat) report[b].routed += 1; report[r.seat].broke += 1; }
        s.units.filter(f => f.seat === r.seat && f.id !== r.id && f.str > 0 && !f.rout && hd(f.x, f.y, r.x, r.y) <= 2).forEach(f => { const e = fall(f, 15, ['friend broke']); if (e && e.rout) queue.push(f); });
      }
      for (const k in gain) delete gain[k]; for (const k in taken) delete taken[k]; for (const k in shock) delete shock[k]; for (const k in byUnit) delete byUnit[k];
      return out;
    };
    const reap = () => {
      const dead = s.units.filter(u => u.str <= 0);
      dead.forEach(u => { const b = topCredit(u.id); if (b >= 0 && b !== u.seat) report[b].kills += 1; report[u.seat].lost += 1; });
      s.units = s.units.filter(u => u.str > 0);
      return dead.map(u => ({ id: u.id, seat: u.seat, type: u.type, x: u.x, y: u.y }));
    };
    // breaking off: a battalion locked in melee that moves away takes a free hit from every enemy beside it
    const maxSteps = {}, brk = [];
    s.units.forEach(u => {
      const o = ord[u.id], adj = adjEnemies(u);
      if (!adj.length) return;
      const leaving = o.k === 'walk' || o.k === 'flee' || (o.k === 'attack' && !adj.some(a => a.id === o.c));
      if (!leaving || (o.k !== 'attack' && !o.p.length)) return;
      const hits = adj.map(e => { const r = meleeCalc(m, e, u, { disengage: true, side: 'rear', pa: s.players[e.seat], pb: s.players[u.seat] }); return { by: e.id, dmg: r.dmg, mods: r.mods }; });
      brk.push({ id: u.id, hits });
      if (o.k !== 'flee') { maxSteps[u.id] = 1; jolt(u, 15, 'broke off'); }
    });
    brk.forEach(b => { const u = s.units.find(x => x.id === b.id); b.hits.forEach(h => hurt(u, h.dmg, s.units.find(x => x.id === h.by).seat, h.by)); });
    if (brk.length) { const mor = settle(); const dead = reap(); frames.push({ kind: 'break', units: snap(), brk, mor, dead }); }
    // movement
    const idx = {}, prog = {}, moved = {}, bump = {}, bud = {}, done = {};
    s.units.forEach(u => { idx[u.id] = 0; prog[u.id] = 0; moved[u.id] = 0; bud[u.id] = moveOf(m, s, u); done[u.id] = ord[u.id].k === 'hold' || ((ord[u.id].k === 'walk' || ord[u.id].k === 'flee') && !ord[u.id].p.length); });
    // a walk blocked by a friend that has stopped goes round every battalion standing now,
    // to the hex nearest its goal that the rest of its budget reaches
    const reroute = u => {
      const o = ord[u.id], g = o.goal || (o.goal = o.p[o.p.length - 1]), mm = mFor(m, u);
      const d = dijkstra(mm, u.x, u.y, bud[u.id], (q, r) => !!at(q, r) && !(q === u.x && r === u.y));
      const back = dijkstra(mm, g[0], g[1], 80), far = (q, r) => { const v = back.dist[I(q, r)]; return v < 1e9 ? v : 500 + hd(q, r, g[0], g[1]); };
      let best = null, bd = far(u.x, u.y), bc = 0;
      for (const [q, r] of CELLS) {
        const k = I(q, r); if (d.dist[k] >= 1e9 || (q === u.x && r === u.y)) continue;
        const dd = far(q, r);
        if (dd < bd || (dd === bd && best && d.dist[k] < bc)) { bd = dd; bc = d.dist[k]; best = [q, r]; }
      }
      if (!best) { done[u.id] = true; return null; }
      o.p = pathTo(d, best[0], best[1]); idx[u.id] = 0;
      return o.p[0] || null;
    };
    const nextStep = u => {
      const o = ord[u.id];
      if (maxSteps[u.id] != null && moved[u.id] >= maxSteps[u.id]) { done[u.id] = true; return null; }
      if (o.k !== 'attack') {
        const st = o.p[idx[u.id]] || null, f = st && o.k === 'walk' && at(st[0], st[1]);
        return f && f.seat === u.seat && f.id !== u.id && done[f.id] ? reroute(u) : st;
      }
      const T = byId(o.c);
      if (!T) { done[u.id] = true; return null; }
      // a drawn route is marched first (round flanks, clear of holders); a friend that has stopped on it ends the route there
      if (idx[u.id] < o.p.length) {
        const st = o.p[idx[u.id]], f = at(st[0], st[1]);
        if (!(f && f.seat === u.seat && f.id !== u.id && done[f.id])) return st;
        idx[u.id] = o.p.length;
      }
      if (isBow(u) && hd(u.x, u.y, T.x, T.y) <= rangeOf(m, u, u.x, u.y, s.players[u.seat])) { done[u.id] = true; return null; }
      if (hd(u.x, u.y, T.x, T.y) === 1) { bump[u.id] = T.id; done[u.id] = true; return null; }
      // chase around holding enemies where possible: stepping beside one gets you swiped and stopped
      const guards = UNITS[u.type].slip ? [] : s.units.filter(h => h.seat !== u.seat && h.str > 0 && !h.rout && h.id !== T.id && holding(h.id) && hd(h.x, h.y, u.x, u.y) <= bud[u.id] + 2);
      const guarded = (q, r) => guards.some(h => hd(h.x, h.y, q, r) === 1 && hd(h.x, h.y, u.x, u.y) > 1);
      const plan = avoid => {
        const d = dijkstra(mFor(m, u), u.x, u.y, bud[u.id], (q, r) => (!!at(q, r) || (avoid && guarded(q, r) && !(hd(q, r, T.x, T.y) === 1))) && !(q === u.x && r === u.y), (q, r) => q === T.x && r === T.y);
        let best = null, bd = hd(u.x, u.y, T.x, T.y), bc = 0;
        for (const [q, r] of CELLS) {
          const k = I(q, r); if (d.dist[k] >= 1e9 || (q === u.x && r === u.y)) continue;
          if (avoid && guarded(q, r) && hd(q, r, T.x, T.y) !== 1) continue;
          const dd = q === T.x && r === T.y ? 0 : hd(q, r, T.x, T.y);
          if (dd < bd || (dd === bd && best && d.dist[k] < bc)) { bd = dd; bc = d.dist[k]; best = [q, r]; }
        }
        return best && { d, best };
      };
      const pl = (guards.length && plan(true)) || plan(false);
      if (!pl) { done[u.id] = true; return null; }
      const { d, best } = pl;
      const p = pathTo(d, best[0], best[1]);
      return p && p.length ? p[0] : null;
    };
    const landVolley = (a, tq, tr) => {
      const hits = [];
      [[0, 0], ...DIRS].forEach(([dq, dr], k) => {
        const v = at(tq + dq, tr + dr); if (!v) return;
        const full = volleyDmg(m, a, v, holding(v.id), s.players[a.seat], s.players[v.seat]);
        const d = k ? Math.floor(full / 3) : Math.max(1, full);
        if (d > 0) hits.push({ id: v.id, dmg: d });
      });
      hits.forEach(h => hurt(s.units.find(u => u.id === h.id), h.dmg, a.seat, a.id));
      return hits;
    };
    const loosed = {}, inFlight = [];
    // javelins on Hold cast at the first enemy to step within reach during the march; once a turn
    const cast = {}, casts = [];
    const javWatch = (u, px, py) => {
      for (const h of s.units) {
        const H = UNITS[h.type];
        if (!H.jav || cast[h.id] || h.seat === u.seat || h.rout || h.str <= 0 || !holding(h.id) || u.str <= 0) continue;
        if (hd(h.x, h.y, u.x, u.y) > H.jav || hd(h.x, h.y, px, py) <= H.jav || adjEnemies(h).some(o => o.id !== u.id)) continue;
        const dmg = javDmg(m, h, u, holding(u.id));
        cast[h.id] = true; h.f = dirToward(h.x, h.y, u.x, u.y); hurt(u, dmg, h.seat, h.id);
        casts.push({ id: h.id, tx: u.x, ty: u.y, tgt: u.id, jav: 1, hits: [{ id: u.id, dmg }] });
      }
    };
    const tryLoose = (t, ev) => {
      for (const a of s.units) {
        const o = ord[a.id];
        if (!isBow(a) || a.rout || o.k !== 'attack' || loosed[a.id] || a.str <= 0) continue;
        const T = byId(o.c); if (!T || adjEnemies(a).length) continue;
        const d = hd(a.x, a.y, T.x, T.y);
        if (d < 1 || d > rangeOf(m, a, a.x, a.y, s.players[a.seat])) continue;
        loosed[a.id] = true; a.f = dirToward(a.x, a.y, T.x, T.y);
        inFlight.push({ id: a.id, tx: T.x, ty: T.y, land: t + 1 });
        ev.push({ type: 'loose', id: a.id, tx: T.x, ty: T.y, tgt: T.id });
      }
    };
    // bows on Hold loose at the first enemy that steps within range during the march; once a turn
    const bowWatch = (u, t, ev) => {
      for (const a of s.units) {
        if (!isBow(a) || a.rout || a.str <= 0 || loosed[a.id] || a.seat === u.seat || !holding(a.id) || u.str <= 0) continue;
        if (adjEnemies(a).some(o => o.id !== u.id)) continue;
        const w = ord[a.id].w; if (w && (u.x !== w[0] || u.y !== w[1])) continue;
        const d = hd(a.x, a.y, u.x, u.y);
        if (d < 1 || d > rangeOf(m, a, a.x, a.y, s.players[a.seat])) continue;
        loosed[a.id] = true; a.f = dirToward(a.x, a.y, u.x, u.y);
        inFlight.push({ id: a.id, tx: u.x, ty: u.y, land: t });
        ev.push({ type: 'loose', id: a.id, tx: u.x, ty: u.y, tgt: u.id, watch: 1 });
      }
    };
    const landDue = (t, ev) => {
      for (let i = inFlight.length - 1; i >= 0; i--) {
        const f = inFlight[i]; if (f.land > t) continue;
        inFlight.splice(i, 1);
        const a = s.units.find(u => u.id === f.id); if (!a) continue;
        ev.push({ type: 'land', id: f.id, tx: f.tx, ty: f.ty, hits: landVolley(a, f.tx, f.ty) });
      }
    };
    // a battalion that has just stepped from (px, py) into its new hex: spend the march, watchers react, holders swipe
    const stepT = {};
    const arrive = (u, px, py, c, t, ev) => {
      prog[u.id] = 0; bud[u.id] -= c; moved[u.id]++; stepT[u.id] = t;
      javWatch(u, px, py);
      bowWatch(u, t, ev);
      if (ord[u.id].k !== 'attack') { idx[u.id]++; if (idx[u.id] >= ord[u.id].p.length) done[u.id] = true; }
      else if (idx[u.id] < ord[u.id].p.length) idx[u.id]++;
      // a holding battalion swipes at any enemy that steps up beside it and stops it there,
      // unless that enemy is coming for the holder itself (that is a charge, met in melee)
      const goingFor = ord[u.id].k === 'attack' ? ord[u.id].c : null;
      const holders = UNITS[u.type].slip ? [] : s.units.filter(h => h.seat !== u.seat && h.str > 0 && !h.rout && holding(h.id) && h.id !== goingFor && hd(h.x, h.y, u.x, u.y) === 1 && hd(h.x, h.y, px, py) > 1);
      for (const h of holders) {
        const r = meleeCalc(m, h, u, { side: sideOf(u, h.x, h.y), pa: s.players[h.seat], pb: s.players[u.seat] });
        const dmg = Math.max(1, Math.round(r.dmg * 0.6));
        hurt(u, dmg, h.seat, h.id); h.f = dirToward(h.x, h.y, u.x, u.y);
        if (UNITS[h.type].terror) jolt(u, TERROR, 'terror');
        ev.push({ type: 'zoc', id: h.id, tgt: u.id, dmg });
      }
      if (holders.length && ord[u.id].k !== 'flee') { done[u.id] = true; bump[u.id] = bump[u.id] || holders[0].id; }
    };
    { const ev0 = []; tryLoose(0, ev0); if (ev0.length) frames.push({ kind: 'move', units: snap(), ev: ev0 }); }
    for (let t = 1; t < 9; t++) {
      const active = s.units.filter(u => !done[u.id] && u.str > 0);
      if (!active.length && !inFlight.length) break;
      const ev = [];
      active.sort((a, b) => {
        const ma = UNITS[a.type].move, mb = UNITS[b.type].move; if (ma !== mb) return mb - ma;
        const ra = (a.seat + t + s.turn) % n, rb = (b.seat + t + s.turn) % n; if (ra !== rb) return ra - rb;
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      });
      let changed = false;
      for (const u of active) {
        if (done[u.id] || u.str <= 0 || stepT[u.id] === t) continue;
        const st = nextStep(u);
        if (!st) { done[u.id] = true; continue; }
        const [nq, nr] = st, c = cost(mFor(m, u), nq, nr);
        if (c > bud[u.id]) { done[u.id] = true; continue; }
        prog[u.id]++;
        if (prog[u.id] < c) continue;
        const o = at(nq, nr);
        if (o && o.seat === u.seat) {
          // two friends stepping into each other's hex trade places (rotating a worn front line out, say)
          const oo = ord[o.id], os = !done[o.id] && stepT[o.id] !== t && o.str > 0 && idx[o.id] < oo.p.length && !(maxSteps[o.id] != null && moved[o.id] >= maxSteps[o.id]) ? oo.p[idx[o.id]] : null;
          const oc = os && os[0] === u.x && os[1] === u.y ? cost(mFor(m, o), u.x, u.y) : 0;
          if (!oc || oc > bud[o.id]) { prog[u.id] = c - 1; continue; }
          const ux = u.x, uy = u.y;
          u.f = dirToward(ux, uy, nq, nr); o.f = dirToward(nq, nr, ux, uy);
          u.x = nq; u.y = nr; o.x = ux; o.y = uy;
          ev.push({ type: 'swap', id: u.id, tgt: o.id });
          arrive(u, ux, uy, c, t, ev); arrive(o, nq, nr, oc, t, ev);
          changed = true; continue;
        }
        u.f = dirToward(u.x, u.y, nq, nr);
        if (o) { if (ord[u.id].k !== 'flee') bump[u.id] = o.id; done[u.id] = true; ev.push({ type: 'bump', id: u.id, tgt: o.id }); changed = true; continue; }
        const px = u.x, py = u.y;
        u.x = nq; u.y = nr; changed = true;
        arrive(u, px, py, c, t, ev);
      }
      landDue(t, ev); tryLoose(t, ev);
      if (changed || ev.length) frames.push({ kind: 'move', units: snap(), ev });
    }
    if (inFlight.length) { const ev = []; landDue(99, ev); frames.push({ kind: 'move', units: snap(), ev }); }
    // walking battalions end the march facing the way they went; battalions that bumped face their foe
    s.units.forEach(u => { const T = bump[u.id] && byId(bump[u.id]); if (T) u.f = dirToward(u.x, u.y, T.x, T.y); });
    // volleys at the end of the march
    const shots = [];
    s.units.filter(u => isBow(u) && u.str > 0 && !u.rout && !loosed[u.id]).forEach(a => {
      const o = ord[a.id], rg = rangeOf(m, a, a.x, a.y, s.players[a.seat]);
      let tq, tr, tracking = false, tgt = null;
      if (o.k === 'attack') { const T = byId(o.c); if (!T) { shots.push({ id: a.id, miss: 'gone', hits: [] }); return; } tq = T.x; tr = T.y; tracking = true; tgt = T.id; }
      else {
        if ((o.k !== 'hold' && !(o.k === 'walk' && UNITS[a.type].skirm)) || adjEnemies(a).length) return; // holding archers loose on their own; skirmishers also while walking
        const T = s.units.filter(v => v.str > 0 && v.seat !== a.seat && hd(a.x, a.y, v.x, v.y) <= rg)
          .sort((p1, p2) => hd(a.x, a.y, p1.x, p1.y) - hd(a.x, a.y, p2.x, p2.y) || p1.str - p2.str || (p1.id < p2.id ? -1 : 1))[0];
        if (!T) return;
        tq = T.x; tr = T.y; tgt = T.id;
      }
      if (adjEnemies(a).length) { shots.push({ id: a.id, tx: tq, ty: tr, miss: 'engaged', hits: [] }); return; }
      if (hd(a.x, a.y, tq, tr) > rg || hd(a.x, a.y, tq, tr) < 1) { shots.push({ id: a.id, tx: tq, ty: tr, miss: 'range', hits: [] }); return; }
      a.f = dirToward(a.x, a.y, tq, tr);
      shots.push({ id: a.id, tx: tq, ty: tr, tracking, tgt, a });
    });
    // javelins: holders cast at the nearest enemy in reach if nobody walked into it; attackers cast when the march left them short
    s.units.filter(u => UNITS[u.type].jav && u.str > 0 && !u.rout && !cast[u.id] && !adjEnemies(u).length).forEach(a => {
      const o = ord[a.id], rg = UNITS[a.type].jav;
      let T = null;
      if (o.k === 'attack') { const t = byId(o.c); if (t && hd(a.x, a.y, t.x, t.y) > 1 && hd(a.x, a.y, t.x, t.y) <= rg) T = t; }
      else if (o.k === 'hold') T = s.units.filter(v => v.str > 0 && v.seat !== a.seat && hd(a.x, a.y, v.x, v.y) <= rg)
        .sort((p1, p2) => hd(a.x, a.y, p1.x, p1.y) - hd(a.x, a.y, p2.x, p2.y) || p1.str - p2.str || (p1.id < p2.id ? -1 : 1))[0] || null;
      if (!T) return;
      cast[a.id] = true; a.f = dirToward(a.x, a.y, T.x, T.y);
      shots.push({ id: a.id, tx: T.x, ty: T.y, tgt: T.id, tracking: o.k === 'attack', jav: 1, a, javT: T });
    });
    shots.unshift(...casts);
    const pending = shots.filter(sh => sh.a);
    const landed = pending.map(sh => { if (sh.javT) return [{ id: sh.javT.id, dmg: javDmg(m, sh.a, sh.javT, holding(sh.javT.id)) }]; const hits = []; [[0, 0], ...DIRS].forEach(([dq, dr], k) => { const v = at(sh.tx + dq, sh.ty + dr); if (!v) return; const full = volleyDmg(m, sh.a, v, holding(v.id), s.players[sh.a.seat], s.players[v.seat]); const d = k ? Math.floor(full / 3) : Math.max(1, full); if (d > 0) hits.push({ id: v.id, dmg: d }); }); return hits; });
    pending.forEach((sh, i) => { sh.hits = landed[i]; sh.hits.forEach(h => hurt(s.units.find(u => u.id === h.id), h.dmg, sh.a.seat, sh.a.id)); delete sh.a; delete sh.javT; });
    const marchLanded = frames.some(f => f.kind === 'move' && f.ev.some(e => e.type === 'land'));
    if (shots.length || marchLanded) { const mor = settle(); const dead = reap(); frames.push({ kind: 'volley', units: snap(), shots, mor, dead }); }
    // melee: everyone beside an enemy strikes at once; routed battalions don't strike back
    const tgtOf = {};
    s.units.forEach(u => {
      if (u.rout) return;
      const adj = s.units.filter(o => o.str > 0 && o.seat !== u.seat && hd(u.x, u.y, o.x, o.y) === 1); if (!adj.length) return;
      let t = bump[u.id] && adj.find(o => o.id === bump[u.id]);
      if (!t && ord[u.id].k === 'attack') t = adj.find(o => o.id === ord[u.id].c);
      if (!t && UNITS[u.type].pike && holding(u.id)) t = adj.find(o => bump[o.id] === u.id && UNITS[o.type].charge && moved[o.id] >= 2);
      if (!t) t = adj.slice().sort((a, b) => (a.rout ? 0 : 1) - (b.rout ? 0 : 1) || a.str - b.str || (a.id < b.id ? -1 : 1))[0];
      tgtOf[u.id] = t;
    });
    const ganged = {}; Object.values(tgtOf).forEach(t => { ganged[t.id] = (ganged[t.id] || 0) + 1; });
    const charging = {};
    s.units.forEach(u => { const t = tgtOf[u.id]; if (t && UNITS[u.type].charge && ord[u.id].k === 'attack' && moved[u.id] >= 2 && bump[u.id] === t.id) charging[u.id] = t.id; });
    const braced = (t, side) => (UNITS[t.type].pike && holding(t.id) && !t.rout && braceSide(t, side)) ? UNITS[t.type].pike : 0;
    const strikes = [];
    s.units.forEach(u => {
      const t = tgtOf[u.id]; if (!t) return;
      const side = sideOf(t, u.x, u.y), charge = !!charging[u.id];
      const brace = !!UNITS[u.type].pike && holding(u.id) && charging[t.id] === u.id && braceSide(u, sideOf(u, t.x, t.y));
      const r = meleeCalc(m, u, t, { attack: ord[u.id].k === 'attack', charge, braced: charge && braced(t, side), brace, side, gang: ganged[t.id] > 1, holdB: holding(t.id), pa: s.players[u.seat], pb: s.players[t.seat] });
      strikes.push({ id: u.id, tgt: t.id, dmg: r.dmg, mods: r.mods, side: t.rout ? 'rear' : side, charge: charge && !braced(t, side) });
    });
    strikes.forEach(st => {
      const v = s.units.find(u => u.id === st.tgt); hurt(v, st.dmg, s.units.find(u => u.id === st.id).seat, st.id);
      if (!v.rout) { if (st.side === 'flank') jolt(v, 10, 'flanked'); if (st.side === 'rear') jolt(v, 20, 'hit from behind'); if (st.charge) jolt(v, 10, 'charged'); if (UNITS[s.units.find(u => u.id === st.id).type].terror) jolt(v, TERROR, 'terror'); }
    });
    if (strikes.length) { const mor = settle(); const dead = reap(); frames.push({ kind: 'melee', units: snap(), strikes, mor, dead }); }
    // berserkers fight a second round after morale settles; whoever they hit strikes back, unless routed
    const strikes2 = [];
    s.units.filter(u => UNITS[u.type].twice && u.str > 0 && !u.rout && tgtOf[u.id]).forEach(u => {
      let t = byId(tgtOf[u.id].id);
      if (!t || hd(u.x, u.y, t.x, t.y) !== 1) t = s.units.filter(o => o.str > 0 && o.seat !== u.seat && hd(u.x, u.y, o.x, o.y) === 1).sort((a, b) => (a.rout ? 0 : 1) - (b.rout ? 0 : 1) || a.str - b.str || (a.id < b.id ? -1 : 1))[0];
      if (!t) return;
      const side = sideOf(t, u.x, u.y);
      const r = meleeCalc(m, u, t, { attack: ord[u.id].k === 'attack', side, holdB: holding(t.id), pa: s.players[u.seat], pb: s.players[t.seat] });
      strikes2.push({ id: u.id, tgt: t.id, dmg: r.dmg, mods: r.mods, side: t.rout ? 'rear' : side, second: 1 });
      if (!t.rout) { const side2 = sideOf(u, t.x, t.y), r2 = meleeCalc(m, t, u, { side: side2, holdB: holding(u.id), pa: s.players[t.seat], pb: s.players[u.seat] }); strikes2.push({ id: t.id, tgt: u.id, dmg: r2.dmg, mods: r2.mods, side: side2 }); }
    });
    strikes2.forEach(st => {
      const v = s.units.find(u => u.id === st.tgt); hurt(v, st.dmg, s.units.find(u => u.id === st.id).seat, st.id);
      if (!v.rout) { if (st.side === 'flank') jolt(v, 10, 'flanked'); if (st.side === 'rear') jolt(v, 20, 'hit from behind'); if (UNITS[s.units.find(u => u.id === st.id).type].terror) jolt(v, TERROR, 'terror'); }
    });
    if (strikes2.length) { const mor = settle(); const dead = reap(); frames.push({ kind: 'melee', units: snap(), strikes: strikes2, mor, dead, second: 1 }); }
    // new battalions muster at camp after the fighting, so they never stand in the way of this turn's marches
    // a hamlet muster needs the hamlet still yours and no unbroken enemy on or beside it; otherwise they come in at camp
    musters.forEach(({ seat, ty, at }) => {
      let hq = null;
      if (at >= 0 && s.ham[at] === seat) { const [q, r] = m.hamlets[at]; if (!s.units.some(o => o.str > 0 && !o.rout && o.seat !== seat && hd(o.x, o.y, q, r) <= 1)) hq = [q, r]; }
      if (at >= 0 && !hq) report[seat].musterBlocked = (report[seat].musterBlocked || 0) + 1;
      let u = hq ? addUnit(s, m, seat, ty, hq) : null;
      if (u) report[seat].musterHam = (report[seat].musterHam || 0) + 1; else u = addUnit(s, m, seat, ty);
      if (u) deployed.push(u.id); else { s.players[seat].gold += UNITS[ty].cost; report[seat].recruited--; }
    });
    // objectives (a routed battalion holds nothing) + income
    const held = [], before = s.obj.slice();
    m.objs.forEach(([oq, or], i) => {
      const seats = [...new Set(s.units.filter(u => !u.rout && hd(u.x, u.y, oq, or) <= 1).map(u => u.seat))];
      if (seats.length === 1) s.obj[i] = seats[0];
      if (s.obj[i] >= 0 && seats.length <= 1 && !s.players[s.obj[i]].out) {
        const p = s.players[s.obj[i]]; p.vp += 1; report[s.obj[i]].vp += 1; held.push(i);
      }
    });
    const hamBefore = (s.ham || []).slice(), paid = [];
    if (!s.ham) s.ham = m.hamlets.map(() => -1);
    m.hamlets.forEach(([hq, hr], i) => {
      const seats = [...new Set(s.units.filter(u => !u.rout && hd(u.x, u.y, hq, hr) <= 1).map(u => u.seat))];
      if (seats.length === 1) s.ham[i] = seats[0];
      if (s.ham[i] >= 0 && seats.length <= 1 && !s.players[s.ham[i]].out) paid.push(i);
    });
    s.players.forEach((p, seat) => {
      if (p.out) return;
      const inc = INCOME + paid.filter(i => s.ham[i] === seat).reduce((a, i) => a + HAM_GOLD * (s.units.some(u => u.seat === seat && UNITS[u.type].plunder && !u.rout && hd(u.x, u.y, m.hamlets[i][0], m.hamlets[i][1]) <= 1) ? 2 : 1), 0);
      p.gold += inc; report[seat].gold += inc;
      if (!s.units.some(u => u.seat === seat) && p.gold < UNITS.levy.cost) p.out = true;
    });
    frames.push({ kind: 'score', units: snap(), obj: s.obj.slice(), before, held, ham: s.ham.slice(), hamBefore, paid, deployed, promoted });
    promoted.forEach(pr => { const u = s.units.find(x => x.id === pr.id); if (u) report[u.seat].vets = (report[u.seat].vets || 0) + 1; });
    const alive = s.players.map((p, i) => i).filter(i => !s.players[i].out && s.units.some(u => u.seat === i));
    const rank = () => s.players.map((p, i) => i).sort((a, b) => s.players[b].vp - s.players[a].vp || men(s, b) - men(s, a) || a - b)[0];
    if (alive.length === 1) s.winner = alive[0];
    else if (alive.length === 0) s.winner = rank();
    else if (s.players.some(p => p.vp >= WIN_VP) || s.turn >= MAXTURNS) s.winner = rank();
    return { state: s, frames, report, orders: ord };
  }
  const men = (s, seat) => s.units.filter(u => u.seat === seat).reduce((a, u) => a + u.str, 0);

  // ---------- AI ----------
  const PERSONAS = [
    ['spear', 'bow', 'horse', 'spear', 'bow'],
    ['horse', 'spear', 'bow', 'horse', 'spear'],
    ['bow', 'spear', 'bow', 'horse', 'spear'],
    ['spear', 'spear', 'bow', 'horse', 'bow']
  ];
  // the AI forks to counter what it can see, one fork a turn at most
  function aiFork(p, foes, r, seed, seat) {
    const n = f => foes.filter(f).length, bows = n(u => UNITS[u.type].range), cav = n(u => UNITS[u.type].cav), pikes = n(u => UNITS[u.type].pike), shields = n(u => UNITS[u.type].shield);
    const lean = k => hash(seed, 'lean', seat, k) % 2;
    const want = [];
    if (!p.fork.spear) { if (cav >= 2) want.push('pikemen'); else if (!cav && foes.length >= 3) want.push('swords'); }
    if (!p.fork.horse) { if (pikes >= 2) want.push('hobelar'); else if (bows >= 2 || lean('h')) want.push('knight'); }
    if (!p.fork.bow) { if (shields || cav >= 2) want.push('hunter'); else if (foes.length >= 3) want.push(lean('b') ? 'longbow' : 'hunter'); }
    return want.length && r() % 3 ? want[r() % want.length] : null;
  }
  function aiSub(s, m, seat, seed, level) {
    const hard = level === 'hard', easy = level === 'easy';
    const r = rng(hash(seed, 'ai', s.turn + 1, seat));
    const p = s.players[seat], sub = { fork: null, buys: [], orders: {} };
    if (p.out) return sub;
    const vis = visibility(m, s.units, seat, CAMPS[p.camp], s.obj, p.relics);
    const mine = s.units.filter(u => u.seat === seat), foes = s.units.filter(u => u.seat !== seat && vis.seen.has(u.id));
    const pi = hash(seed, 'persona', seat) % PERSONAS.length, wish = PERSONAS[pi];
    let gold = p.gold, count = mine.length;
    const sim = clone(p);
    // pick a clan on the first turn, then work its unit into the army
    if (!clanOf(sim)) { sim.clan = sub.clan = CLAN_KEYS[hash(seed, 'clan', seat) % CLAN_KEYS.length]; }
    if (s.turn >= 1 && !easy && gold >= FORK_COST + 6) { const f = hard && !(sim.fork && sim.fork.spear) ? 'pikemen' : aiFork(sim, foes, r, seed, seat); if (f) { sub.fork = f; gold -= FORK_COST; sim.fork[UNITS[f].line] = f; } }
    if (!sub.fork && !easy && gold >= ELITE_COST + 12) { if (!sim.elite) sim.elite = { spear: null, bow: null, horse: null }; const e = LKEYS.map(l => ELITE[sim.fork[l]]).filter(ty => ty && canElite(sim, ty)); if (e.length && r() % 2) { const ty = e[r() % e.length]; sub.fork = ty; gold -= ELITE_COST; sim.elite[UNITS[ty].line] = ty; } }
    sub.refill = []; sub.relics = [];
    mine.filter(u => canRefill(m, s, u) && u.str * 3 < UNITS[u.type].men * 2).forEach(u => { const c = refillCost(u); if (gold >= c + 4) { sub.refill.push(u.id); gold -= c; } });
    const wantRelic = Object.keys(RELICS).filter(k => !hasRelic(p, k) && gold >= RELICS[k].cost + 8);
    if (wantRelic.length && r() % 2) { const k = wantRelic[r() % wantRelic.length]; sub.relics.push(k); gold -= RELICS[k].cost; }
    // no rule caps recruiting any more; the AI still musters at most three a turn so it keeps silver for upgrades
    // Hard recruits to a shape: about four parts spears, three bows, two horse and one of its clan
    if (hard) {
      const cu = clanOf(sim), lineOf = t => t === cu ? 'clan' : UNITS[t].line, have = { spear: 0, bow: 0, horse: 0, clan: 0 };
      [...mine.map(u => u.type), ...sub.buys].forEach(t => { const l = lineOf(t); if (have[l] != null) have[l]++; });
      for (let k = 0; k < Math.min(3, recruitsPer(p)) && count < armyCap(s, seat); k++) {
        const n = have.spear + have.bow + have.horse + have.clan + 1;
        const want = [['spear', 0.4], ['bow', 0.3], ['horse', 0.2], ['clan', 0.1]].map(([l, f]) => [l, f * n - have[l]]).sort((a, b) => b[1] - a[1]);
        let ty = null;
        for (const [l] of want) { const opts = l === 'clan' ? [cu] : [lineType(sim, l), sim.fork && sim.fork[l], LINES[l].base]; ty = opts.filter(Boolean).find(x => canRecruit(sim, x) && gold >= UNITS[x].cost); if (ty) { have[l]++; break; } }
        if (!ty) break; sub.buys.push(ty); gold -= UNITS[ty].cost; count++;
      }
    }
    else for (let k = 0; k < Math.min(easy ? 2 : 3, recruitsPer(p)) && count < armyCap(s, seat); k++) {
      const cu = clanOf(sim), nClan = mine.filter(u => u.type === cu).length + sub.buys.filter(b => b === cu).length;
      if (cu && k === 0 && nClan < 3 && (s.turn + seat) % 2 === 0 && gold >= UNITS[cu].cost) { sub.buys.push(cu); gold -= UNITS[cu].cost; count++; continue; }
      const line = wish[(s.turn + k + seat) % wish.length], opts = [lineType(sim, line), sim.fork && sim.fork[line], LINES[line].base].filter(Boolean);
      const ty = opts.find(x => canRecruit(sim, x) && gold >= UNITS[x].cost);
      if (ty) { sub.buys.push(ty); gold -= UNITS[ty].cost; count++; }
    }
    const occ = new Set(s.units.map(u => u.x + ',' + u.y));
    const reserved = new Set();
    const nearest = (u, list) => list.slice().sort((a, b) => hd(u.x, u.y, a.x, a.y) - hd(u.x, u.y, b.x, b.y) || (String(a.id || a.i) < String(b.id || b.i) ? -1 : 1))[0];
    const objList = m.objs.map((o, i) => ({ x: o[0], y: o[1], i }));
    const hamList = m.hamlets.map((h, i) => ({ x: h[0], y: h[1], h: i }));
    const owner = g => g.h != null ? (s.ham || [])[g.h] : s.obj[g.i];
    // one garrison per site we hold: the nearest of our battalions beside it stays put
    const garrison = new Set();
    for (const g of [...objList, ...hamList]) if (owner(g) === seat && !(hard && !foes.some(f => hd(f.x, f.y, g.x, g.y) <= (g.h != null ? 3 : 5)))) { const by = mine.filter(u => hd(u.x, u.y, g.x, g.y) <= 1 && !garrison.has(u.id)).sort((a, b) => hd(a.x, a.y, g.x, g.y) - hd(b.x, b.y, g.x, g.y) || (a.id < b.id ? -1 : 1))[0]; if (by) garrison.add(by.id); }
    // some personas lean on silver, some on glory
    const greed = hash(seed, 'greed', seat) % 3;
    const goalObjs = [...objList.filter(o => s.obj[o.i] !== seat), ...hamList.filter(g => owner(g) !== seat && (greed > 0 || hd(g.x, g.y, ...CAMPS[p.camp]) <= 4))];
    const myObjs = objList.filter(o => s.obj[o.i] === seat);
    let holdMode = false, focus = null;
    if (hard) {
      // glory each side will have by the end if the towers stay as they are
      const left = Math.max(0, MAXTURNS - s.turn), towers = i => s.obj.filter(o => o === i).length, proj = i => s.players[i].vp + towers(i) * left;
      const rivals = s.players.map((q, i) => i).filter(i => i !== seat && !s.players[i].out);
      const best = Math.max(-1, ...rivals.map(proj)), theirs = Math.max(0, ...rivals.map(towers));
      holdMode = towers(seat) > 0 && proj(seat) > best && towers(seat) >= theirs;
      // every site not ours is a target, however far
      goalObjs.length = 0; goalObjs.push(...objList.filter(o => s.obj[o.i] !== seat), ...hamList.filter(g => owner(g) !== seat));
      if (!holdMode && goalObjs.length && mine.length) {
        // the army goes for one target together: the tower (else hamlet) nearest its middle, weighed against who guards it
        const cx = mine.reduce((a, u) => a + u.x, 0) / mine.length, cy = mine.reduce((a, u) => a + u.y, 0) / mine.length;
        const cost = g => hd(Math.round(cx), Math.round(cy), g.x, g.y) + foes.filter(f => hd(f.x, f.y, g.x, g.y) <= 2).reduce((a, f) => a + f.str / 6, 0) + (g.h != null ? 3 : 0);
        focus = goalObjs.slice().sort((a, b) => cost(a) - cost(b) || a.x - b.x || a.y - b.y)[0];
      }
    }
    // detachments: the two nearest towers not ours that no enemy stands near each get the quickest free battalion
    const assign = {};
    if (hard && !holdMode) {
      const taken = new Set(garrison);
      const cap = 2;
      const cand = goalObjs.filter(g => g.h == null && !foes.some(f => hd(f.x, f.y, g.x, g.y) <= 3));
      const ax = mine.reduce((a, u) => a + u.x, 0) / Math.max(1, mine.length), ay = mine.reduce((a, u) => a + u.y, 0) / Math.max(1, mine.length);
      cand.sort((a, b) => hd(Math.round(ax), Math.round(ay), a.x, a.y) - hd(Math.round(ax), Math.round(ay), b.x, b.y) || a.i - b.i);
      for (const g of cand.slice(0, cap)) {
        const u = mine.filter(q => !taken.has(q.id) && !q.rout && !isBow(q)).sort((a, b) => hd(a.x, a.y, g.x, g.y) / UNITS[a.type].move - hd(b.x, b.y, g.x, g.y) / UNITS[b.type].move || (a.id < b.id ? -1 : 1))[0];
        if (u) { taken.add(u.id); assign[u.id] = g; }
      }
    }
    const hardGoal = u => {
      if (assign[u.id]) return assign[u.id];
      if (holdMode) return myObjs.slice().sort((a, b) => hd(u.x, u.y, a.x, a.y) - hd(u.x, u.y, b.x, b.y) || a.i - b.i)[0];
      // horse raids what no one guards; everyone else goes for the focus
      if (UNITS[u.type].cav) { const raid = goalObjs.filter(g => !foes.some(f => hd(f.x, f.y, g.x, g.y) <= 2)), rt = raid.filter(g => g.h == null); if (rt.length) return nearest(u, rt); if (raid.length) return nearest(u, raid); }
      { const tw = goalObjs.filter(g => g.h == null); if (tw.length) return nearest(u, tw); }
      return focus;
    };
    const route = (u, gq, gr) => {
      const d = dijkstra(mFor(m, u), u.x, u.y, 60, (q, r2) => occ.has(q + ',' + r2) && !(q === u.x && r2 === u.y));
      let best = null, bd = 1e9;
      if (d.dist[I(gq, gr)] < 1e9) best = [gq, gr];
      else for (const [a, b] of DIRS) { const q = gq + a, r2 = gr + b; if (inB(q, r2) && d.dist[I(q, r2)] < bd) { bd = d.dist[I(q, r2)]; best = [q, r2]; } }
      if (!best) return [];
      const path = trimPath(mFor(m, u), pathTo(d, best[0], best[1]) || [], moveOf(m, s, u));
      while (path.length) { const e = path[path.length - 1]; if (reserved.has(e[0] + ',' + e[1])) path.pop(); else break; }
      if (hard && path.length >= 2) {
        const tl = ([q, r2]) => m.t[I(q, r2)], wet = c => [RIVER, FORD, MARSH].includes(tl(c)), high = c => [HILL, FOREST].includes(tl(c));
        const [ex, ey] = path[path.length - 1];
        if (!(ex === gq && ey === gr) && (foes.some(f => hd(f.x, f.y, ex, ey) <= 4))) {
          if (wet(path[path.length - 1]) && !wet(path[path.length - 2])) path.pop();
          else if (!high(path[path.length - 1]) && high(path[path.length - 2]) && hd(path[path.length - 2][0], path[path.length - 2][1], gq, gr) <= hd(ex, ey, gq, gr) + 1) path.pop();
        }
      }
      return path;
    };
    for (const u of mine) {
      const U = UNITS[u.type], e = nearest(u, foes), ed = e ? hd(u.x, u.y, e.x, e.y) : 99;
      const o = { k: 'hold', p: [], c: null };
      if (isBow(u)) {
        if (ed <= 2) {
          const d = dijkstra(mFor(m, u), u.x, u.y, moveOf(m, s, u), (q, r2) => occ.has(q + ',' + r2) && !(q === u.x && r2 === u.y));
          let best = null, bs = -1;
          for (const [q, r2] of CELLS) if (d.dist[I(q, r2)] < 1e9 && !reserved.has(q + ',' + r2)) { const sc = Math.min(...foes.map(f => hd(q, r2, f.x, f.y))); if (sc > bs) { bs = sc; best = [q, r2]; } }
          if (best && (best[0] !== u.x || best[1] !== u.y)) o.p = pathTo(d, best[0], best[1]) || [];
        } else if (ed > U.range + 1) {
          const g = e || goalObjs[0] || objList[0];
          o.p = route(u, g.x, g.y);
          if (o.p.length && e) { const cut = o.p.findIndex(([q, r2]) => hd(q, r2, e.x, e.y) <= U.range - 1); if (cut >= 0) o.p = o.p.slice(0, cut + 1); }
        }
        if (o.p.length) o.k = 'walk';
        else {
          const rg = rangeOf(m, u, u.x, u.y, p);
          const targets = foes.filter(f => hd(u.x, u.y, f.x, f.y) <= rg + 2).filter(f => !mine.some(q => q !== u && hd(q.x, q.y, f.x, f.y) <= 1));
          if (targets.length) { o.k = 'attack'; o.c = targets.sort((a, b) => volleyDmg(m, u, b, false, p, s.players[b.seat]) - volleyDmg(m, u, a, false, p, s.players[a.seat]) || (a.id < b.id ? -1 : 1))[r() % Math.min(2, targets.length)].id; }
        }
      } else {
        const onObj = objList.some(ob => hd(u.x, u.y, ob.x, ob.y) <= 1 && s.obj[ob.i] === seat);
        // play the triangle: horse hunts bows from further off and avoids spears, spears go for horse
        const likes = f => (U.cav && isBow(f) ? 3 : 0) + (U.pike && UNITS[f.type].cav ? 3 : 0) + (U.shield && isBow(f) ? 2 : 0);
        const engaged = f => mine.some(q => q !== u && !UNITS[q.type].cav && hd(q.x, q.y, f.x, f.y) <= 1);
        const prey = foes.filter(f => hd(u.x, u.y, f.x, f.y) <= U.move + 1 + (likes(f) || (hard && U.cav && engaged(f)) ? 3 : 0)).filter(f => !(U.cav && UNITS[f.type].pike && f.str > 4))
          .filter(f => !(hard && U.cav && UNITS[f.type].pike)).filter(f => !(hard && holdMode && !U.cav) || myObjs.some(ob => hd(f.x, f.y, ob.x, ob.y) <= 3))
          .sort((a, b) => likes(b) + (hard && U.cav && engaged(b) ? 2 : 0) - likes(a) - (hard && U.cav && engaged(a) ? 2 : 0) || a.str - b.str || (a.id < b.id ? -1 : 1));
        if (U.sight >= 6 && prey.length && !(prey[0].rout || (isBow(prey[0]) && prey[0].str <= u.str))) prey.length = 0;
        if (garrison.has(u.id) && !(prey.length && likes(prey[0]))) o.k = 'hold';
        else if (onObj && ed <= 3 && UNITS[u.type].pike && (hard ? holdMode : r() % 3)) o.k = 'hold';
        else if (prey.length) { o.k = 'attack'; o.c = prey[0].id; }
        else {
          let g = goalObjs.length ? nearest(u, goalObjs) : null;
          if (hard) g = hardGoal(u) || g;
          if (!g && myObjs.length) g = nearest(u, myObjs);
          if (g && hd(u.x, u.y, g.x, g.y) <= 1 && (!goalObjs.length || (hard && holdMode && s.obj[g.i] === seat && g.h == null))) o.k = 'hold';
          else if (g) { o.p = route(u, g.x, g.y); if (o.p.length) o.k = 'walk'; }
          else if (e) { o.k = 'attack'; o.c = e.id; }
        }
      }
      if (easy && r() % 4 === 0) { o.k = 'hold'; o.p = []; o.c = null; }
      if (o.k === 'hold' && e) o.f = dirToward(u.x, u.y, e.x, e.y);
      if (o.p.length) { const e2 = o.p[o.p.length - 1]; reserved.add(e2[0] + ',' + e2[1]); } else reserved.add(u.x + ',' + u.y);
      sub.orders[u.id] = o;
    }
    const screens = new Set();
    {
      const nf = (q, r2) => Math.min(...foes.map(f => hd(q, r2, f.x, f.y)));
      const endOf = u => { const o = sub.orders[u.id]; return o.p.length ? o.p[o.p.length - 1] : [u.x, u.y]; };
      const setPath = (u, path) => { const o = sub.orders[u.id], [a, b] = endOf(u); reserved.delete(a + ',' + b); o.p = path; const [c, d] = endOf(u); reserved.add(c + ',' + d); };
      const wet = (q, r2) => [RIVER, FORD, MARSH].includes(m.t[I(q, r2)]);
      const shoot = u => { const o = sub.orders[u.id], rg = rangeOf(m, u, u.x, u.y, p);
        const targets = foes.filter(f => hd(u.x, u.y, f.x, f.y) <= rg + 2).filter(f => !mine.some(q => q !== u && hd(q.x, q.y, f.x, f.y) <= 1));
        if (targets.length) { o.k = 'attack'; o.c = targets.sort((a, b) => volleyDmg(m, u, b, false, p, s.players[b.seat]) - volleyDmg(m, u, a, false, p, s.players[a.seat]) || (a.id < b.id ? -1 : 1))[0].id; } else { o.k = 'hold'; o.c = null; } };
      const rank = u => UNITS[u.type].pike ? 0 : UNITS[u.type].shield ? 1 : 2;
      const pool = mine.filter(u => !isBow(u) && !UNITS[u.type].cav && !u.rout && !garrison.has(u.id));
      const bows = mine.filter(u => isBow(u) && !u.rout).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (foes.length && !easy) for (const b of bows) {
        const sc = pool.filter(f => !screens.has(f.id) && hd(f.x, f.y, b.x, b.y) <= 4).sort((x, y) => rank(x) - rank(y) || hd(x.x, x.y, b.x, b.y) - hd(y.x, y.y, b.x, b.y) || (x.id < y.id ? -1 : 1))[0];
        if (!sc) continue;
        screens.add(sc.id);
        const os = sub.orders[sc.id], ob = sub.orders[b.id], rg = rangeOf(m, b, b.x, b.y, p);
        const near = nf(b.x, b.y);
        if (near <= rg + 3) {
          // in the fight: the bow stands and shoots while the enemy is still at arm's length; closer than that it steps back behind its screen
          if (near >= 2 && foes.some(f => hd(b.x, b.y, f.x, f.y) <= rg)) { setPath(b, []); ob.k = 'hold'; ob.c = null; shoot(b); }
          else if (near <= 1 || ob.p.length) {
            const d = dijkstra(mFor(m, b), b.x, b.y, moveOf(m, s, b), (q, r2) => occ.has(q + ',' + r2) && !(q === b.x && r2 === b.y));
            const mineEnd = endOf(b).join(','); let best = null, bs = -1e9;
            for (const [q, r2] of CELLS) { if (d.dist[I(q, r2)] >= 1e9 || (reserved.has(q + ',' + r2) && q + ',' + r2 !== mineEnd)) continue;
              const n0 = nf(q, r2), back = hd(q, r2, sc.x, sc.y) <= 2 && n0 > nf(sc.x, sc.y) ? 6 : 0, inRange = foes.some(f => hd(q, r2, f.x, f.y) <= rangeOf(m, b, q, r2, p)) ? 3 : 0;
              const v = back + inRange + Math.min(n0, 3) * 2 - (wet(q, r2) ? 3 : 0) - d.dist[I(q, r2)] * 0.2; if (v > bs) { bs = v; best = [q, r2]; } }
            if (best) { const path = best[0] === b.x && best[1] === b.y ? [] : pathTo(d, best[0], best[1]) || []; setPath(b, path); ob.k = path.length ? 'walk' : 'hold'; ob.c = null; if (!path.length) shoot(b); }
          }
          // the screen takes the hex beside the bow's stand that faces the enemy, and holds it (a spear still runs at horse that comes for the bow)
          const [bq, br] = endOf(b);
          const e = foes.slice().sort((x, y) => hd(bq, br, x.x, x.y) - hd(bq, br, y.x, y.y) || (x.id < y.id ? -1 : 1))[0];
          const horse = UNITS[sc.type].pike && foes.find(f => UNITS[f.type].cav && !f.rout && hd(f.x, f.y, bq, br) <= 2 && hd(f.x, f.y, sc.x, sc.y) <= UNITS[sc.type].move + 1);
          if (horse) { setPath(sc, []); os.k = 'attack'; os.c = horse.id; os.p = []; continue; }
          const se0 = endOf(sc).join(',');
          const spot = DIRS.map(([a, c]) => [bq + a, br + c]).filter(([q, r2]) => inB(q, r2) && passable(mFor(m, sc), q, r2) && (!occ.has(q + ',' + r2) || (q === sc.x && r2 === sc.y)) && (!reserved.has(q + ',' + r2) || q + ',' + r2 === se0))
            .sort((x, y) => hd(x[0], x[1], e.x, e.y) - hd(y[0], y[1], e.x, e.y) || wet(x[0], x[1]) - wet(y[0], y[1]) || x[0] - y[0] || x[1] - y[1])[0];
          if (spot && hd(spot[0], spot[1], e.x, e.y) < hd(bq, br, e.x, e.y)) {
            setPath(sc, []); const path = spot[0] === sc.x && spot[1] === sc.y ? [] : route(sc, spot[0], spot[1]); setPath(sc, path);
            os.k = path.length ? 'walk' : 'hold'; os.c = null; if (!path.length) os.f = dirToward(sc.x, sc.y, e.x, e.y);
          }
        } else if (ob.p.length) {
          // on the march: the bow never ends nearer the enemy than its screen
          const se = endOf(sc), ns = nf(se[0], se[1]); const path = ob.p.slice();
          while (path.length && nf(path[path.length - 1][0], path[path.length - 1][1]) < ns + 1) path.pop();
          setPath(b, path); ob.k = path.length ? 'walk' : 'hold'; if (!path.length) shoot(b);
        }
      }
    }
    // go back for what's been taken: each tower, bridge or hamlet a rival holds gets the nearest free battalions.
    // A garrison we can see beside it is attacked (two go if there is one); an empty site is walked onto.
    if (!easy) {
      const busy = new Set([...garrison, ...screens]);
      const sites = [...objList.map(o => ({ x: o.x, y: o.y, own: s.obj[o.i], w: 2 })), ...hamList.map(g => ({ x: g.x, y: g.y, own: (s.ham || [])[g.h], w: 1 }))]
        .filter(x => x.own >= 0 && x.own !== seat).sort((a, b) => b.w - a.w);
      for (const x of sites) {
        const guard = foes.filter(v => v.seat === x.own && !v.rout && hd(v.x, v.y, x.x, x.y) <= 1).sort((a, b) => a.str - b.str || (a.id < b.id ? -1 : 1))[0];
        const free = mine.filter(u => !busy.has(u.id) && !u.rout && !isBow(u))
          .sort((a, b) => hd(a.x, a.y, x.x, x.y) / UNITS[a.type].move - hd(b.x, b.y, x.x, x.y) / UNITS[b.type].move || (a.id < b.id ? -1 : 1));
        for (const u of free.slice(0, guard ? 2 : 1)) {
          busy.add(u.id);
          if (guard) sub.orders[u.id] = { k: 'attack', p: [], c: guard.id };
          else if (hd(u.x, u.y, x.x, x.y) <= 1) sub.orders[u.id] = { k: 'hold', p: [], c: null };
          else { const p2 = route(u, x.x, x.y); if (p2.length) { sub.orders[u.id] = { k: 'walk', p: p2, c: null }; const e2 = p2[p2.length - 1]; reserved.add(e2[0] + ',' + e2[1]); } }
        }
      }
    }
    // muster at the held hamlet nearest the enemy you can see, when it's nearer the fighting than camp
    if (sub.buys.length && foes.length && s.ham) {
      const [cq, cr] = CAMPS[p.camp], near = (q, r) => Math.min(...foes.map(f => hd(q, r, f.x, f.y)));
      let best = -1, bd = near(cq, cr);
      m.hamlets.forEach(([q, r], i) => { if (s.ham[i] !== seat || foes.some(f => !f.rout && hd(f.x, f.y, q, r) <= 1)) return; const d = near(q, r); if (d < bd && d >= 2) { bd = d; best = i; } });
      if (best >= 0) sub.musterAt = best;
    }
    return sub;
  }

  function replay(nSeats, seed, isBot, getSub, upTo, level) {
    const m = genMap(seed, nSeats);
    let st = newState(seed, nSeats);
    const states = [st], turns = [];
    while (st.winner < 0 && (upTo == null || st.turn < upTo)) {
      const t = st.turn + 1, subs = [];
      let missing = false;
      for (let i = 0; i < nSeats; i++) {
        if (st.players[i].out) { subs.push({}); continue; }
        const sub = isBot(i, t) ? aiSub(st, m, i, seed, level) : getSub(t, i);
        if (!sub) { missing = true; break; }
        subs.push(sub);
      }
      if (missing) break;
      const res = runTurn(st, subs, m);
      turns.push(res); st = res.state; states.push(st);
    }
    return { states, turns, map: m };
  }

  const API = {
    R, W, MAXUNITS, ARMY, ARMY_HAM, armyCap, VET, vetOf, WIN_VP, MAXTURNS, INCOME, OBJ_GOLD, HAM_GOLD, RELICS, REFILL_CAMP, REFILL_HAM, refillCost, canRefill, morMax, recruitsPer, HAMLET, FORK_COST, TOWER, moveOf, siteLayout, RECRUITS, GRASS, HILL, FOREST, MARSH, RIVER, FORD, BRIDGE, WALL, CAMP,
    TERRAIN, UNITS, TYPES, LINES, LKEYS, DIRS, CAMPS, SEAT_CAMPS, CELLS,
    hash, rng, genMap, genMapG, tile, terrainAt, passable, cost, stepOk, dijkstra, pathTo, trimPath, hd, inB, I, dirToward,
    mFor, lineType, owned, hasUnit, grant, recruitsOf, canRecruit, canFork, canElite, unlockCost, ELITE, ELITE_COST, isBow, rangeOf, meleeCalc, braceSide, slope, SLOPE, BANDS, volleyDmg, matchupNotes, sideOf, visibility, MOR, WAVER, RALLY, KILL_MOR,
    newState, runTurn, aiSub, replay, sanitizeOrder, clone, men, CLANS, CLAN_KEYS, clanOf, javDmg
  };
  if (typeof module !== 'undefined') module.exports = API; else root.Engine = API;
})(this);
