{
'use strict';
const E = window.Engine;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#b8402c', '#3c6ea8', '#d3a23a', '#4f7d3f', '#7b4f94', '#d07432'];
// team colours are dealt at random from the game's seed when it starts; nobody picks one
function teamColors(seed, n) { const c = COLORS.slice(), r = E.rng((seed ^ 0x5bd1e995) | 0); for (let i = c.length - 1; i > 0; i--) { const j = r() % (i + 1); [c[i], c[j]] = [c[j], c[i]]; } return c.slice(0, n); }
const BOT_NAMES = ['Clan Donald', 'House Percy', 'Clan Douglas', 'House Neville', 'Clan Fraser', 'House Clifford'];
const CAPTAINS = ['Angus', 'Malcolm', 'Ewan', 'Hamish', 'Rory', 'Fergus', 'Duncan', 'Callum', 'Alasdair', 'Murdo', 'Niall', 'Torquil', 'Struan', 'Gregor', 'Ranald', 'Iain', 'Lachlan', 'Dougal', 'Kenneth', 'Euan', 'Brodie', 'Ailig'];
const captainOf = id => CAPTAINS[E.hash(id, 'cap') % CAPTAINS.length];
const ROMAN = ['0', 'I', 'II', 'III', 'IV'];
const COUNTERS = {
  knight: 'Levy spears on Hold break horse. Soften them with volleys first.',
  archer: 'Run them down with horse or swordsmen. They are weak up close.',
  levy: 'Volleys and swordsmen grind them down. Never charge them with horse.',
  pikemen: 'Shoot them. They are too slow to reach you. Never charge them with horse.',
  swords: 'Ride them down. They have no answer to horse.',
  schiltron: 'Leave them be or shoot them. Nothing on horse breaks a schiltron.',
  household: 'Too tough head on. Charge them with horse, or shoot them first.',
  sergeant: 'Swordsmen in the open, or volleys. Spears do less to them.',
  pricker: 'Spears in the open. They slip past lines, so guard your archers.',
  maa: 'Hard to break. Gang up from two sides, or shoot them from cover.',
  highland: 'Meet their charge uphill or on a dyke with spears or men-at-arms on Hold.',
  horse: 'Levy spears on Hold break them. Never chase them with archers.',
  hobelar: 'Swordsmen or volleys. Spears do less to them than to other horse.',
  longbow: 'Ride them down. They are slow to get away.',
  skirm: 'Catch them with horse. Few men, so they break fast.',
  gallow: 'Do not meet their charge head on. Shoot them, then flank.',
  retinue: 'Too tough to break head on. Go around them to what they guard.',
  yeoman: 'Close fast with horse. Shields will not save you from them.',
  woodsman: 'Do not chase them into woods. Ride them down in the open.',
  barded: 'Braced spears on Hold, nothing else stops them.',
  reiver: 'Guard your hamlets. They fold in a straight fight.',
  hunter: 'Horse still rides them down, but they bite back. Outrange them with bowmen.',
  forestr: 'Keep away from the woods, or hold spears facing the treeline.',
  boatmen: 'Shoot them on the water, or catch them when they land.',
  scout: 'Anything beats them in a fight. Corner them.',
  shieldwall: 'Never attack them uphill. Wait for them on flat ground, or go around.',
  berserk: 'Meet them with spears or swordsmen on Hold. They break on a steady line.',
  terror: 'Keep your lines close so morale holds, and hit them from range first.',
  javelin: 'Do not walk up to them. Shoot them, or charge from beyond 2 hexes in one move.'
};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
// player settings (the painted look itself is not a setting); scenic hides every mark so only the landscape shows
const SET = Object.assign({ grass: true, clouds: true, sharp: true, chips: false }, store.get('rf_set', {}));
let scenic = false;
const IC = {
  levy: 'M5 20L19 4M15 4h4v4', archer: 'M7 3c7 4 7 14 0 18M7 3v18M7 12h13M17 9l3 3-3 3', maa: 'M5 4h14v7c0 5-3 8-7 10-4-2-7-5-7-10z',
  pikemen: 'M2 18L16 4M12 4h4v4M7 22L21 8M17 8h4v4', swords: 'M12 2v14M8 16h8M12 16v5', pricker: 'M10.5 1.5l1.3 2.3c3 1 4.7 4 4.7 8.4V21H8c0-2.4.3-4.2.9-5.6l-1.3-2.3-3.7 1c-.9.2-1.6-.5-1.3-1.4l.6-2 5.2-5.3.9-2.1zM8 7.4h.01M13.4 5.6l2.2-1.2M15.2 8.8l2.2-.6M16 12.4h2.2M19 15.5h3M19 19h3',
  highland: 'M12 3a9 9 0 1 0 .01 0M12 7v10M7 12h10', knight: 'M10.5 1.5l1.3 2.3c3 1 4.7 4 4.7 8.4V21H8c0-2.4.3-4.2.9-5.6l-1.3-2.3-3.7 1c-.9.2-1.6-.5-1.3-1.4l.6-2 5.2-5.3.9-2.1zM8 7.4h.01M13.4 5.6l2.2-1.2M15.2 8.8l2.2-.6M16 12.4h2.2M17 3l4 0',
  horse: 'M10.5 1.5l1.3 2.3c3 1 4.7 4 4.7 8.4V21H8c0-2.4.3-4.2.9-5.6l-1.3-2.3-3.7 1c-.9.2-1.6-.5-1.3-1.4l.6-2 5.2-5.3.9-2.1zM8 7.4h.01M13.4 5.6l2.2-1.2M15.2 8.8l2.2-.6M16 12.4h2.2', hobelar: 'M10.5 1.5l1.3 2.3c3 1 4.7 4 4.7 8.4V21H8c0-2.4.3-4.2.9-5.6l-1.3-2.3-3.7 1c-.9.2-1.6-.5-1.3-1.4l.6-2 5.2-5.3.9-2.1zM8 7.4h.01M13.4 5.6l2.2-1.2M15.2 8.8l2.2-.6M16 12.4h2.2M20 2v9',
  longbow: 'M7 1c8 5 8 17 0 22M7 1v22M7 12h13M17 9l3 3-3 3', skirm: 'M9 5c5 3 5 11 0 14M9 5v14M9 12h11M17 9l3 3-3 3M2 8l3 4-3 4',
  hunter: 'M9 6c4 3 4 9 0 12M9 6v12M9 12h11M17 9l3 3-3 3',
  forestr: 'M10.5 1.5l1.3 2.3c3 1 4.7 4 4.7 8.4V21H8c0-2.4.3-4.2.9-5.6l-1.3-2.3-3.7 1c-.9.2-1.6-.5-1.3-1.4l.6-2 5.2-5.3.9-2.1zM8 7.4h.01M13.4 5.6l2.2-1.2M15.2 8.8l2.2-.6M16 12.4h2.2M20 3l-3 5h2l-3 5h8l-3-5h2z',
  boatmen: 'M3 14h18l-3 6H6zM12 14V3M12 4l6 7h-6',
  scout: 'M10.5 1.5l1.3 2.3c3 1 4.7 4 4.7 8.4V21H8c0-2.4.3-4.2.9-5.6l-1.3-2.3-3.7 1c-.9.2-1.6-.5-1.3-1.4l.6-2 5.2-5.3.9-2.1zM8 7.4h.01M13.4 5.6l2.2-1.2M15.2 8.8l2.2-.6M16 12.4h2.2M18 2a3 3 0 1 0 .01 0',
  shieldwall: 'M3 5h6v8c0 3-1.5 5-3 6-1.5-1-3-3-3-6zM9 5h6v8c0 3-1.5 5-3 6-1.5-1-3-3-3-6zM15 5h6v8c0 3-1.5 5-3 6-1.5-1-3-3-3-6z',
  berserk: 'M4 20L14 6M14 6l4-2 2 4-4 2zM20 20L10 6M10 6L6 4 4 8l4 2',
  terror: 'M5 9l2-6 3 5h4l3-5 2 6c0 6-3 11-7 12-4-1-7-6-7-12zM9 12h.01M15 12h.01M9 16l3 2 3-2',
  javelin: 'M3 21L19 5M15 3h6v6M7 21L21 7',
  march: 'M4 12h14M13 6l6 6-6 6', chase: 'M4 6l6 6-6 6M12 6l6 6-6 6', hold: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  volley: 'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0', move: 'M5 19l4-4M9 15l9-9M13 6h5v5', clear: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10', clash: 'M4 4l16 16M20 4L4 20M6 14l4 4M18 14l-4 4', flag: 'M6 21V3M6 4h12l-3 4 3 4H6', fork: 'M12 21v-7M12 14L6 6M12 14l6-8M4 7l2-1 1 2M20 7l-2-1-1 2', tent: 'M3 20L12 4l9 16zM12 4v16M9 20l3-5 3 5', info: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 0 .01 0', raven: 'M3 14c4-1 6-4 9-4 2 0 4 1 6 0l3-2-1 4c-2 3-6 5-10 5l-3 3-1-3z', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0'
};
// fork → elite, including the clan pairs kept for later
const ELITE_ALL = Object.assign({ highland: 'gallow', maa: 'retinue', pricker: 'reiver' }, E.ELITE);
Object.entries(ELITE_ALL).forEach(([f, el]) => { IC[el] = IC[f]; });
const svgI = (k, extra) => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra || ''}><path d="${IC[k]}"/></svg>`;
const R = E.R, S = 0.62, SQ3 = Math.sqrt(3);
const hx = (q, r) => [S * SQ3 * (q + r / 2), S * 1.5 * r];
function cubeRound(fq, fr) { const fs = -fq - fr; let q = Math.round(fq), r = Math.round(fr); const s = Math.round(fs); const dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s - fs); if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s; return [q, r]; }
const toFrac = (x, z) => [(SQ3 / 3 * x - z / 3) / S, (2 / 3 * z) / S];
const toHex = (x, z) => { const [a, b] = toFrac(x, z); return cubeRound(a, b); };
const dirAng = f => { const [a, b] = E.DIRS[f || 0]; const [x, z] = hx(a, b); return Math.atan2(x, z); };

// ---------- paper + portraits (canvas art) ----------
// transparent paper grain, fibres and crayon drag; laid over whatever colour a surface has
function paperURL() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  const r = E.rng(5), rr = () => (r() % 10000) / 10000;
  const wrap = (fn) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
  // crayon drag: short diagonal strokes, the same direction as the streaks in the painted map
  g.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const x = rr() * N, y = rr() * N, l = 6 + rr() * 22, dark = rr() < 0.6;
    g.strokeStyle = dark ? `rgba(90,62,30,${0.03 + rr() * 0.05})` : `rgba(255,250,235,${0.05 + rr() * 0.08})`; g.lineWidth = 1 + rr() * 2.2;
    wrap(() => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.55, y - l * 0.8); g.stroke(); });
  }
  // fibres
  for (let i = 0; i < 140; i++) {
    const x = rr() * N, y = rr() * N, l = 10 + rr() * 30;
    g.strokeStyle = `rgba(110,82,45,${0.05 + rr() * 0.06})`; g.lineWidth = 0.7;
    wrap(() => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (rr() - 0.5) * 6, x + l, y + (rr() - 0.5) * 4); g.stroke(); });
  }
  // grain
  for (let i = 0; i < 5200; i++) { const d = rr() < 0.7; g.fillStyle = d ? `rgba(80,55,25,${0.03 + rr() * 0.08})` : `rgba(255,252,240,${0.08 + rr() * 0.12})`; g.fillRect(rr() * N, rr() * N, 1 + rr() * 1.6, 1 + rr() * 1.6); }
  return c.toDataURL();
}
document.documentElement.style.setProperty('--paperimg', `url(${paperURL()})`);
const portraitCache = {};
const RELIC_SVG = {
  brec: '<svg viewBox="0 0 24 24"><path d="M5 10l7-6 7 6v9H5z"/><path d="M9 19v-5h6v5M12 7v3"/></svg>',
  beacon: '<svg viewBox="0 0 24 24"><path d="M8 21l2-9h4l2 9M7 12h10"/><path d="M12 3c-3 3-1 6 0 6s3-3 0-6z"/></svg>',
  pipes: '<svg viewBox="0 0 24 24"><path d="M6 14c0-4 3-6 6-6s5 2 5 5-3 5-6 5"/><path d="M9 9l-3-6M13 8l1-6M16 10l4-5"/></svg>'
};
const FORK_OF = Object.fromEntries(Object.entries(ELITE_ALL).map(([f, el]) => [el, f]));
function portrait(type, color, k = 1) {
  const key = type + color, ck = k > 1 ? key + '@' + k : key; if (portraitCache[ck]) return portraitCache[ck];
  const elite = E.UNITS[type].tier === 2; if (elite) type = FORK_OF[type];
  const W2 = 120, H2 = 150, c = document.createElement('canvas'); c.width = W2 * k; c.height = H2 * k; const g = c.getContext('2d'); g.scale(k, k);
  const r = E.rng(E.hash(key));
  const rnd = (a) => ((r() % 1000) / 1000 - 0.5) * a;
  g.fillStyle = '#c9b48a'; g.fillRect(0, 0, W2, H2);
  for (let i = 0; i < 140; i++) { g.strokeStyle = ['#d8c49a', '#b9a074', '#c78f5a', '#9fa77a', '#d9b06a'][r() % 5]; g.globalAlpha = 0.35; g.lineWidth = 3 + r() % 4; g.beginPath(); const x = r() % W2, y = r() % H2; g.moveTo(x, y); g.lineTo(x + 14 + rnd(8), y - 8 + rnd(6)); g.stroke(); }
  g.globalAlpha = 1;
  // fills are laid in as short brush strokes in near shades of the colour, a touch lighter up top; own rng so the ink lines stay put
  const rb = E.rng(E.hash(key + 'brush')), rb1 = () => (rb() % 1000) / 1000;
  const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, x => x + x); const v = parseInt(h, 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const paint = (fill, x0, y0, x1, y1, op = 1) => {
    const [cr, cg, cb] = hex(fill), area = Math.max(1, (x1 - x0) * (y1 - y0));
    g.globalAlpha = op; g.fillStyle = fill; g.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    g.lineCap = 'round';
    for (let i = 0, n = Math.min(900, 12 + area / 9); i < n; i++) {
      const x = x0 - 4 + rb1() * (x1 - x0 + 8), y = y0 - 4 + rb1() * (y1 - y0 + 8), t = (y - y0) / Math.max(1, y1 - y0);
      const f = 1 + (rb1() - 0.5) * 0.3 + (0.5 - t) * 0.12, L = 5 + rb1() * 9, a = -0.45 + (rb1() - 0.5) * 0.5;
      g.strokeStyle = `rgb(${Math.min(255, cr * f) | 0},${Math.min(255, cg * f) | 0},${Math.min(255, cb * f) | 0})`;
      g.globalAlpha = op * (0.45 + rb1() * 0.4); g.lineWidth = 2 + rb1() * 3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    g.globalAlpha = 1; g.lineCap = 'butt';
  };
  const sketch = (pts, fill, close) => {
    for (let pass = 0; pass < 2; pass++) {
      const jp = pts.map(([x, y]) => [x + rnd(2.4), y + rnd(2.4)]);
      const trace = () => { g.beginPath(); jp.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (close) g.closePath(); };
      trace();
      if (fill && pass === 0) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); g.save(); g.clip(); paint(fill, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)); g.restore(); trace(); }
      g.strokeStyle = '#2b2116'; g.lineWidth = pass ? 1.2 : 2; g.stroke();
    }
  };
  const circ = (x, y, rr, fill) => { const pts = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } sketch(pts, fill, true); };
  const skin = '#e2b98f', steel = '#b8bcbd', dark = '#3b3226';
  const pine = (x, y, h) => { sketch([[x, y], [x, y + 12]], null); sketch([[x - h * 0.32, y], [x, y - h], [x + h * 0.32, y]], '#55703f', true); };
  const waves = (y, col) => { g.strokeStyle = col; g.lineWidth = 2; for (let x = -10; x < W2; x += 22) { g.beginPath(); g.moveTo(x + rnd(3), y + rnd(2)); g.quadraticCurveTo(x + 6, y - 5, x + 12, y); g.stroke(); } };
  if (type === 'forestr' || type === 'hunter') { pine(16, 96, 70); pine(104, 92, 64); pine(-4, 120, 50); pine(122, 118, 50); if (type === 'forestr') pine(60, 64, 40); }
  if (type === 'boatmen') { g.save(); g.beginPath(); g.rect(0, 104, W2, 46); g.clip(); paint('#8fa9b8', 0, 104, W2, 150); g.restore(); waves(112, '#e3ecef'); waves(128, '#e3ecef'); }
  if (type === 'shieldwall') sketch([[0, 112], [30, 74], [62, 58], [96, 66], [120, 84], [120, 150], [0, 150]], '#ad955f', true);
  if (type === 'scout') { sketch([[0, 96], [24, 84], [50, 90], [78, 78], [120, 88], [120, 150], [0, 150]], '#b9a86e', true); sketch([[0, 100], [120, 100]], null); }
  if (type === 'terror') { g.save(); g.beginPath(); g.rect(0, 0, W2, 90); g.clip(); paint('#7d7368', 0, 0, W2, 90, 0.55); g.restore(); circ(96, 24, 10, '#efe4cb'); }
  if (type === 'berserk') { g.fillStyle = '#a8432c'; g.globalAlpha = 0.28; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(r() % W2, r() % 70); g.lineTo(r() % W2, 80 + r() % 60); g.lineWidth = 6; g.strokeStyle = '#a8432c'; g.stroke(); } g.globalAlpha = 1; }
  if (type === 'javelin') sketch([[0, 118], [40, 96], [86, 104], [120, 92], [120, 150], [0, 150]], '#a7955f', true);
  if (E.UNITS[type].cav) {
    const hide = type === 'scout' ? '#b08a5a' : type === 'forestr' ? '#5a3c26' : '#7a5136', mane = '#2e2219';
    sketch([[18, 150], [26, 96], [50, 84], [70, 88], [92, 102], [100, 150]], hide, true);
    // the horse's neck rises from the near shoulder, head turned down and out to the left
    sketch([[28, 112], [26, 84], [22, 64], [36, 60], [46, 86], [48, 104]], hide, true);
    sketch([[24, 62], [21, 82], [25, 106], [29, 106], [27, 82], [30, 63]], mane, true);
    sketch([[22, 62], [32, 56], [38, 66], [30, 80], [16, 96], [6, 94], [4, 86], [12, 74]], hide, true);
    sketch([[24, 60], [26, 48], [32, 58]], hide, true);
    sketch([[8, 92], [10, 88]], null); circ(21, 72, 1.6, mane);
    sketch([[60, 92], [56, 64], [66, 58], [80, 64], [78, 96]], color, true);
    circ(68, 46, 13, type === 'knight' ? steel : skin); if (type === 'knight') sketch([[58, 46], [78, 46]], null); else sketch([[56, 42], [62, 32], [76, 32], [80, 42]], type === 'pricker' || type === 'forestr' ? '#3e5d3a' : type === 'scout' ? '#a08a5a' : '#6b4a2a', true);
    if (type === 'forestr') { sketch([[52, 46], [50, 64], [58, 92], [62, 60]], '#3e5d3a', true); circ(78, 33, 4, '#6f8f4a'); circ(83, 37, 3.5, '#6f8f4a'); }
    if (type === 'scout') { sketch([[76, 34], [96, 14]], null); sketch([[96, 14], [92, 24], [86, 22]], '#efe4cb', true); sketch([[76, 72], [90, 56], [80, 46]], color, false); }
    if (type !== 'hobelar' && type !== 'pricker' && type !== 'scout') { sketch([[30, 60], [112, 20]], null); sketch([[106, 22], [116, 17], [110, 26]], '#ddd', true); } else { sketch([[84, 70], [104, 50]], null); }
    if (type === 'knight') sketch([[46, 70], [46, 96], [58, 102], [60, 76]], color, true);
  } else {
    sketch([[30, 150], [36, 92], [60, 80], [84, 92], [90, 150]], color, true);
    if (type === 'highland') sketch([[34, 132], [86, 132], [90, 150], [30, 150]], '#3e5d3a', true);
    circ(60, 64, 16, skin);
    if (['maa', 'knight', 'pikemen', 'swords'].includes(type)) sketch([[42, 62], [44, 46], [60, 40], [76, 46], [78, 62]], steel, false);
    if (type === 'pikemen') { sketch([[100, 150], [84, 4]], null); sketch([[80, 14], [84, 0], [89, 13]], steel, true); sketch([[110, 150], [98, 30]], null); }
    if (type === 'swords') { circ(28, 108, 19, color); circ(28, 108, 5, steel); sketch([[96, 140], [102, 62]], null); sketch([[92, 128], [108, 126]], null); }
    if (type === 'highland') sketch([[42, 56], [46, 44], [74, 44], [80, 54]], '#2c3e66', true);
    if (type === 'levy') { sketch([[96, 150], [96, 14]], null); sketch([[91, 22], [96, 6], [101, 22]], steel, true); }
    if (type === 'archer' || type === 'skirm') { g.lineWidth = 2.5; g.strokeStyle = '#5a3c22'; g.beginPath(); g.arc(28, 96, type === 'skirm' ? 30 : 40, -1.1, 1.1); g.stroke(); sketch(type === 'skirm' ? [[44, 70], [44, 122]] : [[44, 60], [44, 132]], null); }
    if (type === 'longbow') { g.lineWidth = 3; g.strokeStyle = '#5a3c22'; g.beginPath(); g.arc(22, 90, 62, -1.15, 1.15); g.stroke(); sketch([[46, 34], [46, 146]], null); }
    if (type === 'skirm') sketch([[42, 60], [50, 40], [70, 40], [80, 62], [60, 50]], '#3e5d3a', true);
    if (type === 'maa') { sketch([[18, 96], [44, 92], [46, 128], [30, 138], [16, 128]], color, true); sketch([[96, 150], [100, 70]], null); sketch([[92, 86], [108, 84]], null); }
    if (type === 'highland') { circ(26, 112, 18, '#6b4a2a'); sketch([[98, 150], [104, 40]], null); sketch([[94, 66], [112, 62]], null); }
    if (type === 'hunter') {
      sketch([[40, 66], [44, 46], [60, 38], [76, 46], [80, 66], [72, 56], [48, 56]], '#6b4a2a', true);
      sketch([[46, 88], [60, 96], [74, 88], [78, 124], [42, 124]], '#7a5136', true); sketch([[60, 96], [60, 124]], null);
      g.lineWidth = 3; g.strokeStyle = '#5a3c22'; g.beginPath(); g.arc(14, 104, 26, -1.05, 1.05); g.stroke(); sketch([[27, 82], [27, 126]], null);
      sketch([[74, 124], [92, 136]], null); sketch([[88, 130], [96, 126], [98, 136], [92, 138]], steel, true);
    }
    if (type === 'boatmen') {
      sketch([[42, 58], [44, 48], [76, 48], [78, 58]], '#2f4a5a', true);
      sketch([[-4, 116], [124, 116], [108, 148], [12, 148]], '#7a5136', true); sketch([[4, 124], [116, 124]], null);
      sketch([[84, 150], [118, 70]], null); sketch([[112, 84], [124, 62], [120, 82]], '#8a6a44', true);
      waves(146, '#e3ecef');
    }
    if (type === 'shieldwall') {
      sketch([[42, 62], [44, 46], [60, 38], [76, 46], [78, 62]], steel, false); sketch([[60, 38], [60, 30]], null);
      sketch([[96, 150], [100, 8]], null); sketch([[95, 18], [100, 2], [105, 18]], steel, true);
      circ(-6, 114, 28, color); circ(126, 114, 28, color);
      circ(56, 114, 32, color); circ(56, 114, 24, null); circ(56, 114, 7, steel);
    }
    if (type === 'berserk') {
      sketch([[30, 150], [36, 92], [60, 80], [84, 92], [90, 150]], skin, true);
      sketch([[34, 124], [86, 124], [92, 150], [28, 150]], color, true); sketch([[34, 128], [86, 128]], null);
      sketch([[42, 66], [38, 52], [44, 54], [44, 40], [52, 48], [58, 34], [64, 46], [72, 36], [74, 50], [82, 48], [78, 66], [70, 56], [50, 56]], '#8a4a22', true);
      sketch([[48, 70], [60, 92], [72, 70], [60, 76]], '#8a4a22', true);
      sketch([[14, 150], [42, 70]], null); sketch([[34, 66], [50, 62], [52, 82], [40, 80]], steel, true);
      sketch([[106, 150], [78, 70]], null); sketch([[86, 66], [70, 62], [68, 82], [80, 80]], steel, true);
    }
    if (type === 'terror') {
      sketch([[24, 112], [34, 86], [60, 76], [86, 86], [96, 112], [60, 100]], '#6e645a', true);
      sketch([[50, 66], [56, 60]], null); sketch([[64, 60], [70, 66]], null); sketch([[48, 72], [72, 72]], null);
      sketch([[40, 70], [40, 46], [44, 26], [52, 40], [68, 40], [76, 26], [80, 46], [80, 70], [72, 54], [48, 54]], '#6e645a', true);
      sketch([[56, 48], [60, 40], [64, 48]], dark, true);
      sketch([[104, 150], [94, 24]], null); sketch([[92, 22], [112, 14], [116, 40], [98, 44]], steel, true);
    }
    if (type === 'javelin') {
      sketch([[42, 58], [46, 46], [74, 46], [78, 58]], '#7a5a3a', true);
      for (const [a, b] of [[[64, 144], [104, 14]], [[72, 146], [112, 20]], [[80, 146], [118, 30]]]) { sketch([a, b], null); const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l; sketch([[b[0] - uy * 4, b[1] + ux * 4], [b[0] + ux * 10, b[1] + uy * 10], [b[0] + uy * 4, b[1] - ux * 4]], steel, true); }
      circ(26, 112, 18, '#6b4a2a'); circ(26, 112, 5, steel);
    }
  }
  g.strokeStyle = '#2b2116'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W2 - 3, H2 - 3);
  if (elite) { g.strokeStyle = '#d9a441'; g.lineWidth = 5; g.strokeRect(6, 6, W2 - 12, H2 - 12); g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(W2 - 26, 10); g.lineTo(W2 - 18, 26); g.lineTo(W2 - 34, 26); g.closePath(); g.fill(); }
  return (portraitCache[ck] = c.toDataURL('image/jpeg', 0.85));
}

// ================= three + painterly pass =================
const canvas = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); }
catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;top:40%;width:100%;text-align:center">This device could not start 3D graphics.</p>'); throw e; }
const DPR = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const PAPER = new THREE.Color('#efe4cb');
renderer.setClearColor(PAPER, 1);
const scene = new THREE.Scene(), uiScene = new THREE.Scene();
scene.fog = new THREE.Fog('#efe4cb', 40, 90);
scene.background = PAPER;
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 220);
const hemi = new THREE.HemisphereLight('#fff4e0', '#8a6a48', 0.78); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d8', 0.72);
sun.position.set(-14, 24, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
sun.shadow.bias = -0.0006; scene.add(sun);
const painted = true;
const rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
rt.depthTexture = new THREE.DepthTexture(); rt.depthTexture.type = THREE.UnsignedIntType;
const postMat = new THREE.ShaderMaterial({
  uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, res: { value: new THREE.Vector2(4, 4) }, time: { value: 0 }, near: { value: camera.near }, far: { value: camera.far }, paper: { value: PAPER }, ink: { value: new THREE.Color('#2b2116') }, tint: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, vig: { value: PAPER.clone() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    precision highp float; precision highp sampler2D;
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res; uniform float time, near, far, sat; uniform vec3 paper, ink, tint, vig;
    // mist comes from a low-res pass (fogPass) and is stretched over the frame
    uniform sampler2D tFog; uniform float fOn, zoomK;
    // torchlight from the low-res torch pass: r = light on surfaces, g = glow in the air between the eye and the surface
    uniform sampler2D tTorch; uniform float tOn;
    varying vec2 vUv;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
    float lin(vec2 uv){ float z = texture2D(tDepth, uv).x; float nd = z * 2.0 - 1.0; return 2.0 * near * far / (far + near - nd * (far - near)); }
    vec3 kuwa(vec2 uv){
      vec2 px = 1.0 / res;
      vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0), s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
        vec3 c = texture2D(tColor, uv + vec2(float(i), float(j)) * px * max(1.5, res.y / 760.0)).rgb; vec3 c2 = c * c;
        if (i <= 0 && j <= 0) { m0 += c; s0 += c2; }
        if (i >= 0 && j <= 0) { m1 += c; s1 += c2; }
        if (i <= 0 && j >= 0) { m2 += c; s2 += c2; }
        if (i >= 0 && j >= 0) { m3 += c; s3 += c2; }
      }
      float n = 9.0; m0 /= n; m1 /= n; m2 /= n; m3 /= n;
      vec3 v0 = abs(s0 / n - m0 * m0), v1 = abs(s1 / n - m1 * m1), v2 = abs(s2 / n - m2 * m2), v3 = abs(s3 / n - m3 * m3);
      float a0 = v0.r + v0.g + v0.b, a1 = v1.r + v1.g + v1.b, a2 = v2.r + v2.g + v2.b, a3 = v3.r + v3.g + v3.b;
      vec3 o = m0; float b = a0;
      if (a1 < b) { b = a1; o = m1; } if (a2 < b) { b = a2; o = m2; } if (a3 < b) { o = m3; }
      return o;
    }
    void main(){
      float tb = floor(time * 5.0);
      vec2 jit = (vec2(n2(vUv * 14.0 + tb * 1.7), n2(vUv * 14.0 + 31.0 + tb * 1.3)) - 0.5) * (1.2 / res);
      vec2 sp = gl_FragCoord.xy, euv = vUv + jit, uv = euv;
      // the Kuwahara pass is softened now that painted surfaces carry their own strokes
      vec3 col = mix(texture2D(tColor, uv).rgb, kuwa(uv), 0.55);
      float l0 = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l0), col, sat) * tint;
      if (tOn > 0.0) {
        vec2 tl = texture2D(tTorch, uv).rg * tOn; vec3 warm = vec3(1.0, 0.6, 0.28);
        col = col * (1.0 + warm * tl.x * 1.8) + warm * (tl.x * 0.04 + tl.y * 0.03);
      }
      float raw = texture2D(tDepth, euv).x;
      float bg = step(0.99999, raw);
      float d = lin(euv);
      vec2 px = max(1.5, res.y / 650.0) / res;
      // outlines come from the unsmeared position, and get stronger as the camera pulls back so far shapes keep their line
      float de = (abs(lin(euv - vec2(px.x, 0.0)) - d) + abs(lin(euv + vec2(px.x, 0.0)) - d) + abs(lin(euv + vec2(0.0, px.y)) - d) + abs(lin(euv - vec2(0.0, px.y)) - d)) / max(d, 0.01) * pow(zoomK, 0.6);
      float edge = smoothstep(0.03, 0.08, de);
      vec4 fg = fOn > 0.001 ? texture2D(tFog, uv) * min(fOn, 1.0) : vec4(0.0);
      col = col * (1.0 - fg.a) + fg.rgb;
      vec3 cl = texture2D(tColor, euv - vec2(px.x, 0.0)).rgb, cr = texture2D(tColor, euv + vec2(px.x, 0.0)).rgb;
      vec3 cu = texture2D(tColor, euv + vec2(0.0, px.y)).rgb, cd = texture2D(tColor, euv - vec2(0.0, px.y)).rgb;
      edge = max(edge, smoothstep(0.32, 0.62, length(cl - cr) + length(cu - cd)) * 0.55);
      edge *= (0.75 + 0.25 * n2(sp / 5.0 + tb * 3.1)) * (1.0 - fg.a * 0.85);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = pow(col, vec3(0.93));
      col = mix(col, floor(col * 9.0 + 0.5) / 9.0, 0.3);
      col = mix(col, paper, bg);
      float grain = fbm(sp / 2.2), fiber = n2(vec2(sp.x / 1.3, sp.y / 26.0));
      col *= 0.94 + 0.09 * grain; col -= (fiber - 0.5) * 0.035;
      col = mix(col, ink, edge * 0.7 * (1.0 - bg));
      float v = smoothstep(0.85, 0.38, distance(vUv, vec2(0.5)));
      col = mix(vig * 0.97, col, 0.4 + 0.6 * v);
      gl_FragColor = vec4(col, 1.0);
    }`,
  depthTest: false, depthWrite: false
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
function resizeRT() {
  const rs = SET.sharp ? DPR : Math.min(DPR, 1.25), w = Math.max(4, Math.round(window.innerWidth * rs)), h = Math.max(4, Math.round(window.innerHeight * rs));
  rt.setSize(w, h); postMat.uniforms.res.value.set(w, h);
  sizeFogRT();
}
let sizeFogRT = () => {};
// L and M are the everyday materials, lit per vertex / plainly (cheap on phones). Painted per-pixel stroke shading (PM, rubbleP)
// is kept for structures only: towers, the bridge, hamlet walls and roofs
const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9, metalness: 0 }, o || {}));
const LV = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
const L = (c, o) => LV(c, o);
// Painted-normal shading, after the "paint over an object-space normal map" method: the surface is covered in overlapping
// brush strokes laid in object space, and each stroke takes one normal (the surface normal at the stroke's centre, nudged a
// little) and one colour (the texture at its centre), so light breaks into stroke-shaped patches that still turn with the light.
// Done live in the shader: the normal and texture coordinate at the stroke centre are extrapolated from screen-space derivatives.
const STROKE = { on: { value: 1 } };
function strokeify(mat, S, so) {
  so = so || {};
  mat.extensions = Object.assign(mat.extensions || {}, { derivatives: true });
  mat.defines = Object.assign(mat.defines || {}, { STROKE_K: so.one ? 1 : 2 }, so.keepMap ? { STROKE_KEEPMAP: '' } : {});
  mat.onBeforeCompile = sh => {
    sh.uniforms.uStrokeOn = STROKE.on; sh.uniforms.uStrokeS = { value: S };
    sh.vertexShader = 'varying vec3 vOP, vON, vNM0, vNM1, vNM2;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      vOP = position; vON = objectNormal;
      { mat3 im = mat3(1.0);
        #ifdef USE_INSTANCING
        im = mat3(instanceMatrix);
        #endif
        vNM0 = normalMatrix * (im[0] / dot(im[0], im[0])); vNM1 = normalMatrix * (im[1] / dot(im[1], im[1])); vNM2 = normalMatrix * (im[2] / dot(im[2], im[2])); }`);
    sh.fragmentShader = `varying vec3 vOP, vON, vNM0, vNM1, vNM2; uniform float uStrokeOn, uStrokeS;
      float sh1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 sh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      vec3 sh3(float p){ return fract(sin(vec3(p * 1.7 + 0.3, p * 2.9 + 1.1, p * 4.3 + 2.7)) * 43758.5453); }
      float sn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 4375.85), fract(sin((i + 1.0) * 91.7) * 4375.85), f); }
      ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
      // which plane the strokes are laid in follows the surface; a little noise breaks the seams between planes
      vec3 sON = normalize(vON), sAN = abs(sON) + (vec3(sh1(floor(vOP.xy * 9.0)), sh1(floor(vOP.yz * 9.0)), sh1(floor(vOP.zx * 9.0))) - 0.5) * 0.18;
      vec2 sUV; float sA0;
      if (sAN.y > sAN.x && sAN.y > sAN.z) { sUV = vOP.xz; sA0 = 0.7; } else if (sAN.x > sAN.z) { sUV = vOP.zy; sA0 = 0.3; } else { sUV = vOP.xy; sA0 = 0.3; }
      sUV /= uStrokeS;
      vec2 sDU = dFdx(sUV), sDV = dFdy(sUV); vec3 sDNX = dFdx(sON), sDNY = dFdy(sON);
      vec2 sCell = floor(sUV), sC = sUV; float sBest = -1.0, sId = 0.0;
      if (uStrokeOn > 0.5) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) for (int k = 0; k < STROKE_K; k++) {
        vec2 g = sCell + vec2(float(i), float(j)) + float(k) * 0.5; vec2 c = g + sh2(g * 1.31 + float(k) * 7.7);
        float id = sh1(g * 3.17 + float(k) * 5.3), a = sA0 + (sh1(g * 1.7 + float(k)) - 0.5) * 0.9;
        vec2 d = sUV - c, q = vec2(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y);
        float len = 1.25 + id * 0.6, wid = 0.36 + fract(id * 7.3) * 0.16;
        // bristle edge: the stroke's width wobbles along its length, the ends fray
        float br = (sn1(q.x * 6.0 + id * 40.0) - 0.5) * 0.35 + (sn1(q.y * 14.0 + id * 17.0) - 0.5) * 0.18;
        float sd = length(q / vec2(len, wid)) - 1.0 + br;
        if (sd < 0.0 && id > sBest) { sBest = id; sC = c; sId = id; }
      }
      if (sBest < 0.0) sId = sh1(floor(sUV * 2.0));
      vec2 sS = vec2(0.0); float sDet = sDU.x * sDV.y - sDU.y * sDV.x;
      if (uStrokeOn > 0.5 && abs(sDet) > 1e-9) { vec2 w = sC - sUV; sS = vec2(sDV.y * w.x - sDV.x * w.y, -sDU.y * w.x + sDU.x * w.y) / sDet; sS = clamp(sS, -40.0, 40.0); }
      #ifdef USE_MAP
        vec2 sMapUV = vUv + dFdx(vUv) * sS.x + dFdy(vUv) * sS.y;
        #ifdef STROKE_KEEPMAP
          vec4 texelColor = texture2D(map, vUv);
        #else
          vec4 texelColor = uStrokeOn > 0.5 ? texture2D(map, sMapUV, 3.6) : texture2D(map, vUv);
        #endif
        texelColor = mapTexelToLinear(texelColor);
        diffuseColor *= texelColor;
      #endif
      if (uStrokeOn > 0.5) diffuseColor.rgb *= 1.0 + (sId - 0.5) * 0.08;
      vec3 sN = sON;
      if (uStrokeOn > 0.5) { vec3 dn = sDNX * sS.x + sDNY * sS.y; float l = length(dn); if (l > 0.7) dn *= 0.7 / l; sN = normalize(sON + dn + (sh3(sId * 97.0) - 0.5) * 0.16); }
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uStrokeOn > 0.5) { vec3 vn = normalize(mat3(vNM0, vNM1, vNM2) * sN); normal = dot(vn, normal) < 0.0 ? -vn : vn; }`);
  };
  return mat;
}
// a painted material: lit per pixel (Lambert lights per vertex, so the stroke normals would be lost), no shine
const PM = (c, o, S, so) => strokeify(new THREE.MeshPhongMaterial(Object.assign({ color: c, specular: '#000000', shininess: 1 }, o || {})), S || 0.055, so);
const rubbleP = (rep, tint) => { const t = RUBBLE.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); return PM(tint || '#ffffff', { map: t }); };
function mesh(geo, mat, x, y, z, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = shadow; m.receiveShadow = true; return m; }

// ---------- terrain ----------
const vn = (x, z, s) => (E.hash(Math.floor(x), Math.floor(z), s) % 1000) / 1000;
function vnoise(x, z, s) {
  const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0;
  const a = vn(x0, z0, s), b = vn(x0 + 1, z0, s), c = vn(x0, z0 + 1, s), d = vn(x0 + 1, z0 + 1, s);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
const TH = [0, 0.75, 0.05, -0.1, -0.6, -0.34, -0.6, 0.02, 0, 0.04];
const TCOL = ['#d1b46c', '#c2703f', '#7b7a46', '#9aa070', '#7a8a8c', '#9fa69a', '#7a8a8c', '#cdb070', '#cdb98e', '#b89a6a'];
const EXT = 27, AX_C = 12.6, AX_S = 0.12, HSC = 2.3;
// mesh axis: fine across the glen, coarser toward the horizon
const AXH = (() => { const a = [0]; let x = 0, st = AX_S; while (x < EXT - 1e-6) { if (x >= AX_C - 1e-6) st *= 1.06; x = Math.min(EXT, x + st); a.push(x); } return a; })();
const AX = AXH.slice(1).map(v => -v).reverse().concat(AXH), GN = AX.length, AXM = AXH.length - 1;
function axF(v) {
  const a = Math.min(EXT, Math.abs(v)); let lo;
  if (a <= AX_C) lo = Math.min(AXM - 1, Math.floor(a / AX_S + 1e-9));
  else { lo = 0; let hi = AXM; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (AXH[mid] <= a) lo = mid; else hi = mid; } }
  if (lo >= AXM) lo = AXM - 1;
  const f = lo + (a - AXH[lo]) / (AXH[lo + 1] - AXH[lo]);
  return AXM + (v < 0 ? -f : f);
}
let thW = null, curMap = null, th = null, hgrid = null, wgrid = null, world = new THREE.Group(), terrain = null, gridLines = null, stdFlags = [], campGroup = new THREE.Group();
scene.add(world); scene.add(campGroup);
function strokeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 512, 512);
  const r = E.rng(99); g.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const v = 150 + r() % 105; g.strokeStyle = `rgba(${v},${v},${v},0.5)`; g.lineWidth = 2 + r() % 4;
    const x = r() % 512, y = r() % 512, a = -0.6 + ((r() % 100) / 100 - 0.5) * 0.5, l = 6 + r() % 16;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); return t;
}
const STROKES = strokeTexture();
// rubble masonry for the old bridge and the towers: uneven courses of grey-buff whinstone, dark mortar, lichen
function rubbleTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = E.rng(E.hash('rubble')), f = () => (r() % 1000) / 1000;
  g.fillStyle = '#6f675b'; g.fillRect(0, 0, N, N);
  const cols = ['#a9a395', '#9b9485', '#b6ae9c', '#8f887b', '#a49b87', '#bdb4a1', '#968f86', '#ada290'];
  let y = 0;
  while (y < N) {
    const ch = 16 + (r() % 14); let x = -(r() % 30);
    while (x < N) {
      const w = 20 + (r() % 38), h = ch - 2 - (r() % 4), oy = r() % 3;
      for (const dx of [0, -N, N]) for (const dy of y + ch > N ? [0, -N] : [0]) {
        g.fillStyle = cols[r() % cols.length]; g.beginPath();
        const x0 = x + dx + 1.5, y0 = y + dy + oy + 1.5, x1 = x0 + w - 3, y1 = y0 + h - 2, k = 4 + f() * 4;
        g.moveTo(x0 + k, y0); g.lineTo(x1 - k * f(), y0 + f() * 2); g.quadraticCurveTo(x1 + 1, y0, x1, y0 + k); g.lineTo(x1 - f() * 2, y1 - k); g.quadraticCurveTo(x1, y1 + 1, x1 - k, y1); g.lineTo(x0 + k * f(), y1 - f() * 2); g.quadraticCurveTo(x0 - 1, y1, x0, y1 - k); g.lineTo(x0 + f() * 2, y0 + k); g.quadraticCurveTo(x0, y0 - 1, x0 + k, y0); g.fill();
        g.fillStyle = 'rgba(255,248,230,0.16)'; g.fillRect(x0 + 2, y0 + 1, w - 7, 2);
        g.fillStyle = 'rgba(40,32,24,0.18)'; g.fillRect(x0 + 2, y1 - 3, w - 7, 2);
      }
      x += w;
    }
    y += ch;
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = ['rgba(184,178,104,0.45)', 'rgba(132,150,98,0.4)', 'rgba(214,206,170,0.4)'][r() % 3]; g.beginPath(); g.arc(r() % N, r() % N, 2 + r() % 6, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const RUBBLE = rubbleTexture();
const rubbleM = (rep, tint) => { const t = RUBBLE.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); return L(tint || '#ffffff', { map: t }); };
function heightRaw(x, z) {
  const [fq, fr] = toFrac(x, z), rad = Math.max(Math.abs(fq), Math.abs(fr), Math.abs(fq + fr));
  const [q, r] = cubeRound(fq, fr);
  let h = 0;
  // outside the glen, carry the nearest edge height on so the hills run off the map instead of a rim
  const thAt = (qq, rr) => { if (E.inB(qq, rr)) return th[E.I(qq, rr)]; const d = Math.max(Math.abs(qq), Math.abs(rr), Math.abs(qq + rr)), k = R / d; const [a, b] = cubeRound(qq * k, rr * k); return E.inB(a, b) ? Math.max(0, th[E.I(a, b)]) : 0; };
  {
    let ws = 0, hs = 0;
    for (const [dq, dr] of [[0, 0], ...E.DIRS]) {
      const qq = q + dq, rr = r + dr, [cx, cz] = hx(qq, rr);
      const w = Math.max(0, 1.12 - Math.hypot(x - cx, z - cz) / (S * SQ3)), w2 = w * w;
      ws += w2; hs += w2 * thAt(qq, rr);
    }
    h = ws ? hs / ws : 0;
  }
  const out = (rad - (R + 0.5)) * S * 1.5;
  if (out > 0) h += Math.min(out, 9) * 0.2 + Math.max(0, out - 9) * 0.06 + (vnoise(x / 4, z / 4, 7) - 0.3) * Math.min(1, out / 3) * 1.6;
  return h;
}
function structFoot(m) {
  const F = [];
  m.objs.forEach(([q, r]) => { if (m.t[E.I(q, r)] !== E.BRIDGE) F.push([...hx(q, r), 0.42]); });
  (m.hamlets || []).forEach(([q, r]) => F.push([...hx(q, r), 0.52]));
  E.CAMPS.forEach(([q, r]) => F.push([...hx(q, r), 0.8]));
  return F;
}
function steerRound(list, F) {
  const push = () => { let moved = false; list.forEach((p, i) => { if (i === 0 && list.length > 1) return; F.forEach(([fx, fz, fr]) => { const dx = p.x - fx, dz = p.z - fz, d = Math.hypot(dx, dz), need = fr + (p.wid || 0.03) + 0.06; if (d < need && d > 1e-6) { p.x += dx / d * (need - d); p.z += dz / d * (need - d); p.steer = 1; moved = true; } }); }); return moved; };
  if (!push()) return;
  for (let it = 0; it < 4; it++) {
    const near = list.map((p, i) => list.slice(Math.max(0, i - 4), i + 5).some(o => o.steer));
    const nx = list.map((p, i) => near[i] && i > 0 && i < list.length - 1 ? (list[i - 1].x + p.x * 2 + list[i + 1].x) / 4 : p.x), nz = list.map((p, i) => near[i] && i > 0 && i < list.length - 1 ? (list[i - 1].z + p.z * 2 + list[i + 1].z) / 4 : p.z);
    list.forEach((p, i) => { p.x = nx[i]; p.z = nz[i]; });
    push();
  }
  list.forEach((p, i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
}
const siteOff = new Map(), bridgeLiftC = new Map();
function bridgeLift(q, r) {
  const key = q + ',' + r; if (bridgeLiftC.has(key)) return bridgeLiftC.get(key);
  let v = 0;
  if (curMap && curWater && wgrid) { const [x, z] = hx(q, r); let W = -9; for (let a = 0; a < 12 && W <= -9; a++) for (const [dx, dz] of [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) W = Math.max(W, wAt(x + dx * a, z + dz * a)); if (W > -9) v = W + 0.21; }
  bridgeLiftC.set(key, v); return v;
}
function drySpot(cx, cz, rf) {
  const wetAt = (x, z) => wAt(x, z) > H(x, z) - 0.03;
  const wet = (x, z) => { let n = wetAt(x, z) ? 3 : 0; for (let a = 0; a < 8; a++) if (wetAt(x + Math.cos(a * 0.785) * rf, z + Math.sin(a * 0.785) * rf)) n++; for (let a = 0; a < 8; a++) if (wetAt(x + Math.cos(a * 0.785 + 0.39) * rf * 0.55, z + Math.sin(a * 0.785 + 0.39) * rf * 0.55)) n++; return n; };
  let best = [cx, cz], bw = wet(cx, cz); if (!bw) return best;
  for (const r of [0.12, 0.24, 0.36, 0.48, 0.6, 0.75, 0.9]) for (let a = 0; a < 16; a++) { const x = cx + Math.cos(a * 0.3927) * r, z = cz + Math.sin(a * 0.3927) * r, w = wet(x, z); if (w < bw) { bw = w; best = [x, z]; } }
  return best;
}
const chanW = Q => Math.min(0.36, 0.024 * Math.sqrt(Math.max(1, Q))), chanD = Q => 0.16 * Math.pow(Math.max(1, Q) / 150, 0.4);
function wlRaw(x, z) {
  const [q, r] = cubeRound(...toFrac(x, z));
  const at = (qq, rr) => { if (E.inB(qq, rr)) return thW[E.I(qq, rr)]; const d = Math.max(Math.abs(qq), Math.abs(rr), Math.abs(qq + rr)), k = R / d; const [a, b] = cubeRound(qq * k, rr * k); return E.inB(a, b) ? thW[E.I(a, b)] : 0; };
  let ws = 0, hs = 0;
  for (const [dq, dr] of [[0, 0], ...E.DIRS]) { const [cx, cz] = hx(q + dq, r + dr), w = Math.max(0, 1.12 - Math.hypot(x - cx, z - cz) / (S * SQ3)), w2 = w * w; ws += w2; hs += w2 * at(q + dq, r + dr); }
  return ws ? hs / ws : 0;
}
function H(x, z) {
  const u = Math.min(GN - 1.001, Math.max(0, axF(x))), v = Math.min(GN - 1.001, Math.max(0, axF(z)));
  const x0 = Math.floor(u), z0 = Math.floor(v), fx = u - x0, fz = v - z0, i = z0 * GN + x0;
  return hgrid[i] * (1 - fx) * (1 - fz) + hgrid[i + 1] * fx * (1 - fz) + hgrid[i + GN] * (1 - fx) * fz + hgrid[i + GN + 1] * fx * fz;
}
// water surface under a point, or -9 if dry
function wAt(x, z) {
  if (!wgrid) return -9;
  const u = Math.min(GN - 1.001, Math.max(0, axF(x))), v = Math.min(GN - 1.001, Math.max(0, axF(z)));
  const i = Math.floor(v) * GN + Math.floor(u);
  return Math.max(wgrid[i], wgrid[i + 1], wgrid[i + GN], wgrid[i + GN + 1]);
}
function unitH(x, z) {
  const [q, r] = toHex(x, z);
  if (E.inB(q, r) && curMap.t[E.I(q, r)] === E.BRIDGE) return 0.18;
  return Math.max(H(x, z), wAt(x, z) - 0.04);
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function chaikin(p, n) { for (let k = 0; k < n; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; } return p; }
function resampleS(p, step) {
  const out = [{ x: p[0][0], z: p[0][1], s: 0 }]; let s = 0, carry = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); let t = step - carry;
    while (t <= l) { out.push({ x: ax + (bx - ax) * t / l, z: az + (bz - az) * t / l, s: s + t }); t += step; }
    carry = l - (t - step); s += l;
  }
  out.forEach((p2, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p2.tx = (b.x - a.x) / l; p2.tz = (b.z - a.z) / l; });
  return out;
}
const inMap = (x, z) => { const [q, r] = toHex(x, z); return E.inB(q, r); };
const cellAt = (x, z) => { const [q, r] = toHex(x, z); return E.inB(q, r) ? curMap.t[E.I(q, r)] : -1; };
// the river, its burns and the lochans: centre lines with a water level along them
function buildWaterways(m) {
  const W = { main: [], burns: [], lochs: [], fords: [] };
  const f = m.fine; if (!f || !f.stemCells) return W;
  const lochs = new Set(m.lochSet || []);
  f.stemCells.forEach((cells, si) => {
    if (cells.length < 3) return;
    let P = cells.map(c => [AX[c % GN], AX[(c / GN) | 0]]);
    for (let it = 0; it < 3; it++) P = P.map((p, i) => i === 0 || i === P.length - 1 ? p : [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4]);
    const pts = resampleS(chaikin(P, 2), 0.1), s0 = W.main.length;
    pts.forEach(p => { const k = Math.round(axF(p.z)) * GN + Math.round(axF(p.x)), t = cellAt(p.x, p.z), [q, r] = toHex(p.x, p.z);
      p.inMap = t >= 0; p.ford = t === E.FORD && m.bar && E.inB(q, r) && m.bar[E.I(q, r)] ? 1 : 0; p.bridge = t === E.BRIDGE; p.loch = p.inMap && lochs.has(q + ',' + r);
      p.W = f.W[k] > -9 ? f.W[k] : f.h[k]; p.wid = Math.max(0.1, f.half[k] || 0.1); p.dep = f.dep[k] || 0.05; p.fw = 0.74; p.foam = f.foam[k] || 0; });
    pts.forEach((p, i) => { let s = 0, n = 0; for (let j = i - 5; j <= i + 5; j++) if (pts[j]) { s += pts[j].ford; n++; } p.fd = s / n; });
    for (let i = 0; i < pts.length; i++) if (pts[i].ford && (!pts[i - 1] || !pts[i - 1].ford)) { let j = i; while (pts[j + 1] && pts[j + 1].ford) j++; W.fords.push(pts[(i + j) >> 1].s + (si ? 1e4 : 0)); i = j; }
    pts.forEach(p => { if (si) p.s += 1e4; W.main.push(p); });
    if (si === 0) W.nA0 = W.main.length;
  });
  W.main.forEach(p => { p.dF = Math.min(99, ...W.fords.map(c => Math.abs(c - p.s))); });
  return W;
}
const lochR = (l, a) => l.r * (1 + 0.16 * Math.sin(3 * a + l.ph) + 0.09 * Math.sin(5 * a + l.ph * 2));
// heights on the mesh grid: base glen, crags where the ground climbs hard, then the water cuts in
// drawn in steps (a generator) so the game can keep animating while it works; carveTerrain runs it straight through
function carveTerrain(m, WW) {
  try { const u = new URLSearchParams(location.search); if (u.has('rain')) globalThis.RF_RAIN = +u.get('rain'); } catch (e) {} const it = carveTerrainG(m, WW); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
function* carveTerrainG(m, WW) {
  // The engine shaped the ground and ran the rain over it; here it is only drawn.
  const f = m.fine; if (!f || f.GN !== GN) throw new Error('fine grid mismatch');
  const N = GN * GN, h = Float32Array.from(f.h), W = Float32Array.from(f.W), lake = f.lake, lakes = f.lakes, lv = f.lv, half = f.half, dep = Float32Array.from(f.dep), rec = f.rec, slope = f.slope, foam = f.foam, q = f.q, acc = f.acc;
  const ixOf = k => k % GN, izOf = k => (k / GN) | 0, NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const dist = (a, b) => Math.hypot(AX[ixOf(a)] - AX[ixOf(b)], AX[izOf(a)] - AX[izOf(b)]);
  const box = (x, z, rad, fn) => { const x0 = Math.max(0, Math.floor(axF(x - rad))), x1 = Math.min(GN - 1, Math.ceil(axF(x + rad))), z0 = Math.max(0, Math.floor(axF(z - rad))), z1 = Math.min(GN - 1, Math.ceil(axF(z + rad))); for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) fn(iz * GN + ix, AX[ix], AX[iz]); };
  const spcAt = k => { const ix = ixOf(k), iz = izOf(k); return Math.max(AX[Math.min(GN - 1, ix + 1)] - AX[ix], AX[ix] - AX[Math.max(0, ix - 1)], AX[Math.min(GN - 1, iz + 1)] - AX[iz], AX[iz] - AX[Math.max(0, iz - 1)]); };
  const keepDry = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (keepDry[k] && lake[k] < 0) W[k] = -9;
  yield 0;
  // the surface, point by point. Standing water: its level, the waterline where the ground rises out of it.
  const vy = new Float32Array(N).fill(-9), vd = new Float32Array(N).fill(-1), vf = new Float32Array(N), vfx = new Float32Array(N), vfz = new Float32Array(N);
  yield 0;
  // how wadeable the water is at each point (1 = the most a man on foot can wade), from the engine's rules
  const wad = f.wad || new Float32Array(N), vw = new Float32Array(N);
  for (let k = 0; k < N; k++) if (lake[k] >= 0) { vy[k] = lv[k]; vd[k] = Math.max(0.002, lv[k] - h[k]); vw[k] = wad[k]; }
  for (let k = 0; k < N; k++) {
    if (lake[k] >= 0) continue; const ix = ixOf(k), iz = izOf(k);
    for (const [dx, dz] of NB) { const nx = ix + dx, nz = iz + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue; const n = nz * GN + nx; if (lake[n] < 0) continue; const c = Math.min(-0.002, lv[n] - h[k]); if (c > vd[k]) { vd[k] = c; vy[k] = lv[n]; } }
  }
  yield 0;
  // Running water: the line it runs along (cell to cell downhill, eased round the grid's corners), and a band of
  // its own width around that line, deepest in the middle.
  const isCh = k => W[k] > -9 && lake[k] < 0;
  const px = new Float32Array(N), pz = new Float32Array(N), donor = new Int32Array(N).fill(-1), nIn = new Uint8Array(N);
  for (let k = 0; k < N; k++) { px[k] = AX[ixOf(k)]; pz[k] = AX[izOf(k)]; }
  for (let k = 0; k < N; k++) if (isCh(k) && rec[k] >= 0) { const r = rec[k]; nIn[r]++; if (donor[r] < 0 || acc[k] > acc[donor[r]]) donor[r] = k; }
  for (let it = 0; it < 10; it++) {
    const qx = px.slice(), qz = pz.slice();
    for (let k = 0; k < N; k++) {
      if (!isCh(k)) continue; const r = rec[k], u = donor[k];
      if (r < 0 || u < 0 || nIn[k] > 1 || !isCh(r)) continue;
      px[k] = 0.5 * qx[k] + 0.25 * (qx[u] + qx[r]); pz[k] = 0.5 * qz[k] + 0.25 * (qz[u] + qz[r]);
    }
  }
  yield 0;
  // water can only step between grid points in eight directions, so on an even slope a burn runs ruler-straight along
  // a grid line; the course is set wandering gently either side of that line on gentler ground (steep runs stay straight)
  for (let k = 0; k < N; k++) {
    if (!isCh(k) || rec[k] < 0) continue; const r = rec[k], dx = px[r] - px[k], dz = pz[r] - pz[k], l = Math.hypot(dx, dz) || 1;
    const amp = 0.13 * (1 - sstep(0.18, 0.45, slope[k])) * Math.min(1, 0.4 + half[k] * 4), o = (vnoise(px[k] * 0.75, pz[k] * 0.75, 301) - 0.5) * 2 * amp;
    px[k] += -dz / l * o; pz[k] += dx / l * o;
  }
  const MINH = 0.065;
  for (let k = 0; k < N; k++) {
    if (!isCh(k)) continue; const r = rec[k]; if (r < 0) continue;
    const toLake = lake[r] >= 0, rCh = isCh(r);
    const ax = px[k], az = pz[k], bx = rCh ? px[r] : AX[ixOf(r)], bz = rCh ? pz[r] : AX[izOf(r)];
    const ha = Math.max(MINH, half[k]), hb = rCh ? Math.max(MINH, half[r]) : ha, Wa = W[k], Wb = rCh ? W[r] : toLake ? lv[r] : W[k], da = dep[k], db = rCh ? dep[r] : da, wa = wad[k], wb = rCh || toLake ? wad[r] : wa;
    const sx = bx - ax, sz = bz - az, L2 = sx * sx + sz * sz || 1e-9, L = Math.sqrt(L2), fx = sx / L, fz = sz / L, sp = Math.min(1.5, 0.3 + Math.sqrt(slope[k]) * 1.2);
    box((ax + bx) / 2, (az + bz) / 2, L / 2 + Math.max(ha, hb) + 0.14, (n, x, z) => {
      if (keepDry[n]) return;
      const t = Math.max(0, Math.min(1, ((x - ax) * sx + (z - az) * sz) / L2)), d = Math.hypot(x - ax - sx * t, z - az - sz * t);
      const hh = ha + (hb - ha) * t, ww = Wa + (Wb - Wa) * t, dd = Math.max(0.006, da + (db - da) * t), val = dd * (1 - d / hh);
      if (val <= vd[n]) return;
      vd[n] = val; vy[n] = ww; vw[n] = wa + (wb - wa) * t; vf[n] = foam[k] * (val > 0 ? 1 : 0.5); vfx[n] = fx * sp; vfz[n] = fz * sp;
    });
  }
  yield 0;
  // the bed under running water lies below its surface, as deep as the water is there
  for (let k = 0; k < N; k++) if (vd[k] > 0 && lake[k] < 0 && vy[k] > -9) h[k] = Math.min(h[k], vy[k] - vd[k]);
  yield 0;
  // the waterline eased: near the edge each point's depth is blended with its neighbours', so where a channel's
  // band meets a loch's shore, or two bands meet, the line runs on smoothly instead of notching
  for (let pass = 0; pass < 2; pass++) {
    const v0 = vd.slice();
    for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) {
      const k = iz * GN + ix; if (vy[k] <= -9 || Math.abs(v0[k]) > 0.04) continue;
      let sm = 0, n = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = k + dz * GN + dx; if (vy[j] <= -9) continue; sm += Math.max(-0.06, Math.min(0.06, v0[j])); n++; }
      vd[k] = 0.5 * v0[k] + 0.5 * sm / n;
    }
  }
  yield 0;
  // the running surface eased between neighbours so it bends instead of folding where bands of different level meet
  for (let pass = 0; pass < 3; pass++) {
    const y0 = vy.slice();
    for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) {
      const k = iz * GN + ix; if (y0[k] <= -9 || lake[k] >= 0) continue;
      let sm = 0, n = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = k + dz * GN + dx; if (y0[j] <= -9) continue; sm += y0[j]; n++; }
      vy[k] = 0.4 * y0[k] + 0.6 * sm / n;
    }
  }
  yield 0;
  // the ground meets the water where the waterline says: under the water it lies below the surface, and at the
  // first point past the edge it rises no faster than the waterline does, so the bank never cuts the edge into teeth
  for (let k = 0; k < N; k++) if (vy[k] > -9 && (vd[k] > 0 || vd[k] > -0.2)) h[k] = Math.min(h[k], vy[k] - vd[k]);
  yield 0;
  // quads split along the wet diagonal, so water running corner to corner stays joined
  const flip = new Uint8Array(N);
  for (let iz = 0; iz < GN - 1; iz++) for (let ix = 0; ix < GN - 1; ix++) {
    const i = iz * GN + ix, a = vd[i] > 0, b = vd[i + 1] > 0, c = vd[i + GN] > 0, d = vd[i + GN + 1] > 0;
    if (a && d && !(b && c)) flip[i] = 1;
  }
  yield 0;
  // across a ford the bed rises into a pale gravel bar, the water thin and broken over it
  const vb = new Float32Array(N);
  (WW.fords || []).forEach(fs => {
    if (!WW.main.length) return; const p = WW.main.reduce((a, b) => Math.abs(b.s - fs) < Math.abs(a.s - fs) ? b : a), nx = -p.tz, nz = p.tx, R0 = p.wid + 0.3;
    box(p.x, p.z, R0 + 0.1, (k, x, z) => { if (vy[k] <= -9) return; const dx = x - p.x, dz = z - p.z, al = dx * p.tx + dz * p.tz, ac = dx * nx + dz * nz; if (Math.abs(ac) > R0) return; const u = Math.min(1, Math.abs(al) / 0.3), w = (1 - u * u) * (1 - Math.max(0, Math.abs(ac) - p.wid) / 0.3); if (w > 0) { vb[k] = Math.max(vb[k], w); vf[k] = Math.min(vf[k], 0.15); } });
  });
  yield 0;
  // how far each point is from the waterline (its depth over how fast depth changes there), for the white edge
  const vs = new Float32Array(N).fill(-1);
  for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) {
    const k = iz * GN + ix; if (vy[k] <= -9) continue;
    const a = vy[k - 1] > -9 ? vd[k - 1] : vd[k], b = vy[k + 1] > -9 ? vd[k + 1] : vd[k], c = vy[k - GN] > -9 ? vd[k - GN] : vd[k], d = vy[k + GN] > -9 ? vd[k + GN] : vd[k];
    const gx = (b - a) / (AX[ix + 1] - AX[ix - 1]), gz = (d - c) / (AX[iz + 1] - AX[iz - 1]), g = Math.max(0.06, Math.hypot(gx, gz));
    vs[k] = Math.max(-0.4, Math.min(0.4, vd[k] / g));
  }
  yield 0;
  // how wide the water is here: the furthest-from-shore point nearby, spread across the water; the edges are drawn in proportion to it
  let hw = Float32Array.from(vs);
  for (let it = 0; it < 7; it++) { yield 0; const nh = hw.slice(); for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) { const k = iz * GN + ix; if (vy[k] <= -9) continue; for (const o of [-1, 1, -GN, GN]) if (vy[k + o] > -9 && hw[k + o] > nh[k]) nh[k] = hw[k + o]; } hw = nh; }
  yield 0;
  // eased so the colour changes along a river over a few strides, never in steps
  for (let it = 0; it < 4; it++) { const v0 = vw.slice(); for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) { const k = iz * GN + ix; if (vy[k] <= -9) continue; let sm = v0[k] * 2, n = 2; for (const o of [-1, 1, -GN, GN]) if (vy[k + o] > -9) { sm += v0[k + o]; n++; } vw[k] = sm / n; } }
  const HW = [], WA = [];
  const P = [], DA = [], FO = [], FL = [], SH = [], idx = [], vmap = new Int32Array(N).fill(-1);
  const vid = k => { if (vmap[k] >= 0) return vmap[k]; const id = P.length / 3; vmap[k] = id; P.push(AX[ixOf(k)], vy[k] > -9 ? vy[k] : h[k] - 0.05, AX[izOf(k)]); DA.push(vy[k] > -9 ? vd[k] : -1); SH.push(vs[k]); HW.push(Math.max(0, hw[k])); WA.push(vw[k]); FO.push(vf[k] + Math.round(vb[k] * 100) * 10); FL.push(vfx[k], vfz[k]); return id; };
  for (let iz = 0; iz < GN - 1; iz++) for (let ix = 0; ix < GN - 1; ix++) {
    const i = iz * GN + ix, a = i, b = i + 1, c = i + GN, d = i + GN + 1;
    const tri = (p0, p1, p2) => { if (vd[p0] <= 0 && vd[p1] <= 0 && vd[p2] <= 0) return; if (vy[p0] <= -9 || vy[p1] <= -9 || vy[p2] <= -9) return; idx.push(vid(p0), vid(p1), vid(p2)); };
    if (flip[i]) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); }
  }
  const wgeo = new THREE.BufferGeometry();
  wgeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wgeo.setAttribute('aDepth', new THREE.Float32BufferAttribute(DA, 1));
  wgeo.setAttribute('aFoam', new THREE.Float32BufferAttribute(FO, 1)); wgeo.setAttribute('aShore', new THREE.Float32BufferAttribute(SH, 1)); wgeo.setAttribute('aVeg', new THREE.Float32BufferAttribute(new Float32Array(SH.length), 1)); wgeo.setAttribute('aHW', new THREE.Float32BufferAttribute(HW, 1)); wgeo.setAttribute('aWad', new THREE.Float32BufferAttribute(WA, 1)); wgeo.setAttribute('aFlow', new THREE.Float32BufferAttribute(FL, 2)); wgeo.setIndex(idx);
  yield 0;
  // what the rest of the game reads: the ground, the water level at each point
  const wg = new Float32Array(N).fill(-9);
  for (let k = 0; k < N; k++) if (vd[k] > 0 && vy[k] > -9) wg[k] = vy[k];
  const shore = [], wd = new Float32Array(N).fill(9), wh = new Float32Array(N).fill(9), wty = new Uint8Array(N);
  {
    const heap = [], lvl = new Float32Array(N);
    const hpush = (k, d) => { heap.push([d, k]); let i = heap.length - 1; while (i > 0) { const pa = (i - 1) >> 1; if (heap[pa][0] <= heap[i][0]) break; [heap[pa], heap[i]] = [heap[i], heap[pa]]; i = pa; } };
    const hpop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r2 = l + 1; let mi = i; if (l < heap.length && heap[l][0] < heap[mi][0]) mi = l; if (r2 < heap.length && heap[r2][0] < heap[mi][0]) mi = r2; if (mi === i) break; [heap[mi], heap[i]] = [heap[i], heap[mi]]; i = mi; } } return top; };
    for (let k = 0; k < N; k++) if (wg[k] > -9) { wd[k] = 0; lvl[k] = wg[k]; wty[k] = lake[k] >= 0 ? 0 : q[k] > 20 ? 1 : 2; hpush(k, 0); }
    let pops = 0;
    while (heap.length) {
      if (++pops % 5000 === 0) yield 0;
      const [d, k] = hpop(); if (d > wd[k] || d > 1.4) continue; const ix = ixOf(k), iz = izOf(k);
      for (const [dx, dz] of NB) { const nx = ix + dx, nz = iz + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue; const n = nz * GN + nx, nd = d + dist(k, n); if (nd < wd[n]) { wd[n] = nd; lvl[n] = lvl[k]; wty[n] = wty[k]; hpush(n, nd); } }
    }
    for (let k = 0; k < N; k++) wh[k] = h[k] - lvl[k];
    for (let k = 0; k < N; k++) {
      if (wd[k] < 0.03 || wh[k] > 0.05) continue; const ty = wty[k], band = [0.5, 0.3, 0.12][ty]; if (wd[k] > band) continue;
      if (E.hash(k, 77) % [6, 11, 28][ty] === 0) shore.push([AX[ixOf(k)], AX[izOf(k)]]);
    }
  }
  globalThis.__sim = { N, lakes: lakes.length, partial: lakes.filter(l => !l.full).length, wet: W.filter(v => v > -9).length, tris: idx.length / 3 };
  WW.burns = []; WW.lochs = [];
  const dM = new Float32Array(N).fill(99), iM = new Int32Array(N).fill(-1);
  WW.main.forEach((p, j) => box(p.x, p.z, 1.4, (k, x, z) => { const d = Math.hypot(x - p.x, z - p.z); if (d < dM[k]) { dM[k] = d; iM[k] = j; } }));
  return { h, wg, vs, vmap, flip, wgeo, dM, iM, dB: new Float32Array(N).fill(99), iB: new Int32Array(N).fill(-1), BP: [], lakeGeos: [], shore, wd, wh, wty, sim: { W, q, lake, acc, rec, slope } };
}
// autumn in the glen: olive floor, gold grass, rust bracken, heather and grey rock up high
const PAL = {
  floor: ['#8f8152', '#a08e58'], wet: '#7d7a4e', gold: ['#bd8b52', '#caa377'], bracken: ['#ab7240', '#8e5b31'], heather: ['#6b5354', '#715945'],
  rock: ['#7c7670', '#9e968c'], pale: '#c9c8d3', far: '#767e99', forest: '#4f4331', hill: ['#6f5552', '#7d6250'], marsh: '#857650', camp: '#a8946a', bed: ['#8c867e', '#6f6a64']
};
const PAINT_C3 = new THREE.Color();
// ---- loch plants: native water plants placed by what the water does at each point ----
// bottle sedge and water horsetail in the shallow fringe of gentle shores, white water-lily rafts in sheltered bays,
// common reed where burns enter a loch and on its flat shores, bogbean-like pads in bog pools. Autumn colours.
const plantGeos = {};
function bladeClump(key, n, hMin, hMax, lean, w, cols, plume) {
  if (plantGeos[key]) return plantGeos[key];
  const P = [], C = [], [cb, cm, ct] = cols.map(c => new THREE.Color(c)), pc = plume ? new THREE.Color(plume) : null;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r0 = 0.008 + (i % 4) * 0.007, x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0, h = hMin + ((i * 37) % 13) / 12 * (hMax - hMin), ln = lean * (0.4 + (i % 3) * 0.3);
    const nx = -Math.sin(a) * w, nz = Math.cos(a) * w, tx = x0 + Math.cos(a) * ln, tz = z0 + Math.sin(a) * ln, mx = x0 + Math.cos(a) * ln * 0.35, mz = z0 + Math.sin(a) * ln * 0.35;
    P.push(x0 - nx, 0, z0 - nz, x0 + nx, 0, z0 + nz, mx + nx * 0.6, h * 0.55, mz + nz * 0.6, x0 - nx, 0, z0 - nz, mx + nx * 0.6, h * 0.55, mz + nz * 0.6, mx - nx * 0.6, h * 0.55, mz - nz * 0.6, mx - nx * 0.6, h * 0.55, mz - nz * 0.6, mx + nx * 0.6, h * 0.55, mz + nz * 0.6, tx, h, tz);
    [cb, cb, cm, cb, cm, cm, cm, cm, ct].forEach(c => C.push(c.r, c.g, c.b));
    if (pc && i % 2 === 0) { // a feathery plume nodding at the top of a reed
      const px = tx + Math.cos(a) * 0.02, pz = tz + Math.sin(a) * 0.02;
      P.push(tx - nx * 2.2, h - 0.01, tz - nz * 2.2, tx + nx * 2.2, h - 0.01, tz + nz * 2.2, px, h + 0.055, pz);
      [pc, pc, pc].forEach(c => C.push(c.r, c.g, c.b));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  return (plantGeos[key] = g);
}
function horsetailGeo() {
  if (plantGeos.horse) return plantGeos.horse;
  const P = [], C = [], lo = new THREE.Color('#3c4526'), hi = new THREE.Color('#7d7a44'), band = new THREE.Color('#2b2a1a');
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, r0 = 0.01 + (i % 3) * 0.012, x = Math.cos(a) * r0, z = Math.sin(a) * r0, h = 0.14 + ((i * 29) % 9) / 100, w = 0.004, nx = -Math.sin(a) * w, nz = Math.cos(a) * w;
    for (let s = 0; s < 3; s++) { // a jointed stem: three segments, dark at each joint
      const y0 = h * s / 3, y1 = h * (s + 1) / 3 - 0.006, c0 = s ? band : lo, c1 = s === 2 ? hi : lo;
      P.push(x - nx, y0, z - nz, x + nx, y0, z + nz, x + nx, y1, z + nz, x - nx, y0, z - nz, x + nx, y1, z + nz, x - nx, y1, z - nz);
      [c0, c0, c1, c0, c1, c1].forEach(c => C.push(c.r, c.g, c.b));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  return (plantGeos.horse = g);
}
function padGeo() {
  if (plantGeos.pad) return plantGeos.pad;
  // a round leaf with the lily's notch cut to its centre, lying flat
  const P = [], n = 14;
  for (let i = 0; i < n; i++) { if (i === 0) continue; const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; P.push(0, 0, 0, Math.cos(a1), 0, Math.sin(a1), Math.cos(a0), 0, Math.sin(a0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return (plantGeos.pad = g);
}
function buildWaterPlants(m, C) {
  const grp = new THREE.Group(); if (!C.vs || !C.sim) return grp;
  const N = GN * GN, lake = C.sim.lake, lakes = (m.fine && m.fine.lakes) || [], vs = C.vs, wgr = C.wg, hg = C.h, moss = m.arch === 'moss';
  const rnd = E.rng(E.hash(m.seed, 'lochplants')), R1 = () => (rnd() % 1000) / 1000;
  const sedge = [], horse = [], reed = [], pads = [];
  // where a burn runs into standing water, silt builds out and reeds take hold
  const mouth = new Uint8Array(N);
  for (let k = 0; k < N; k++) { const r = C.sim.rec[k]; if (r >= 0 && lake[k] < 0 && lake[r] >= 0 && C.sim.q[k] > 1.5) { const x0 = AX[k % GN], z0 = AX[(k / GN) | 0]; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const ix = (k % GN) + a, iz = ((k / GN) | 0) + b; if (ix < 0 || iz < 0 || ix >= GN || iz >= GN) continue; if (Math.hypot(AX[ix] - x0, AX[iz] - z0) < 0.55) mouth[iz * GN + ix] = 1; } } }
  const dryAtP = (x, z) => wAt(x, z) <= -9;
  const shelter = (x, z) => { let d = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (dryAtP(x + Math.cos(a) * 0.75, z + Math.sin(a) * 0.75)) d++; } return d / 12; };
  for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) {
    const k = iz * GN + ix, x = AX[ix], z = AX[iz]; if (Math.abs(x) > 15 || Math.abs(z) > 15 || wgr[k] <= -9) continue;
    const dep = wgr[k] - hg[k], s = vs[k], li = lake[k], L = li >= 0 ? lakes[li] : null;
    // running water: plants hold on only where the current is weak (stream power: flow times slope), and only along
    // the channel's edges, never across its middle
    // a small pool a burn runs straight through is running water too
    const through = L && L.area < 1.2 && C.sim.acc[k] > 12;
    if (!L || through) { const q = Math.max(C.sim.q[k], through ? C.sim.acc[k] : 0), pw = q * Math.max(0.005, C.sim.slope[k]), hw = Math.max(0.065, 0.025 * Math.sqrt(q)); if (pw > 0.2 || s > 0.3 * hw) continue; }
    const gs = Math.hypot(hg[k + 1] - hg[k - 1], hg[k + GN] - hg[k - GN]) / 0.24;
    const n1 = vnoise(x * 1.4, z * 1.4, 401), n2 = vnoise(x * 2.2, z * 2.2, 402), n3 = vnoise(x * 1.1, z * 1.1, 403), n4 = vnoise(x * 1.7, z * 1.7, 404);
    const jit = () => [x + (R1() - 0.5) * 0.11, z + (R1() - 0.5) * 0.11];
    // sedge: the shallow fringe of a gentle shore, in clumps
    const belt = n1 > 0.48 ? 1 - Math.max(0, s) / 0.1 : 0;
    if (s > -0.03 && s < 0.1 && dep < 0.06 && gs < 0.5 && belt > 0) { const nb = Math.round(belt * (n1 > 0.64 ? 2 : 1) + R1() * 0.4); for (let i = 0; i < nb; i++) sedge.push(jit()); }
    // horsetail: a little further out, in its own patches
    if (L && !through && s > 0.035 && s < 0.17 && dep < 0.09 && gs < 0.6 && n2 > 0.66) { horse.push(jit()); if (n2 > 0.72) horse.push(jit()); }
    // reedbeds: at burn mouths, and on flat shores of bigger lochs
    if (L && !through && L.area > 2 && s > -0.03 && s < 0.14 && dep < 0.07 && ((mouth[k] && n4 > 0.38) || (gs < 0.25 && n4 > 0.62))) { const nb = 1 + Math.round((1 - Math.max(0, s) / 0.14) * 1.5); for (let i = 0; i < nb; i++) reed.push(jit()); }
    // lily rafts: still, sheltered water a little way out; small leaves in bog pools
    if (L && !through && (L.area > 0.35 || moss) && s > 0.06 && s < 0.6 && dep > 0.03 && dep < 0.38 && n3 > 0.44) {
      const sh = shelter(x, z); if (sh < 0.3 && !(moss && L.area < 1)) continue;
      const nn = 3 + (R1() * (n3 > 0.6 ? 5 : 3) | 0); for (let i = 0; i < nn; i++) { const [px, pz] = jit(); if (!dryAtP(px, pz)) pads.push([px, pz, moss && L.area < 1 ? 0.6 : 1]); }
    }
  }
  const mm = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  // the water among stems: one field over the whole water, summed from every clump standing in it and blurred, so a belt
  // reads as one shaded, still margin and single clumps as soft patches; the water shader darkens there and drops its white edge
  if (C.vmap && C.wgeo && C.wgeo.getAttribute('aVeg')) {
    const dens = new Float32Array(N);
    [[sedge, 0.12, 0.5], [horse, 0.1, 0.4], [reed, 0.15, 0.6]].forEach(([list, rr, wt]) => list.forEach(([x, z]) => {
      if (wAt(x, z) <= -9) return; const ix0 = Math.round(axF(x)), iz0 = Math.round(axF(z));
      for (let b2 = -2; b2 <= 2; b2++) for (let a2 = -2; a2 <= 2; a2++) { const ix = ix0 + a2, iz = iz0 + b2; if (ix < 0 || iz < 0 || ix >= GN || iz >= GN) continue; const d = Math.hypot(AX[ix] - x, AX[iz] - z); if (d < rr * 1.8) dens[iz * GN + ix] += wt * (1 - d / (rr * 1.8)); }
    }));
    for (let pass = 0; pass < 2; pass++) { const t = dens.slice(); for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) { const k = iz * GN + ix; dens[k] = (4 * t[k] + 2 * (t[k - 1] + t[k + 1] + t[k - GN] + t[k + GN]) + t[k - GN - 1] + t[k - GN + 1] + t[k + GN - 1] + t[k + GN + 1]) / 16; } }
    const av = C.wgeo.getAttribute('aVeg');
    for (let k = 0; k < N; k++) { const id = C.vmap[k]; if (id >= 0) av.setX(id, Math.min(1, dens[k] * 1.6)); }
    av.needsUpdate = true;
  }
  const stand = (geo, list, scl, cap) => {
    const L2 = list.slice(0, cap); if (!L2.length) return;
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), L2.length);
    L2.forEach(([x, z], i) => { const hh = E.hash(i, x * 1000 | 0, 77) >>> 0, sc = scl * (0.75 + (hh % 50) / 100); e3.set(((hh >>> 8) % 20 - 10) / 120, (hh >>> 4) % 628 / 100, ((hh >>> 12) % 20 - 10) / 120); q4.setFromEuler(e3); mm.compose(p3.set(x, H(x, z) - 0.006, z), q4, v3.set(sc, sc * (0.85 + ((hh >>> 16) % 30) / 100), sc)); im.setMatrixAt(i, mm); });
    grp.add(im);
  };
  stand(bladeClump('sedge', 14, 0.17, 0.27, 0.05, 0.007, ['#4c4122', '#94763a', '#caa45c']), sedge, 1, 5000);
  stand(horsetailGeo(), horse, 1, 3000);
  stand(bladeClump('reed', 10, 0.3, 0.4, 0.04, 0.006, ['#5a4a2a', '#9c8452', '#c2a878'], '#b39a72'), reed, 1, 3000);
  if (pads.length) {
    const P2 = pads.slice(0, 4000), im = new THREE.InstancedMesh(padGeo(), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), P2.length), col = new THREE.Color();
    const greens = ['#3f5228', '#4e5f2c', '#66652f', '#7f6c30', '#8a5f2a'];
    P2.forEach(([x, z, k2], i) => { const hh = E.hash(i, z * 1000 | 0, 78) >>> 0, sc = (0.028 + (hh % 30) / 1000) * k2; e3.set(0, (hh >>> 5) % 628 / 100, 0); q4.setFromEuler(e3); mm.compose(p3.set(x, wAt(x, z) + 0.004, z), q4, v3.set(sc, 1, sc)); im.setMatrixAt(i, mm); im.setColorAt(i, col.set(greens[(hh >>> 11) % greens.length])); });
    grp.add(im);
  }
  globalThis.__plants = { sedge: sedge.length, horse: horse.length, reed: reed.length, pads: pads.length };
  return grp;
}
let rushG = null;
function rushGeo() {
  if (rushG) return rushG;
  const P = [], C = [], base = new THREE.Color('#3f4c24'), mid = new THREE.Color('#5d6a34'), tip = new THREE.Color('#968c52');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996, r0 = 0.012 + (i % 3) * 0.008, x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0, h = 0.17 + ((i * 37) % 11) / 100, lean = 0.025 + (i % 4) * 0.012;
    const w = 0.011, nx = -Math.sin(a) * w, nz = Math.cos(a) * w, tx = x0 + Math.cos(a) * lean, tz = z0 + Math.sin(a) * lean, mx = x0 + Math.cos(a) * lean * 0.35, mz = z0 + Math.sin(a) * lean * 0.35;
    P.push(x0 - nx, 0, z0 - nz, x0 + nx, 0, z0 + nz, mx + nx * 0.6, h * 0.55, mz + nz * 0.6, x0 - nx, 0, z0 - nz, mx + nx * 0.6, h * 0.55, mz + nz * 0.6, mx - nx * 0.6, h * 0.55, mz - nz * 0.6, mx - nx * 0.6, h * 0.55, mz - nz * 0.6, mx + nx * 0.6, h * 0.55, mz + nz * 0.6, tx, h, tz);
    [base, base, mid, base, mid, mid, mid, mid, tip].forEach(c => C.push(c.r, c.g, c.b));
  }
  rushG = new THREE.BufferGeometry(); rushG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rushG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); rushG.computeVertexNormals();
  return rushG;
}
// fescue tussocks: a few solid blades per tuft, one instanced draw, swaying in the vertex shader;
// thick on grass and marsh, thinner on hills and in the woods, none on water, tracks, camps or crags.
// They shrink away with distance from the camera so the far moor just reads as broken colour.
const grassU = { time: { value: 0 } }; let tuftMesh = null;
const tuftGeo = (() => {
  const P = [], T = [], N = 12;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 * 1.618, lean = 0.45 + (i % 3) * 0.2, h = 0.55 + ((i * 37) % 10) / 22, w = 0.13;
    const ca = Math.cos(a), sa = Math.sin(a), px = -sa * w, pz = ca * w;
    const tx = ca * lean * h * 0.55, tz = sa * lean * h * 0.55;
    P.push(px, 0, pz, -px, 0, -pz, tx, h, tz, -px, 0, -pz, px, 0, pz, tx, h, tz); T.push(0, 0, 1, 0, 0, 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(T, 1)); g.computeVertexNormals();
  const nm = g.getAttribute('normal'); for (let i = 0; i < nm.count; i++) nm.setXYZ(i, nm.getX(i) * 0.3, 1, nm.getZ(i) * 0.3); return g;
})();
function buildTufts(m) {
  const r = E.rng(E.hash(m.seed, 'tufts')), pts = [], rnd = () => (r() % 10000) / 10000;
  const DENS = { [E.GRASS]: 1, [E.MARSH]: 0.9, [E.HILL]: 0.55, [E.FOREST]: 0.3 };
  for (let k = 0; k < 24000 && pts.length < 6000; k++) {
    const x = (rnd() - 0.5) * (2 * EXT - 2), z = (rnd() - 0.5) * (2 * EXT - 2);
    const [q, rr] = toHex(x, z), inMap = E.inB(q, rr), t = inMap ? m.t[E.I(q, rr)] : -1;
    const d = inMap ? (DENS[t] || 0) : (Math.hypot(x, z) < EXT - 3 ? 0.35 : 0);
    if (!d || rnd() > d * (0.55 + 0.9 * vnoise(x / 2.2, z / 2.2, 31))) continue;
    if (wAt(x, z) > -1 || wAt(x + 0.25, z) > -1 || wAt(x - 0.25, z) > -1 || wAt(x, z + 0.25) > -1 || wAt(x, z - 0.25) > -1) continue;
    if (lastC && lastC.wd) { const kk = Math.round(axF(z)) * GN + Math.round(axF(x)), wb = [1.1, 0.6, 0.26][lastC.wty[kk]]; if (lastC.wd[kk] < wb && lastC.wh[kk] < 0.12 && rnd() < 0.85 * (1 - lastC.wd[kk] / wb)) continue; }
    const sl = Math.abs(H(x + 0.2, z) - H(x - 0.2, z)) + Math.abs(H(x, z + 0.2) - H(x, z - 0.2)); if (sl > 0.45) continue;
    pts.push([x, z, t]);
  }
  const mat = LV('#ffffff');
  mat.onBeforeCompile = sh => {
    sh.uniforms.gTime = grassU.time;
    // lit like the ground they grow from (both faces are real triangles with an upward normal), so they take the moor's colour
    sh.vertexShader = 'attribute float tip; uniform float gTime;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz;
      float dc = distance(ip, cameraPosition), fade = 1.0 - smoothstep(22.0, 40.0, dc);
      transformed *= fade;
      float sw = sin(gTime * 1.3 + ip.x * 0.7 + ip.z * 0.5) + 0.5 * sin(gTime * 2.9 + ip.x * 1.9 - ip.z * 1.3);
      transformed.x += tip * sw * 0.045 / max(0.3, length(instanceMatrix[0].xyz)); transformed.z += tip * sw * 0.025 / max(0.3, length(instanceMatrix[0].xyz));`);
  };
  const im = new THREE.InstancedMesh(tuftGeo, mat, Math.max(1, pts.length)); im.count = pts.length;
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vs = new THREE.Vector3(), vp = new THREE.Vector3(), tc = new THREE.Color();
  const GOLD = ['#c9a86a', '#b89656', '#d1b47a', '#a8884e', '#bf9a5c'], MARSHC = ['#9a9158', '#8a8450', '#a89a62'], HEATH = ['#8a6a4a', '#9a7650', '#a8884e'];
  pts.forEach(([x, z, t], i) => {
    const hs = E.hash(x * 100 | 0, z * 100 | 0, 3), sc = 0.2 + (hs % 12) / 100;
    ee.set(0, (hs % 628) / 100, 0); qq.setFromEuler(ee);
    mm.compose(vp.set(x, H(x, z) - 0.01, z), qq, vs.set(sc * 1.1, sc * (0.9 + (hs % 5) / 10), sc * 1.1)); im.setMatrixAt(i, mm);
    const pal = t === E.MARSH ? MARSHC : t === E.HILL || t === E.FOREST ? HEATH : GOLD; im.setColorAt(i, tc.set(pal[hs % pal.length]).multiplyScalar(0.84));
  });
  im.receiveShadow = true; im.frustumCulled = false; return im;
}
function paintTerrain(m, C, x, z, ix, iz, col, c2) {
  const k = iz * GN + ix, hh = C.h[k], n = vnoise(x * 0.9, z * 0.9, 3), n2 = vnoise(x * 0.8, z * 0.8, 5) * 0.65 + vnoise(x * 2.1, z * 2.1, 6) * 0.35, n3 = vnoise(x * 0.35, z * 0.35, 8);
  const pick = (a, t) => col.lerp(c2.set(a[0]), 1).lerp(c2.set(a[1]), t), c3 = PAINT_C3;
  let slope = 0;
  if (ix > 0 && iz > 0 && ix < GN - 1 && iz < GN - 1) slope = Math.hypot((C.h[k + 1] - C.h[k - 1]) / (AX[ix + 1] - AX[ix - 1]), (C.h[k + GN] - C.h[k - GN]) / (AX[iz + 1] - AX[iz - 1]));
  const [q, r] = toHex(x, z);
  if (E.inB(q, r)) {
    const t = m.t[E.I(q, r)], ev = Math.max(0, (hh - 0.02) / HSC);
    // by height: floor, gold grass with bracken, heather on top
    pick(PAL.floor, n);
    const g = sstep(0.12, 0.3, ev + (n3 - 0.5) * 0.12), hb = sstep(0.52, 0.72, ev + (n3 - 0.5) * 0.1);
    if (g > 0) col.lerp(c2.set(PAL.gold[n > 0.5 ? 1 : 0]).lerp(c3.set(PAL.bracken[n > 0.5 ? 1 : 0]), sstep(0.42, 0.68, n2)), g);
    if (hb > 0) col.lerp(c2.set(PAL.heather[0]).lerp(c3.set(PAL.heather[1]), n2), hb);
    if (t === E.FOREST) { col.lerp(c2.set(PAL.forest), 0.55); col.lerp(c3.set('#56603a'), 0.4 * sstep(0.45, 0.7, n2)); } // needle litter with moss patches
    else if (t === E.HILL) col.lerp(c2.set(PAL.hill[n > 0.5 ? 1 : 0]), 0.6);
    else if (t === E.MARSH) col.lerp(c2.set(PAL.marsh), 0.5);
    else if (t === E.CAMP || t === E.HAMLET) col.lerp(c2.set(PAL.camp), 0.3);
  } else {
    const a = sstep(0.5, 1.4, hh), b = sstep(2.2, 3.0, hh + (n - 0.5) * 0.6), c = sstep(3.4, 4.2, hh);
    pick(PAL.floor, n); col.lerp(c2.set(PAL.gold[0]).lerp(c3.set(PAL.bracken[n > 0.5 ? 1 : 0]), sstep(0.4, 0.65, n2)), a); col.lerp(c2.set(PAL.heather[0]).lerp(c3.set(PAL.heather[1]), n2), b); col.lerp(c2.set(PAL.rock[0]), c * 0.6);
    col.lerp(c2.set(PAL.far), sstep(13, 24, Math.hypot(x, z)) * 0.7);
  }
  // wet green along the water, rock in the beds
  if (C.iM[k] >= 0) { const p = curWater.main[C.iM[k]], d = C.dM[k];
    if (p.dF < 0.16 && d > p.wid && d < p.wid + 1.1) col.lerp(c2.set('#b8a47a'), (1 - sstep(0.08, 0.16, p.dF)) * (1 - sstep(p.wid + 0.7, p.wid + 1.1, d)) * 0.75); col.lerp(c2.set(PAL.wet), (1 - sstep(p.wid + 0.1, p.fw + 0.3, d)) * 0.5); if (d < p.wid + 0.14) col.lerp(c2.set(PAL.bed[n2 > 0.5 ? 1 : 0]), 0.85 * (1 - sstep(p.wid + 0.08, p.wid + 0.14, d))); }
  if (C.iB[k] >= 0) { const p = C.BP[C.iB[k]], d = C.dB[k]; col.lerp(c2.set(PAL.wet), (1 - sstep(p.wid, p.wid + 0.25, d)) * 0.35); if (d < p.wid + 0.025) col.lerp(c2.set(PAL.bed[0]), 0.6); }
  if (C.wd && C.wd[k] < 1.4) {
    const d = C.wd[k], dh = C.wh[k], ty = C.wty[k], band = [1.3, 0.75, 0.32][ty], n4 = vnoise(x * 1.7, z * 1.7, 21);
    const low = 1 - sstep(0.04, ty === 0 ? 0.16 : 0.11, dh), reach = band * (0.65 + 0.7 * n4);
    const sedge = (1 - sstep(reach * 0.35, reach, d)) * low;
    if (sedge > 0) col.lerp(c2.set(n2 > 0.55 ? '#5a6d38' : '#4b5c30'), sedge * 0.92);
    const damp = (1 - sstep(0.02, 0.16 + 0.08 * n4, d)) * (1 - sstep(0.05, 0.2, dh));
    if (damp > 0) col.lerp(c2.set('#3a3122'), damp * 0.9);
    // shingle: a strip of pale stones and gravel along the edge of the water
    const shing = (1 - sstep(0.025, (ty === 2 ? 0.07 : 0.15) + 0.06 * n4, d)) * (1 - sstep(0.08, 0.3, dh));
    if (shing > 0) col.lerp(c2.set(n2 > 0.5 ? '#a99f8b' : '#8f8676'), shing * 0.85);
    if (ty === 0 && slope < 0.5) { const gr = (1 - sstep(0.03, 0.14, d)) * sstep(0.62, 0.72, n4); if (gr > 0) col.lerp(c2.set('#a59c86'), gr * 0.8); }
    const bank = (1 - sstep(0.05, 0.3, d)) * sstep(0.1, 0.25, dh) * sstep(0.35, 0.9, slope);
    if (bank > 0) col.lerp(c2.set('#5e4630'), bank * 0.7);
  }
  // crag faces
  const rk = sstep(0.7, 1.4, slope + (n2 - 0.5) * 0.3) * 0.75; if (rk > 0) col.lerp(c2.set(PAL.rock[n > 0.5 ? 1 : 0]), rk);
  col.multiplyScalar(1.04 + vnoise(x * 3, z * 3, 9) * 0.1);
}
// water: a shader so the burns run white over the drops
const waterU = { wash: { value: 999 }, time: { value: 0 }, noise: { value: null }, light: { value: new THREE.Vector3(1, 1, 1) }, skyH: { value: new THREE.Color('#ebe6d8') }, skyZ: { value: new THREE.Color('#a1b7cb') }, sunC: { value: new THREE.Color('#fff1d8') }, sunDir: { value: new THREE.Vector3(0.3, 0.8, -0.5) }, wet: { value: 0 }, wstyle: { value: 0 } };
function waterMat() {
  return new THREE.ShaderMaterial({
    uniforms: waterU, transparent: false,
    vertexShader: 'attribute float aFoam; attribute float aDeep; attribute float aShal; varying vec2 vUv; varying float vFoam, vDeep, vShal; varying vec3 wp; void main(){ vUv = uv; vFoam = aFoam; vDeep = aDeep; vShal = aShal; vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform float time; uniform vec3 light; uniform sampler2D noise; varying vec2 vUv; varying float vFoam, vDeep, vShal; varying vec3 wp;
      void main(){
        float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
        vec3 shallow = vec3(0.64, 0.63, 0.64), deep = mix(vec3(0.4, 0.41, 0.46), vec3(0.3, 0.31, 0.36), vDeep);
        vec3 c = mix(shallow, deep, smoothstep(0.0, 0.75, edge));
        float n = texture2D(noise, vec2(vUv.x * 0.9 + wp.x * 0.11, vUv.y * 0.9 - time * 0.5)).r * 0.6 + texture2D(noise, vec2(vUv.x * 2.3 + wp.z * 0.2, vUv.y * 2.2 - time * 0.9)).b * 0.4;
        float n2 = texture2D(noise, vec2(vUv.x * 1.3 + 0.37, vUv.y * 0.8 - time * 0.9)).g;
        c += (n2 - 0.5) * 0.08;
        // over a ford the gravel bed shows through, pale and rippled
        c = mix(c, vec3(0.78, 0.73, 0.61) + (n2 - 0.5) * 0.12, vShal * 0.8);
        float jag = texture2D(noise, vec2(vUv.x * 0.8 + 0.31, vUv.y * 0.45)).r - 0.5;
        float f = smoothstep(0.45, 0.72, vFoam * 0.9 + n * 0.5 - 0.15 + jag * 0.9 * vFoam * (1.0 - vFoam) * 4.0 + (1.0 - edge) * 0.3 * vFoam) + smoothstep(0.82, 0.95, 1.0 - edge) * 0.35 * (1.0 - vDeep) * n;
        c = mix(c, vec3(0.9, 0.89, 0.86), f);
        gl_FragColor = vec4(c * light, 1.0);
      }`
  });
}
const WATER_PALS = {
  peat: [[0.47, 0.46, 0.42], [0.3, 0.3, 0.28], [0.13, 0.14, 0.14], [0.55, 0.54, 0.5], [0.86, 0.84, 0.78]],
  cur: [[0.64, 0.63, 0.64], [0.4, 0.41, 0.46], [0.19, 0.21, 0.27], [0.7, 0.69, 0.68], [0.9, 0.89, 0.86]],
  A: [[0.5, 0.5, 0.52], [0.33, 0.34, 0.39], [0.16, 0.17, 0.23], [0.58, 0.57, 0.57], [0.84, 0.83, 0.8]],
  B: [[0.44, 0.5, 0.56], [0.26, 0.33, 0.42], [0.11, 0.16, 0.25], [0.55, 0.59, 0.62], [0.82, 0.85, 0.86]],
  C: [[0.5, 0.47, 0.4], [0.33, 0.31, 0.27], [0.15, 0.14, 0.13], [0.58, 0.55, 0.49], [0.85, 0.82, 0.74]],
  D: [[0.45, 0.5, 0.48], [0.29, 0.34, 0.34], [0.13, 0.17, 0.19], [0.55, 0.58, 0.56], [0.82, 0.84, 0.8]]
};
function simWaterMat() {
  const PAL = WATER_PALS[globalThis.RF_WPAL] || ((globalThis.RF_WSTYLE ?? 2) ? WATER_PALS.peat : WATER_PALS.cur), v3 = c => 'vec3(' + c.map(x => x.toFixed(3)).join(', ') + ')';
  return new THREE.ShaderMaterial({
    uniforms: waterU, transparent: false,
    vertexShader: 'attribute float aDepth; attribute float aFoam; attribute float aShore; attribute float aVeg; attribute float aHW; attribute float aWad; attribute vec2 aFlow; varying float vD, vFoam, vS, vBar, vVeg, vHW, vWad; varying vec2 vFlow; varying vec3 wp; void main(){ vD = aDepth; vBar = floor(aFoam / 10.0) / 100.0; vFoam = aFoam - floor(aFoam / 10.0) * 10.0; vS = aShore; vHW = aHW; vWad = aWad; vVeg = aVeg; vFlow = aFlow; vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform float time; uniform vec3 light; uniform sampler2D noise; uniform vec3 skyH, skyZ, sunC, sunDir; uniform float wet, wstyle, wash; varying float vD, vFoam, vS, vBar, vVeg, vHW, vWad; varying vec2 vFlow; varying vec3 wp;
      // hashed value noise: never tiles, so patterns laid over a whole loch don't fall into rows
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        // during the start-of-battle wash the water shows only where the paint has already reached (wash is far away otherwise)
        if (length(wp.xz) + sin(wp.x * 1.3 + 0.7) * sin(wp.z * 1.1) * 0.8 + sin(wp.x * 0.37 + wp.z * 0.52) * 1.6 + sin(wp.x * 3.1 - wp.z * 2.7) * 0.25 > wash) discard;
        if (vD <= 0.0) discard;
        float kd = 1.0 - exp(-vD / 0.06);
        vec3 c = mix(${v3(PAL[0])}, ${v3(PAL[1])}, kd);
        c = mix(c, ${v3(PAL[2])}, smoothstep(0.12, 0.45, vD));
        vec2 uv = wp.xz * 0.45 - vFlow * time * 0.35;
        float n = texture2D(noise, uv).r * 0.6 + texture2D(noise, uv * 2.3 + 0.37).b * 0.4;
        c += (texture2D(noise, uv * 1.3 + 0.11).g - 0.5) * 0.08;
        // the white edge: a band of broken white along every shore, as wide on a steep bank as a flat one, lapping slowly
        float sd = max(vS, 0.0), lapN = texture2D(noise, wp.xz * 1.4 + vec2(time * 0.02, -time * 0.015)).r;
        // a ford: the gravel bar shows through, pale and rippled
        float bar = smoothstep(0.05, 0.45, vBar) * (0.85 + 0.15 * n);
        c = mix(c, vec3(0.78, 0.71, 0.55) + (texture2D(noise, wp.xz * 3.1).r - 0.5) * 0.08, bar * 0.95);
        // edges in proportion to the water: a loch gets the full band, a burn a thin line, so narrow water isn't all edge
        float wsc = clamp(vHW / 0.3, 0.25, 1.0);
        float rim = (1.0 - smoothstep(0.012 * wsc, (0.07 + 0.03 * lapN) * wsc, sd)) * (0.75 + 0.25 * lapN) * (0.55 + 0.45 * wsc) + (1.0 - smoothstep(0.0, 0.012, sd)) * 0.35;
        c = mix(c, ${v3(PAL[3])}, (1.0 - smoothstep(0.0, 0.18 * wsc, sd)) * 0.35);
        // a burn reads as dark moving water from afar, not pale shallows
        c = mix(c, ${v3(PAL[1])}, (1.0 - wsc) * 0.6 * (1.0 - smoothstep(0.2, 0.6, vD)));

        // among reeds and sedge the water is shaded, littered and still: darker, browner, no white edge
        // among the plants the water is murkier, not mud: the same water a shade darker and a touch olive, fading out softly
        float veg = smoothstep(0.05, 0.85, vVeg + (n - 0.5) * 0.2);
        c = mix(c, c * vec3(0.8, 0.82, 0.7) + vec3(0.02, 0.025, 0.0), veg * 0.75);
        rim *= 1.0 - veg;
        // the sky in the water: reflected on open water, stronger at low angles, gone in the margins and the rain
        if (wstyle > 0.5) {
          vec3 V = normalize(cameraPosition - wp);
          vec2 gN = vec2(texture2D(noise, wp.xz * 0.9 + time * 0.02).r - 0.5, texture2D(noise, wp.xz * 0.9 + 0.5 - time * 0.017).g - 0.5);
          float nAmp = wstyle < 1.5 ? 0.12 : wstyle < 2.5 ? 0.4 : 0.05;
          vec3 Nw = normalize(vec3(gN.x * nAmp, 1.0, gN.y * nAmp)), R = reflect(-V, Nw);
          float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0), open = (1.0 - veg) * smoothstep(0.0, 0.1, sd) * (1.0 - smoothstep(0.1, 0.5, vBar)), dryS = 1.0 - wet * 0.75;
          vec3 sky = mix(skyH, skyZ, smoothstep(0.0, 0.7, R.y));
          float sp = max(dot(R, normalize(sunDir)), 0.0);
          if (wstyle < 1.5) {
            // painted mirror: the peat stays underneath, the sky washed over it at low angles, a broad warm sun path
            c = mix(c, sky, (0.16 + 0.42 * fres) * open * dryS);
            c += sunC * (pow(sp, 6.0) * 0.22 + pow(sp, 40.0) * 0.3) * open * dryS;
          } else if (wstyle < 2.5) {
            // peat and silver: dark water, sky only at low angles, the sun caught in brushy glints on the ripples
            c = mix(c, sky * 0.92, (0.1 + 0.6 * fres) * open * dryS);
            // short soft dashes of light on the ripples, in loose clusters, laid flat to the camera the way glitter on a loch always is.
            // Sun-coloured where the sun is mirrored, sky-coloured everywhere else, so they show at any hour and from any side
            vec2 vh = normalize(-vec2(viewMatrix[0][2], viewMatrix[2][2]) + vec2(1e-4)), ac = vec2(-vh.y, vh.x);
            vec2 sq = vec2(dot(wp.xz, ac) * 2.2, dot(wp.xz, vh) * 7.0) + vec2(time * 0.15, -time * 0.4);
            float sn = vn(sq) * 0.65 + vn(sq * 2.03 + 7.1) * 0.35;
            float strk = smoothstep(0.66, 0.8, sn);
            strk *= smoothstep(0.45, 0.7, vn(wp.xz * 0.45 + vec2(time * 0.03, 3.7)));
            float lobe = pow(sp, 12.0), sunny = clamp(lobe * 2.5, 0.0, 1.0);
            vec3 skyB = min(mix(skyH, skyZ, 0.35) * 1.4 + 0.1, vec3(1.0));
            vec3 hc = mix(skyB, sunC * 1.25, sunny);
            float hl = strk * (0.5 * (0.5 + 0.5 * fres) + 1.0 * lobe) * open * (1.0 - wet * 0.92) * (1.0 - 0.45 * smoothstep(10.0, 18.0, length(cameraPosition - wp)));
            c = mix(c, hc, min(hl, 0.8)) + hc * hl * 0.25;
          } else {
            // storybook: flat steps of colour, the reflection in three tones broken into soft patches, a few hard glints
            c = floor(c * 6.0 + 0.5) / 6.0;
            float nz = texture2D(noise, wp.xz * 0.3 + time * 0.004).r;
            float k = floor(clamp(fres * 0.9 + (nz - 0.5) * 0.7, 0.0, 0.99) * 3.0) / 3.0;
            c = mix(c, sky, (0.12 + 0.45 * k) * open * dryS);
            c = mix(c, sunC * 1.1, step(0.975, sp) * step(0.6, texture2D(noise, wp.xz * 2.4).g) * open * dryS);
          }
        }
        // white water in streaks drawn out along the current, broken by dark water between them
        float sp = length(vFlow); vec2 dir = sp > 0.01 ? vFlow / sp : vec2(1.0, 0.0), per = vec2(-dir.y, dir.x);
        vec2 suv = vec2(dot(wp.xz, per) * 1.7 + 0.37 * dot(wp.xz, dir), dot(wp.xz, dir) * 0.32 - time * (0.4 + sp * 0.6));
        float streak = texture2D(noise, suv).r * 0.65 + texture2D(noise, suv * vec2(2.1, 1.7) + 0.3).g * 0.35;
        float f = vFoam * smoothstep(0.5, 0.68, streak + vFoam * 0.12) + rim * (0.7 + 0.3 * n);
        c = mix(c, ${v3(PAL[4])}, clamp(f, 0.0, 1.0));
        gl_FragColor = vec4(c * light, 1.0);
      }`
  });
}
function ribbon(pts, wf, lift, deep, slant) {
  const P = [], U = [], F = [], D = [], Sh = [], idx = [], S2 = 6, n = pts.length;
  const Wat = s => { const f = Math.min(n - 1.001, Math.max(0, s / 0.1)), i = Math.floor(f); return pts[i].W + (pts[i + 1].W - pts[i].W) * (f - i); };
  pts.forEach(p => { const nx = -p.tz, nz = p.tx, w = wf(p); for (let j = 0; j <= S2; j++) { const o = (j / S2 * 2 - 1) * w, sh = slant ? (vnoise(j * 1.7, p.s * 0.4, 71) - 0.5) * 0.5 + o * 0.6 : 0; P.push(p.x + nx * o, Wat(p.s + sh) + lift, p.z + nz * o); U.push(j / S2, p.s); F.push(p.foam || 0); D.push(p.deepV != null ? p.deepV : deep); Sh.push(p.dF != null ? 1 - sstep(0.15, 0.42, p.dF) : 0); } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < S2; j++) { const a = i * (S2 + 1) + j, b = a + S2 + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aFoam', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('aShal', new THREE.Float32BufferAttribute(Sh, 1)); g.setIndex(idx); return g;
}
function lochGeo(l) {
  const P = [l.x, l.lv, l.z], U = [0.5, 0], F = [0], D = [1], idx = [], n = 28;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = lochR(l, a) + 0.02; P.push(l.x + Math.cos(a) * r, l.lv, l.z + Math.sin(a) * r); U.push(0, i / n); F.push(0); D.push(1); if (i) idx.push(0, i + 1, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aFoam', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('aShal', new THREE.Float32BufferAttribute(new Array(D.length).fill(0), 1)); g.setIndex(idx); return g;
}
let curWater = null, lastC = null;
// a birch crown: tall and ragged, tapering to a point
// baked tree variants: bark parts merged with one continuous foliage skin each, vertex-coloured
function treeKinds() {
  if (treeKinds.done) return treeKinds.done; // baked once; buildWorld reuses the geometries
  const out = {}, m4 = new THREE.Matrix4(), col = new THREE.Color(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
  const bake = (r, list, skinTris) => {
    const P = [], N = [], C = [];
    for (const [geo, x, y, z, sx, sy, sz, rx, ry, rz, hex, jit] of list) {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()); e4.set(rx, ry, rz); q4.setFromEuler(e4); m4.compose(v4.set(x, y, z), q4, s4.set(sx, sy, sz)); g.applyMatrix4(m4);
      const p = g.attributes.position.array, n = g.attributes.normal.array; col.set(hex);
      for (let i = 0; i < p.length; i += 9) { const f = 1 + (((r() % 1000) / 1000) - 0.5) * jit; for (let k = 0; k < 3; k++) { P.push(p[i + k * 3], p[i + k * 3 + 1], p[i + k * 3 + 2]); N.push(n[i + k * 3], n[i + k * 3 + 1], n[i + k * 3 + 2]); C.push(Math.min(1, col.r * f), Math.min(1, col.g * f), Math.min(1, col.b * f)); } }
    }
    if (skinTris) for (let i = 0; i < skinTris.P.length; i++) { P.push(skinTris.P[i]); N.push(skinTris.N[i]); C.push(skinTris.C[i]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return geo;
  };
  const cyl = (r0, r1, h) => new THREE.CylinderGeometry(r1, r0, h, 6).translate(0, h / 2, 0);
  const F = r => (r() % 1000) / 1000;
  // Foliage skin: the clumps ([x, y, z, rx, ry, rz, hex]) are summed as soft ellipsoid fields and the level surface is
  // polygonised (surface nets), smoothed (Taubin, so it doesn't shrink), then coloured from the clumps nearest each
  // vertex, lighter on top and darker underneath. One closed surface per crown mass instead of intersecting balls.
  const skin = (B, cell, seed, o) => {
    // o: K (union sharpness: 1 = soft sum, higher = crisper creases between clumps), passes (smoothing),
    // facet (how much each face's own normal shows), rag (ragged rims where the surface faces sideways)
    o = Object.assign({ K: 3.2, passes: 2, facet: 1.6, rag: 0.022 }, o || {});
    const INF = 1.5, ISO = Math.pow(1 - 1 / (INF * INF), 2), K = o.K, ISOK = Math.pow(ISO, K);
    // clump: [x, y, z, rx, ry, rz, hex, under] where under (default 1) squashes the half below the centre,
    // giving the flat-bottomed shelves of a pine pad with a crisp rim
    const ryAt = (b, dyv) => dyv < 0 ? b[4] * (b[7] || 1) : b[4];
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const [x, y, z, rx, ry, rz] of B) { x0 = Math.min(x0, x - rx * INF); x1 = Math.max(x1, x + rx * INF); y0 = Math.min(y0, y - ry * INF); y1 = Math.max(y1, y + ry * INF); z0 = Math.min(z0, z - rz * INF); z1 = Math.max(z1, z + rz * INF); }
    x0 -= cell; y0 -= cell; z0 -= cell;
    const nx = Math.ceil((x1 - x0) / cell) + 2, ny = Math.ceil((y1 - y0) / cell) + 2, nz = Math.ceil((z1 - z0) / cell) + 2;
    const id = (i, j, k) => (i * ny + j) * nz + k, fv = new Float32Array(nx * ny * nz);
    const wOf = (b, x, y, z) => { const dy0 = y - b[1], dx = (x - b[0]) / b[3], dy = dy0 / ryAt(b, dy0), dz = (z - b[2]) / b[5], q = (dx * dx + dy * dy + dz * dz) / (INF * INF); return q < 1 ? (1 - q) * (1 - q) : 0; };
    for (const b of B) {
      const [x, y, z, rx, ry, rz] = b;
      const i0 = Math.max(0, Math.floor((x - rx * INF - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((x + rx * INF - x0) / cell));
      const j0 = Math.max(0, Math.floor((y - ry * INF - y0) / cell)), j1 = Math.min(ny - 1, Math.ceil((y + ry * INF - y0) / cell));
      const k0 = Math.max(0, Math.floor((z - rz * INF - z0) / cell)), k1 = Math.min(nz - 1, Math.ceil((z + rz * INF - z0) / cell));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const w = wOf(b, x0 + i * cell, y0 + j * cell, z0 + k * cell); if (w) fv[id(i, j, k)] += Math.pow(w, K); }
    }
    for (let q = 0; q < fv.length; q++) fv[q] -= ISOK;
    // surface nets: one vertex per cell the surface crosses, at the mean of its edge crossings
    const cv = new Int32Array(nx * ny * nz).fill(-1), V = [];
    const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const cor = new Float32Array(8);
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
      let ins = 0;
      for (let c = 0; c < 8; c++) { cor[c] = fv[id(i + (c >> 2 & 1), j + (c >> 1 & 1), k + (c & 1))]; if (cor[c] > 0) ins++; }
      if (!ins || ins === 8) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of EDG) {
        if ((cor[a] > 0) === (cor[b] > 0)) continue;
        const t = cor[a] / (cor[a] - cor[b]);
        sx += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a & 1) + ((b & 1) - (a & 1)) * t; n++;
      }
      cv[id(i, j, k)] = V.length / 3; V.push(x0 + (i + sx / n) * cell, y0 + (j + sy / n) * cell, z0 + (k + sz / n) * cell);
    }
    const T = [], quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) T.push(a, d, c, a, c, b); else T.push(a, b, c, a, c, d); };
    for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
      const s0 = fv[id(i, j, k)] > 0;
      if (s0 !== (fv[id(i + 1, j, k)] > 0)) quad(cv[id(i, j - 1, k - 1)], cv[id(i, j, k - 1)], cv[id(i, j, k)], cv[id(i, j - 1, k)], !s0);
      if (s0 !== (fv[id(i, j + 1, k)] > 0)) quad(cv[id(i - 1, j, k - 1)], cv[id(i - 1, j, k)], cv[id(i, j, k)], cv[id(i, j, k - 1)], !s0);
      if (s0 !== (fv[id(i, j, k + 1)] > 0)) quad(cv[id(i - 1, j - 1, k)], cv[id(i, j - 1, k)], cv[id(i, j, k)], cv[id(i - 1, j, k)], !s0);
    }
    // a little Taubin smoothing (no shrink), just enough to take the grid stair-steps out
    const nv = V.length / 3, nb = Array.from({ length: nv }, () => new Set());
    for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3]; nb[a].add(b); nb[b].add(a); }
    const nbA = nb.map(s => [...s]);
    const smooth = passes => { for (let it = 0; it < passes; it++) {
      const lam = it % 2 ? -0.53 : 0.5, D = new Float32Array(V.length);
      for (let v = 0; v < nv; v++) { const L2 = nbA[v]; if (!L2.length) continue; let ax = 0, ay = 0, az = 0; for (const u of L2) { ax += V[u * 3]; ay += V[u * 3 + 1]; az += V[u * 3 + 2]; } D[v * 3] = (ax / L2.length - V[v * 3]) * lam; D[v * 3 + 1] = (ay / L2.length - V[v * 3 + 1]) * lam; D[v * 3 + 2] = (az / L2.length - V[v * 3 + 2]) * lam; }
      for (let q = 0; q < V.length; q++) V[q] += D[q];
    } };
    const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3();
    const vNormals = () => { const VN = new Float32Array(V.length); for (let t = 0; t < T.length; t += 3) {
      const a = T[t], b = T[t + 1], c = T[t + 2];
      a3.set(V[b * 3] - V[a * 3], V[b * 3 + 1] - V[a * 3 + 1], V[b * 3 + 2] - V[a * 3 + 2]); b3.set(V[c * 3] - V[a * 3], V[c * 3 + 1] - V[a * 3 + 1], V[c * 3 + 2] - V[a * 3 + 2]); c3.crossVectors(a3, b3);
      for (const v of [a, b, c]) { VN[v * 3] += c3.x; VN[v * 3 + 1] += c3.y; VN[v * 3 + 2] += c3.z; }
    } for (let v = 0; v < nv; v++) { a3.set(VN[v * 3], VN[v * 3 + 1], VN[v * 3 + 2]).normalize(); VN[v * 3] = a3.x; VN[v * 3 + 1] = a3.y; VN[v * 3 + 2] = a3.z; } return VN; };
    smooth(o.passes);
    // ragged rims: where the skin faces sideways (the edges of the pads), push it in and out with a blocky 3D noise,
    // so the silhouette breaks into needle tufts while tops and undersides stay clean
    if (o.rag) {
      const VN = vNormals(), g = 0.045, hv = (i, j, k) => (E.hash(i, j, k * 7 + seed) % 1000) / 1000;
      for (let v = 0; v < nv; v++) {
        const x = V[v * 3] / g, y = V[v * 3 + 1] / (g * 0.6), z = V[v * 3 + 2] / g, side = 1 - Math.abs(VN[v * 3 + 1]);
        const d = (hv(Math.floor(x), Math.floor(y), Math.floor(z)) - 0.35) * o.rag * side * side;
        V[v * 3] += VN[v * 3] * d; V[v * 3 + 1] += VN[v * 3 + 1] * d * 0.3; V[v * 3 + 2] += VN[v * 3 + 2] * d;
      }
    }
    const VN = vNormals();
    // vertex colours: the clumps' own colours blended by influence, lit from above, darker in the creases, mottled
    const VC = new Float32Array(V.length), r = E.rng(E.hash('skin', seed));
    for (let v = 0; v < nv; v++) {
      let cr = 0, cg = 0, cb = 0, cw = 0, tot = 0;
      for (const b of B) { const w = wOf(b, V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); if (!w) continue; const wk = Math.pow(w, K); tot += wk; col.set(b[6]); cr += col.r * wk * wk; cg += col.g * wk * wk; cb += col.b * wk * wk; cw += wk * wk; }
      // the crease term: where two clumps share the surface (no single clump dominant) it's a valley between lobes
      const dom = cw && tot ? Math.sqrt(cw) / tot : 1, ny2 = VN[v * 3 + 1];
      const f = (0.82 + ny2 * 0.22) * (0.78 + 0.22 * dom) * (1 + (F(r) - 0.5) * 0.12);
      VC[v * 3] = Math.min(1, (cw ? cr / cw : 0.27) * f); VC[v * 3 + 1] = Math.min(1, (cw ? cg / cw : 0.35) * f); VC[v * 3 + 2] = Math.min(1, (cw ? cb / cw : 0.23) * f);
    }
    // per-corner normals: the vertex's smooth normal bent toward its face's own, so the skin reads as cut facets in the light
    const P = [], N = [], C = [];
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t], b = T[t + 1], c = T[t + 2];
      a3.set(V[b * 3] - V[a * 3], V[b * 3 + 1] - V[a * 3 + 1], V[b * 3 + 2] - V[a * 3 + 2]); b3.set(V[c * 3] - V[a * 3], V[c * 3 + 1] - V[a * 3 + 1], V[c * 3 + 2] - V[a * 3 + 2]); c3.crossVectors(a3, b3).normalize();
      for (const v of [a, b, c]) {
        a3.set(VN[v * 3] + c3.x * o.facet, VN[v * 3 + 1] + c3.y * o.facet, VN[v * 3 + 2] + c3.z * o.facet).normalize();
        P.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); N.push(a3.x, a3.y, a3.z); C.push(VC[v * 3], VC[v * 3 + 1], VC[v * 3 + 2]);
      }
    }
    return { P, N, C };
  };
  // Scots pine, after the real tree: a straight bole, grey-brown and plated low down, orange-red higher up, with foliage in
  // layered blue-green pads on short level limbs up the upper trunk. Four forms:
  // open-grown (pads from low down, broad and irregular), mature (bare to half height, a rounded domed crown),
  // forest-grown (tall bare stem, a narrow crown in the top third), young (clumpy and conical, pads to near the ground)
  const FOL = ['#3e5135', '#475b3c', '#36472f', '#4f6342', '#3a4c33'];
  const pineForm = (seed, H0, y0, env, n, padK) => {
    const r = E.rng(E.hash('scots', seed)), P = [], B = [];
    const split = Math.max(0.1, y0 * 0.6);
    P.push([cyl(0.034, 0.026, split), 0, 0, 0, 1, 1, 1, 0, 0, 0, '#5e4b3b', 0.18]);
    P.push([cyl(0.026, 0.008, H0 - split), 0, split, 0, 1, 1, 1, 0, 0, 0, '#b8643c', 0.18]);
    let a = F(r) * 6;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), y = y0 + (H0 - y0) * (0.03 + t * 0.9) + (F(r) - 0.5) * 0.05, R = env(t);
      a += 1.9 + F(r) * 1.6;
      const d = R * (0.35 + F(r) * 0.65), sz = (0.04 + R * padK) * (0.75 + F(r) * 0.5);
      // a limb rising slightly from the trunk, then a pad of two or three clumps at its end
      if (d > 0.025) P.push([cyl(0.008, 0.004, d * 1.05), 0, y - 0.03, 0, 1, 1, 1, 0, -a, -1.3, '#8a4f33', 0.1]);
      const cxp = Math.cos(a) * d, czp = Math.sin(a) * d, m = 2 + (r() % 2);
      for (let j = 0; j < m; j++) {
        const u = j ? 0.55 + F(r) * 0.35 : 1, ox = j ? (F(r) - 0.5) * sz * 1.4 : 0, oz = j ? (F(r) - 0.5) * sz * 1.4 : 0, oy = j ? (F(r) - 0.3) * sz * 0.5 : 0;
        B.push([cxp + ox, y + oy, czp + oz, sz * u * 1.1, sz * u * 0.74, sz * u, FOL[(k * 3 + j + seed) % 5], 0.4]);
      }
      B.push([cxp, y + sz * 0.38, czp, sz * 0.7, sz * 0.4, sz * 0.66, '#5a6f44', 0.6]);
      // shadowed inner foliage between pad and trunk, so the crown reads as one mass with the odd gap
      if (d > 0.05) B.push([cxp * 0.45, y - 0.01, czp * 0.45, sz * 0.75, sz * 0.6, sz * 0.75, '#2f3e29']);
    }
    B.push([0, H0 + 0.01, 0, 0.05, 0.045, 0.05, '#4a5d3c']);
    return bake(r, P, skin(B, 0.036, seed));
  };
  out.pine0 = pineForm(0, 0.98, 0.26, t => 0.25 - t * 0.15, 10, 0.5);
  out.pine1 = pineForm(1, 1.0, 0.5, t => 0.13 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.1, 9, 0.55);
  out.pine2 = pineForm(2, 1.1, 0.68, t => 0.14 - t * 0.07, 6, 0.55);
  out.young = pineForm(3, 0.7, 0.2, t => 0.14 * (1 - t) + 0.035, 9, 0.42);
  // broadleaves get the same build as the pines: real limbs from the stem, clumps placed along and at the ends of them,
  // flat-bottomed (`under`) so each spray reads as a crisp shelf, then one skin over the lot
  // limb from (0, y, 0) at azimuth a, tilted `tilt` from upright; returns its tip
  const limb = (P, y, a, tilt, len, r0, hex) => {
    P.push([cyl(r0, r0 * 0.45, len), 0, y, 0, 1, 1, 1, 0, -a, -tilt, hex, 0.1]);
    return [Math.sin(tilt) * Math.cos(a) * len, y + Math.cos(tilt) * len, Math.sin(tilt) * Math.sin(a) * len];
  };
  // birch: slim white stem with dark bands, ascending limbs, and gold sprays that hang from their tips (weeping birch)
  const GOLD = ['#c9a24a', '#b8863f', '#d4b062', '#a87a3a', '#c79443'];
  for (let v = 0; v < 2; v++) {
    const r = E.rng(E.hash('birch', v)), H0 = 0.56 + v * 0.05, P = [[cyl(0.016, 0.006, H0), 0, 0, 0, 1, 1, 1, 0, 0, 0, '#ddd6c6', 0.12]], B = [];
    for (let k = 0; k < 4; k++) P.push([cyl(0.0165 - k * 0.002, 0.016 - k * 0.002, 0.012), 0, 0.06 + k * 0.09 + F(r) * 0.03, 0, 1.05, 1, 1.05, 0, 0, 0, '#3a3530', 0.1]);
    const n = 8 + v; let a = F(r) * 6;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), y = 0.2 + t * (H0 - 0.24); a += 2.1 + F(r) * 1.2;
      const tilt = 0.55 + (1 - t) * 0.4, len = 0.04 + Math.sin(Math.min(1, t * 1.3 + 0.15) * Math.PI) * 0.06 + F(r) * 0.02, sz = (0.052 + F(r) * 0.02) * (1 - t * 0.3);
      const [ex, ey, ez] = limb(P, y, a, tilt, len, 0.006, '#cfc8b8'), c = GOLD[(k + v) % 5];
      B.push([ex, ey, ez, sz * 1.1, sz * 0.75, sz, c, 0.45]);
      B.push([ex * 1.2, ey - sz * 1.1, ez * 1.2, sz * 0.8, sz * 0.95, sz * 0.8, GOLD[(k + v + 2) % 5], 0.4]);
      B.push([ex * 0.5, ey - 0.01, ez * 0.5, sz, sz * 0.8, sz, '#8f6a33', 0.5]);
    }
    B.push([0, H0 + 0.01, 0, 0.035, 0.05, 0.035, GOLD[v], 0.6]);
    out['birch' + v] = bake(r, P, skin(B, 0.026, 10 + v));
  }
  // aspen: pale grey stem to the top, short limbs, a narrow column of small tiers
  { const r = E.rng(E.hash('aspen')), H0 = 0.62, P = [[cyl(0.016, 0.006, H0), 0, 0, 0, 1, 1, 1, 0, 0, 0, '#bdb9a8', 0.1]], B = [];
    const AG = ['#d1a640', '#c18a35', '#ddb24c', '#b9832f'];
    let a = F(r) * 6;
    for (let k = 0; k < 8; k++) {
      const t = k / 7, y = 0.24 + t * 0.36, w = Math.sin((0.15 + t * 0.85) * Math.PI) * 0.9 + 0.25; a += 2.3 + F(r);
      const [ex, ey, ez] = limb(P, y, a, 0.9, 0.025 + w * 0.025, 0.005, '#a9a493'), sz = 0.038 + w * 0.022;
      B.push([ex, ey, ez, sz * 1.1, sz * 0.95, sz, AG[k % 4], 0.6]);
      B.push([-ex * 0.6, ey + 0.025, -ez * 0.6, sz * 0.85, sz * 0.8, sz * 0.85, AG[(k + 1) % 4], 0.6]);
    }
    B.push([0, H0 + 0.015, 0, 0.03, 0.045, 0.03, AG[2], 0.6]);
    out.aspen = bake(r, P, skin(B, 0.026, 20)); }
  // rowan: short, two stems splaying from the base, a spreading crown of red sprays with orange in it
  { const r = E.rng(E.hash('rowan')), P = [], B = [], RW = ['#b0482c', '#c25a30', '#9a3e28', '#b85a34', '#c8743a'];
    const stems = [[0.2, 0, 0.08], [0.17, 2.6, 0.26]];
    stems.forEach(([h, a0, lean], s) => {
      P.push([cyl(0.015 - s * 0.003, 0.008, h), 0, 0, 0, 1, 1, 1, 0, -a0, -lean, '#6a5a48', 0.1]);
      const tx = Math.sin(lean) * Math.cos(a0) * h, ty = Math.cos(lean) * h, tz = Math.sin(lean) * Math.sin(a0) * h;
      for (let k = 0; k < 5; k++) {
        const a = a0 + k * 1.3 + F(r) * 0.6, tilt = 0.45 + F(r) * 0.45, len = 0.04 + F(r) * 0.035, sz = 0.05 + F(r) * 0.018;
        const ex = tx + Math.sin(tilt) * Math.cos(a) * len, ey = ty - 0.03 + Math.cos(tilt) * len, ez = tz + Math.sin(tilt) * Math.sin(a) * len;
        P.push([cyl(0.006, 0.003, len), tx, ty - 0.03, tz, 1, 1, 1, 0, -a, -tilt, '#5e4f40', 0.1]);
        B.push([ex, ey, ez, sz * 1.05, sz * 0.9, sz, RW[(k + s * 2) % 5], 0.85]);
        B.push([ex * 0.85 + tx * 0.15, ey - 0.06, ez * 0.85 + tz * 0.15, sz * 0.85, sz * 0.7, sz * 0.85, RW[(k + 3) % 5], 0.8]);
      }
      B.push([tx, ty + 0.03, tz, 0.07, 0.06, 0.065, RW[s + 1], 0.5]);
      B.push([tx * 0.5, ty + 0.1, tz * 0.5, 0.06, 0.06, 0.06, RW[(s + 3) % 5], 0.8]);
      B.push([tx * 0.3, ty - 0.04, tz * 0.3, 0.065, 0.055, 0.065, '#7e3324', 0.9]);
    });
    out.rowan = bake(r, P, skin(B, 0.024, 30)); }
  // forest floor, after the old Caledonian pinewood: blaeberry hummocks (green going wine-red in autumn), heather cushions
  // and upright juniper. Same skinned, faceted surface as the crowns, small grid so each stays a few hundred triangles.
  const mound = (seed, n, W, Hh, pal, cell, under, rag) => {
    const r = E.rng(E.hash('mound', seed)), B = [];
    for (let k = 0; k < n; k++) {
      const a = F(r) * 6.283, d = Math.sqrt(F(r)) * W * 0.62, e = 1 - d / W, sz = W * (0.24 + F(r) * 0.14) * (0.7 + e * 0.4);
      B.push([Math.cos(a) * d, Hh * (0.15 + e * 0.5) + (F(r) - 0.5) * Hh * 0.2, Math.sin(a) * d, sz, sz * (Hh / W) * 1.5, sz, pal[(r() >> 2) % pal.length], under]);
    }
    return bake(r, [], skin(B, cell, 100 + seed, { K: 2.6, passes: 2, facet: 1.4, rag }));
  };
  const BLAE = ['#56703a', '#617a42', '#4a6334', '#93452f', '#a34f33', '#76643a'];
  out.blae0 = mound(0, 10, 0.15, 0.09, BLAE, 0.036, 0.5, 0.014);
  out.blae1 = mound(1, 8, 0.12, 0.08, BLAE.slice(2), 0.032, 0.5, 0.014);
  out.blae2 = mound(2, 12, 0.18, 0.1, BLAE.slice(1), 0.04, 0.5, 0.014);
  const HEATHC = ['#6b4a55', '#7a5560', '#5a4440', '#835e62'];
  out.heath0 = mound(3, 7, 0.11, 0.065, HEATHC, 0.03, 0.6, 0.01);
  out.heath1 = mound(4, 9, 0.14, 0.07, HEATHC, 0.032, 0.6, 0.01);
  // juniper: a ragged dark column, a little lopsided
  for (let v = 0; v < 2; v++) {
    const r = E.rng(E.hash('juniper', v)), B = [], h = v ? 0.3 : 0.24;
    for (let k = 0; k < 7; k++) { const t = k / 6, w = 0.07 * (1 - t * 0.55) * (0.8 + F(r) * 0.4); B.push([(F(r) - 0.5) * 0.05 + t * 0.02 * (v ? 1 : -1), 0.04 + t * h * 0.82, (F(r) - 0.5) * 0.05, w, w * 1.3, w * 0.9, ['#2f4232', '#38503c', '#2a3a2e', '#41583f'][(k + v) % 4], 0.6]); }
    out['juniper' + v] = bake(r, [], skin(B, 0.034, 120 + v, { K: 3, passes: 2, facet: 1.6, rag: 0.02 }));
  }
  return (treeKinds.done = out);
}
// bracken: arching fronds, gone russet in autumn. One clump = 6 fronds, each a serrated blade on a curved spine,
// vertex-coloured greener at the base, rustier toward the tip. `tip` drives the sway like the fescue.
const brackenGeo = (() => {
  const P = [], C = [], T = [], I = [], r = E.rng(E.hash('bracken')), F = () => (r() % 1000) / 1000, c = new THREE.Color(), c2 = new THREE.Color();
  const PALB = ['#a2592c', '#b46a33', '#8e4c28', '#a8783a', '#96602e'];
  for (let f = 0; f < 6; f++) {
    const a = f / 6 * Math.PI * 2 + F() * 0.6, L0 = 0.2 + F() * 0.1, H0 = 0.3 + F() * 0.12, W0 = 0.045 + F() * 0.015, dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx;
    const roll = (F() - 0.5) * 0.5, base = P.length / 3, col = PALB[f % PALB.length], N = 10;
    for (let i = 0; i <= N; i++) {
      const t = i / N, along = L0 * t, y = H0 * (1.7 * t - 1.15 * t * t), w = W0 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (i % 2 ? 0.55 : 1) * (t < 0.2 ? 0.15 : 1);
      const cx = dx * along, cz = dz * along;
      for (const s of [-1, 1]) {
        P.push(cx + sx * w * s, y + roll * w * s, cz + sz * w * s);
        c.set('#6a6a34').lerp(c2.set(col), Math.min(1, 0.35 + t)); const k = 0.9 + F() * 0.2; C.push(c.r * k, c.g * k, c.b * k); T.push(t * t);
      }
      if (i) { const q = base + i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); g.computeVertexNormals();
  const nm = g.getAttribute('normal'); for (let i = 0; i < nm.count; i++) { const s = nm.getY(i) < 0 ? -1 : 1; nm.setXYZ(i, nm.getX(i) * s * 0.4, 1, nm.getZ(i) * s * 0.4); } return g;
})();
// the forest floor: in every forest hex a scatter of blaeberry, heather, bracken and juniper, patchy (noise picks what
// grows where), lower near the hex centre so the battalion standing there still reads. Only on the map: the woods off it
// sit in the mist and would cost draws for nothing.
function buildUnderstory(m, spots) {
  const r = E.rng(E.hash(m.seed, 'understory')), rnd = () => (r() % 10000) / 10000, pts = [];
  const ok = (x, z) => { if (wAt(x, z) > -1 || wAt(x + 0.15, z) > -1 || wAt(x - 0.15, z) > -1 || wAt(x, z + 0.15) > -1 || wAt(x, z - 0.15) > -1) return false;
    return Math.abs(H(x + 0.15, z) - H(x - 0.15, z)) + Math.abs(H(x, z + 0.15) - H(x, z - 0.15)) < 0.4; };
  for (const [q, rr] of E.CELLS) {
    if (m.t[E.I(q, rr)] !== E.FOREST) continue;
    const [cx, cz] = hx(q, rr);
    for (let k = 0; k < 26; k++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * S * 0.98, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (ok(x, z)) pts.push([x, z, 0.75 + 0.35 * sstep(0.1, 0.32, d)]);
    }
  }
  const kinds = treeKinds(), by = { bracken: [] };
  pts.forEach(([x, z, s]) => {
    const n = vnoise(x / 1.3, z / 1.3, 41), h = E.hash(x * 1000 | 0, z * 1000 | 0, 5) >>> 0; // unsigned, so the % picks never go negative
    const k = (h >>> 7) % 100 < 45 * sstep(0.45, 0.8, n) ? 'bracken' : h % 11 === 0 ? 'juniper' + (h >>> 4) % 2 : n < 0.42 && h % 2 ? 'heath' + (h >>> 4) % 2 : 'blae' + (h >>> 4) % 3;
    (by[k] = by[k] || []).push([x, z, k === 'juniper0' || k === 'juniper1' ? Math.max(0.85, s) : s, h]);
  });
  const g = new THREE.Group(), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vs = new THREE.Vector3(), vp = new THREE.Vector3(), tc = new THREE.Color();
  // one stroke per cell (half the stroke work); slightly bigger plants make up for the thinner scatter
  const bushM = L('#ffffff', { vertexColors: true }, 0.024, { one: true }), BASE = { blae: 2.05, heath: 1.95, juniper: 1.7, bracken: 1.25 };
  const brM = LV('#ffffff', { vertexColors: true, side: THREE.DoubleSide }); // plain like the fescue: thin blades, and the sway needs its own onBeforeCompile
  brM.onBeforeCompile = sh => {
    sh.uniforms.gTime = grassU.time;
    sh.vertexShader = 'attribute float tip; uniform float gTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz;
      float sw = sin(gTime * 1.1 + ip.x * 0.6 + ip.z * 0.4) + 0.4 * sin(gTime * 2.3 + ip.x * 1.7 - ip.z * 1.1);
      transformed.x += tip * sw * 0.02; transformed.z += tip * sw * 0.012; transformed.y -= tip * abs(sw) * 0.008;`);
  };
  // split each kind into map chunks, each its own InstancedMesh with a bounding sphere round its instances,
  // so the frustum culls what's off screen (the geometry's attributes are shared, only the bounds differ)
  const CH = 14, groups = {};
  Object.keys(by).forEach(k => by[k].forEach(p => { const key = k + ':' + Math.floor(p[0] / CH) + ':' + Math.floor(p[1] / CH); (groups[key] = groups[key] || { k, list: [] }).list.push(p); }));
  Object.values(groups).forEach(({ k, list }) => {
    const base = k === 'bracken' ? brackenGeo : kinds[k], geo = new THREE.BufferGeometry();
    for (const n in base.attributes) geo.setAttribute(n, base.attributes[n]);
    if (base.index) geo.setIndex(base.index);
    const im = new THREE.InstancedMesh(geo, k === 'bracken' ? brM : bushM, list.length);
    let mx = 0, mz = 0; list.forEach(([x, z]) => { mx += x; mz += z; }); mx /= list.length; mz /= list.length;
    let rad = 0, my = 0;
    list.forEach(([x, z, s, h], i) => {
      ee.set(((h >>> 3) % 7 - 3) * 0.03, (h % 628) / 100, ((h >>> 6) % 7 - 3) * 0.03); qq.setFromEuler(ee);
      const sc = s * BASE[k.replace(/\d/, '')] * (0.8 + ((h >>> 8) % 9) / 20), w = sc * (0.9 + ((h >>> 11) % 5) / 20), y = H(x, z) - 0.015;
      mm.compose(vp.set(x, y, z), qq, vs.set(w, sc * (0.85 + ((h >>> 13) % 7) / 20), w)); im.setMatrixAt(i, mm);
      const v = 0.88 + ((h >>> 5) % 9) / 40; im.setColorAt(i, tc.setRGB(v, v, v * 0.97));
      rad = Math.max(rad, Math.hypot(x - mx, z - mz)); my += y / list.length;
    });
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx, my, mz), rad + 1.2);
    im.receiveShadow = true; g.add(im);
  });
  g.userData.count = pts.length; return g;
}
function crownGeo() {
  const prof = [[0, 0], [0.07, 0.04], [0.13, 0.14], [0.15, 0.27], [0.13, 0.4], [0.09, 0.52], [0.045, 0.62], [0, 0.7]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(prof, 7), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x), k = 1 + (vn(Math.round(a * 1.6 + 9), Math.round(y * 14), 77) / 1 - 0.5) * 0.6;
    pos.setXYZ(i, x * k, y + (vn(Math.round(a * 1.6 + 3), Math.round(y * 14), 78) - 0.5) * 0.05, z * k);
  }
  g.computeVertexNormals(); return g;
}
// rocks in the beds and on the crags, birch along the banks
function waterSide(m, C, WW, r) {
  const rocks = [], slabs = [], birch = [], pine = [], R2 = () => (r() % 1000) / 1000;
  WW.main.forEach((p, i) => {
    const nx = -p.tz, nz = p.tx;
    for (const sd of [-1, 1]) {
      if (R2() < 0.12) { const o = sd * (p.wid + 0.02 + R2() * 0.06), x = p.x + nx * o, z = p.z + nz * o; rocks.push([x, H(x, z) + 0.01, z, 0.045 + R2() * 0.06, R2()]); }
      if (R2() < 0.035) { const o = sd * (p.wid + 0.08), x = p.x + nx * o, z = p.z + nz * o; slabs.push([x, H(x, z) - 0.01, z, 0.24 + R2() * 0.12, 0.05, 0.13, Math.atan2(-p.tz, p.tx) + (R2() - 0.5) * 0.4]); }
      if (i % 6 === 0 && R2() < 0.55) { const o = sd * (p.wid + 0.3 + R2() * 0.35), x = p.x + nx * o, z = p.z + nz * o, t = cellAt(x, z); if ((t === E.RIVER || t === -1) && o * sd < p.fw) (R2() < 0.7 ? birch : pine).push([x, z, 0.7 + R2() * 0.35]); }
    }
    if (p.fd > 0.5 && R2() < 0.4) { const o = (R2() * 2 - 1) * p.wid * 0.8, x = p.x + nx * o, z = p.z + nz * o; rocks.push([x, p.W - 0.012, z, 0.05 + R2() * 0.04, R2(), 0.35]); }
  });
  (WW.fords || []).forEach(f => {
    const p = WW.main.reduce((a, b) => Math.abs(b.s - f) < Math.abs(a.s - f) ? b : a), nx = -p.tz, nz = p.tx;
    // stepping stones from bank to bank across the water as it is drawn here
    let hwA = 0.05, hwB = 0.05; while (hwA < 1.2 && wAt(p.x + nx * hwA, p.z + nz * hwA) > -9) hwA += 0.03; while (hwB < 1.2 && wAt(p.x - nx * hwB, p.z - nz * hwB) > -9) hwB += 0.03;
    const span = hwA + hwB + 0.08, n = Math.max(5, Math.ceil(span / 0.12));
    for (let k = 0; k < n; k++) { const o = -hwB - 0.04 + k / (n - 1) * span, a = (R2() - 0.5) * 0.06, x = p.x + nx * o + p.tx * a, z = p.z + nz * o + p.tz * a; rocks.push([x, Math.max(p.W, wAt(x, z), H(x, z)) + 0.04, z, 0.11 + R2() * 0.03, R2(), 0.42, 1]); }
  });
  (WW.falls || []).forEach(f => {
    const p = WW.main.reduce((a, b) => Math.abs(b.s - f) < Math.abs(a.s - f) ? b : a), nx = -p.tz, nz = p.tx, up = WW.main.find(q => q.s > f - 0.2) || p;
    for (let k = -3; k <= 3; k++) { if (R2() < 0.3) continue; const o = k / 3 * (p.wid + 0.06), a = (R2() - 0.5) * 0.35 + o * 0.6, x = p.x + nx * o + p.tx * a, z = p.z + nz * o + p.tz * a; rocks.push([x, Math.max(H(x, z), wAt(x, z) - 0.03), z, 0.05 + R2() * 0.05, R2(), 0.5]); }
    for (let k = 0; k < 5; k++) { const o = (R2() * 2 - 1) * p.wid, a = (R2() - 0.3) * 0.4, x = p.x + nx * o + p.tx * a, z = p.z + nz * o + p.tz * a; rocks.push([x, p.W + 0.01, z, 0.05 + R2() * 0.05, R2()]); }
  });
  WW.burns.forEach(b => b.forEach(p => { if (!p.rill && R2() < 0.1) { const o = (R2() * 2 - 1) * (p.wid + 0.04), x = p.x - p.tz * o, z = p.z + p.tx * o; rocks.push([x, H(x, z) + 0.005, z, 0.03 + R2() * 0.035, R2()]); } }));
  // scree under the crags
  for (let k = 0; k < 2600 && rocks.length < 700; k++) {
    const x = (R2() - 0.5) * 2 * (EXT - 3), z = (R2() - 0.5) * 2 * (EXT - 3), e = 0.12, s = Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e);
    if (s > 1.2 && R2() < 0.5) { const t = cellAt(x, z); if (t === E.RIVER || t === E.FORD || t === E.BRIDGE) continue; rocks.push([x, H(x, z), z, (t === -1 ? 0.09 : 0.05) + R2() * 0.08, R2()]); }
  }
  return { rocks, slabs, birch, pine };
}
function buildWorld(m) { const it = buildWorldG(m); let r = it.next(); while (!r.done) r = it.next(); }
function* buildWorldG(m) {
  if (curMap === m) return;
  curMap = m;
  th = new Float32Array(E.W * E.W);
  // hex heights from the engine; the water cuts its own beds below
  E.CELLS.forEach(([q, r]) => {
    const k = E.I(q, r), t = m.t[k];
    let v;
    if (m.e) v = 0.02 + m.e[k] * HSC + ([E.RIVER, E.FORD, E.BRIDGE, E.MARSH].includes(t) ? 0 : (E.hash(q, r, m.seed) % 9) / 120);
    else { v = TH[t]; if (t === E.GRASS) v += (E.hash(q, r, m.seed) % 9) / 100 - 0.04; }
    th[k] = v;
  });
  bridgeLiftC.clear(); siteOff.clear();
  thW = m.wl ? Float32Array.from(m.wl, v => 0.02 + v * HSC) : null;
  const WW = buildWaterways(m); curWater = WW;
  WW.nA = WW.nA0 != null ? WW.nA0 : WW.main.length;
  const C = yield* carveTerrainG(m, WW); hgrid = C.h; wgrid = C.wg; lastC = C;
  scene.remove(world); world = new THREE.Group(); scene.add(world); stdFlags = [];
  const NV = GN * GN, P3 = new Float32Array(NV * 3), UV = new Float32Array(NV * 2), cols = new Float32Array(NV * 3), col = new THREE.Color(), c2 = new THREE.Color(), idx = [];
  for (let iz = 0; iz < GN; iz++) { if (iz % 20 === 19) yield 0; for (let ix = 0; ix < GN; ix++) {
    const i = iz * GN + ix, x = AX[ix], z = AX[iz];
    P3[i * 3] = x; P3[i * 3 + 1] = hgrid[i]; P3[i * 3 + 2] = z; UV[i * 2] = (x + EXT) / (2 * EXT); UV[i * 2 + 1] = 1 - (z + EXT) / (2 * EXT);
    paintTerrain(m, C, x, z, ix, iz, col, c2);
    cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b;
    if (ix < GN - 1 && iz < GN - 1) { if (C.flip && C.flip[i]) idx.push(i, i + GN, i + GN + 1, i, i + GN + 1, i + 1); else idx.push(i, i + GN, i + 1, i + 1, i + GN, i + GN + 1); }
  } }
  yield 0;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P3, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  yield 0;
  if (typeof bakeFlow === 'function') bakeFlow();
  yield 0;
  terrain = mesh(geo, L('#ffffff', { vertexColors: true, map: STROKES }, 0.11, { one: true, keepMap: true }), 0, 0, 0, false); terrain.receiveShadow = true; world.add(terrain);
  // the water: river, burns and lochans
  waterU.noise.value = typeof noiseTex !== 'undefined' ? noiseTex : null;
  const wm = waterMat();
  const rw = p => p.wid + 0.07;
  const under = L => { let lv = null; const out = L.map(p => Object.assign({}, p)); out.forEach(p => { if (p.loch) lv = p.W; }); if (lv == null) return out; out.forEach((p, i) => { let near = 1e9; for (let j = Math.max(0, i - 12); j <= Math.min(out.length - 1, i + 12); j++) if (out[j].loch) near = Math.min(near, Math.abs(j - i)); if (near <= 12) { const f = 1 - near / 12; p.W = Math.min(p.W, out[i].W * (1 - f) + (lv - 0.006) * f); if (near === 0) p.W = lv - 0.006; } }); return out; };
  world.add(mesh(C.wgeo, simWaterMat(), 0, 0, 0, false));
  // hex outlines (inked)
  const gp = [];
  for (const [q, r] of E.CELLS) {
    const [cx, cz] = hx(q, r);
    for (let k = 0; k < 6; k++) {
      if (k > 2) { const [a, b] = E.DIRS[[5, 0, 1, 2, 3, 4][k]]; if (E.inB(q + a, r + b)) continue; }
      const a1 = Math.PI / 180 * (60 * k - 30), a2 = Math.PI / 180 * (60 * k + 30);
      const x1 = cx + S * Math.cos(a1), z1 = cz + S * Math.sin(a1), x2 = cx + S * Math.cos(a2), z2 = cz + S * Math.sin(a2), xm = (x1 + x2) / 2, zm = (z1 + z2) / 2;
      gp.push(x1, H(x1, z1) + 0.03, z1, xm, H(xm, zm) + 0.03, zm, xm, H(xm, zm) + 0.03, zm, x2, H(x2, z2) + 0.03, z2);
    }
  }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  gridLines = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: '#5a4630', transparent: true, opacity: 0.22, depthWrite: false }));
  gridLines.visible = false; // the user hates the full thin grid; the survey contour strokes (buildContours) mark the ground instead
  world.add(gridLines);
  yield 0;
  // trees
  const r = E.rng(E.hash(m.seed, 'trees')), spots = [];
  for (const [q, rr] of E.CELLS) if (m.t[E.I(q, rr)] === E.FOREST) { const [cx, cz] = hx(q, rr); for (let k = 0; k < 4; k++) spots.push([cx + ((r() % 76) - 38) / 100, cz + ((r() % 76) - 38) / 100, 0.85 + (r() % 40) / 100]); }
  for (let k = 0; k < 360; k++) {
    const x = ((r() % 1000) / 1000 - 0.5) * (2 * EXT - 4), z = ((r() % 1000) / 1000 - 0.5) * (2 * EXT - 4);
    const [fq, fr] = toFrac(x, z); if (Math.max(Math.abs(fq), Math.abs(fr), Math.abs(fq + fr)) < R + 1.4) continue;
    if (H(x, z) > 2.8 || vnoise(x / 5, z / 5, 11) < 0.45) continue;
    spots.push([x, z, 0.9 + (r() % 60) / 100]);
  }
  const dryAt = (x, z) => [[0, 0], [0.18, 0], [-0.18, 0], [0, 0.18], [0, -0.18]].every(([dx, dz]) => wAt(x + dx, z + dz) < H(x + dx, z + dz) - 0.02);
  for (let i = spots.length - 1; i >= 0; i--) if (!dryAt(spots[i][0], spots[i][1])) spots.splice(i, 1);
  const side = waterSide(m, C, WW, E.rng(E.hash(m.seed, 'banks')));
  side.slabs = side.slabs.filter(sl => !(wAt(sl[0], sl[2]) > H(sl[0], sl[2]) - 0.01));
  side.rocks = side.rocks.filter(rk => !(wAt(rk[0], rk[2]) > H(rk[0], rk[2]) + 0.005 && Math.abs(rk[1] - H(rk[0], rk[2])) < 0.03));
  // no tree stands in water; a rock stands in water only where it's shallow (ford stones excepted)
  side.pine = side.pine.filter(sp => dryAt(sp[0], sp[1])); side.birch = side.birch.filter(sp => dryAt(sp[0], sp[1]));
  side.rocks = side.rocks.filter(rk => rk[6] === 1 || !(wAt(rk[0], rk[2]) - H(rk[0], rk[2]) > 0.045));
  const pines = side.pine.slice(), birches = side.birch.slice(), larch = [];
  spots.forEach((sp, i) => { const v = E.hash(m.seed, i, 'b') % 100; (v < 30 ? birches : v < 45 ? larch : pines).push(sp); });
  const mm = new THREE.Matrix4(), tc = new THREE.Color(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vs = new THREE.Vector3(), vp = new THREE.Vector3();
  // native trees of the glen: Scots pine (flat-crowned old trees, tiered young ones), birch, and aspen and rowan in autumn colour.
  // Each kind is a few baked variants (trunk and crown clumps in one geometry, vertex-coloured), instanced over its spots.
  const kinds = treeKinds(), byKind = {};
  const put = (k, sp) => (byKind[k] = byKind[k] || []).push(sp);
  pines.forEach((sp, i) => { const h = E.hash(sp[0] * 100 | 0, sp[1] * 100 | 0, 31); put(h % 10 < 3 ? 'young' : 'pine' + (h % 3), sp); });
  larch.forEach((sp, i) => { const h = E.hash(sp[0] * 100 | 0, sp[1] * 100 | 0, 32); put(h % 3 ? 'aspen' : 'rowan', sp); });
  birches.forEach((sp, i) => { const h = E.hash(sp[0] * 100 | 0, sp[1] * 100 | 0, 33); put('birch' + (h % 2), sp); });
  const treeM = L('#ffffff', { vertexColors: true }, 0.035);
  Object.keys(byKind).forEach(k => {
    const list = byKind[k], im = new THREE.InstancedMesh(kinds[k], treeM, list.length);
    list.forEach(([x, z, s], i) => {
      const hs = E.hash(x * 100 | 0, z * 100 | 0, 7), lean = ((hs >> 3) % 9 - 4) * 0.012;
      ee.set(lean, (hs % 628) / 100, ((hs >> 6) % 9 - 4) * 0.012); qq.setFromEuler(ee);
      const w = 0.9 + (hs % 5) / 20;
      mm.compose(vp.set(x, H(x, z) - 0.02, z), qq, vs.set(s * w, s * (0.92 + ((hs >> 4) % 7) / 30), s * w)); im.setMatrixAt(i, mm);
      const v = 0.9 + ((hs >> 9) % 11) / 50; im.setColorAt(i, tc.setRGB(v, v * (0.97 + ((hs >> 2) % 5) / 80), v * 0.97));
    });
    im.castShadow = true; world.add(im);
  });
  // rocks and slabs
  const rockG = new THREE.DodecahedronGeometry(1, 0), rk = new THREE.InstancedMesh(rockG, L('#ffffff', null, 0.28), Math.max(1, side.rocks.length));
  rk.count = side.rocks.length;
  side.rocks.forEach(([x, y, z, sc, rnd, flat, pale], i) => {
    ee.set(rnd * 3, rnd * 7, rnd * 5); qq.setFromEuler(ee);
    mm.compose(vp.set(x, y, z), qq, vs.set(sc * (1 + rnd * 0.4), sc * (flat || 0.6), sc)); rk.setMatrixAt(i, mm); rk.setColorAt(i, tc.set(pale ? ['#d4ccba', '#c8bfab'][(rnd * 40 | 0) % 2] : ['#a39e92', '#8f8a80', '#b8b2a5', '#7d786f'][(rnd * 40 | 0) % 4]));
  });
  rk.castShadow = true; world.add(rk);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), L('#ffffff', null, 0.25), Math.max(1, side.slabs.length));
  sl.count = side.slabs.length;
  side.slabs.forEach(([x, y, z, w, hh, d, ang], i) => { ee.set(0, ang, 0.06); qq.setFromEuler(ee); mm.compose(vp.set(x, y, z), qq, vs.set(w, hh, d)); sl.setMatrixAt(i, mm); sl.setColorAt(i, tc.set(i % 2 ? '#a59f93' : '#928c81')); });
  world.add(sl);
  yield 0;
  tuftMesh = buildTufts(m); tuftMesh.visible = SET.grass; world.add(tuftMesh);
  world.add(buildUnderstory(m, spots));
  const reeds = [];
  C.shore.forEach(([x, z]) => { for (let k = 0; k < 2; k++) reeds.push([x + ((r() % 30) - 15) / 100, z + ((r() % 30) - 15) / 100]); });
  for (const [q, rr] of E.CELLS) if (m.t[E.I(q, rr)] === E.MARSH) { const [cx, cz] = hx(q, rr); for (let k = 0; k < 9; k++) { const x = cx + ((r() % 90) - 45) / 100, z = cz + ((r() % 90) - 45) / 100; if (wAt(x, z) < -1) reeds.push([x, z]); } }
  if (reeds.length) { const rm = new THREE.InstancedMesh(rushGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), reeds.length); reeds.forEach(([x, z], i) => { const hh = E.hash(i, 31) >>> 0, sc = 0.75 + (hh % 50) / 100; mm.makeRotationY((hh >>> 6) % 628 / 100); mm.scale(new THREE.Vector3(sc, sc * (0.85 + ((hh >>> 12) % 30) / 100), sc)); mm.setPosition(x, H(x, z) - 0.005, z); rm.setMatrixAt(i, mm); }); world.add(rm); }
  yield 0;
  world.add(buildWaterPlants(m, C));
  const stone = L('#b3a88f'), stoneD = L('#968b74');
  for (const [q, rr] of E.CELLS) {
    const t = m.t[E.I(q, rr)], [cx, cz] = hx(q, rr);
    if (t === E.WALL) {
      const links = E.DIRS.map(([a, b], i) => E.inB(q + a, rr + b) && m.t[E.I(q + a, rr + b)] === E.WALL ? i : -1).filter(i => i >= 0);
      const dirs = links.length ? links : [0];
      for (const d of dirs) { const [a, b] = E.DIRS[d], [dx, dz] = hx(a, b), len = Math.hypot(dx, dz) / 2; if ([0.1, 0.25, 0.4].some(f => wAt(cx + dx * f, cz + dz * f) > H(cx + dx * f, cz + dz * f) - 0.03)) continue; const w = mesh(new THREE.BoxGeometry(0.17, 0.24, len + 0.08), stone, cx + dx / 4, H(cx, cz) + 0.1, cz + dz / 4); w.rotation.y = Math.atan2(dx, dz); world.add(w); }
      world.add(mesh(new THREE.DodecahedronGeometry(0.13), stoneD, cx, H(cx, cz) + 0.22, cz));
    } else if (t === E.BRIDGE) {
      // the bridge stands where the water actually runs through its hex, square across the flow
      let bp = null, bd0 = 1e9; WW.main.forEach(p => { if (p.loch) return; const d = (p.x - cx) ** 2 + (p.z - cz) ** 2; if (d < bd0) { bd0 = d; bp = p; } });
      const [bx0, bz0] = bp && bd0 < 0.5 ? [bp.x, bp.z] : [cx, cz];
      const by = bridgeLift(q, rr), g = new THREE.Group(); g.position.set(bx0, by, bz0);
      const wet = E.DIRS.map(([a, b]) => [q + a, rr + b]).filter(([a, b]) => E.inB(a, b) && [E.RIVER, E.FORD].includes(m.t[E.I(a, b)]));
      let fx = 1, fz = 0; if (wet.length >= 2) { const [ax, az] = hx(...wet[0]), [bx, bz] = hx(...wet[wet.length - 1]); fx = bx - ax; fz = bz - az; } else if (wet.length) { const [ax, az] = hx(...wet[0]); fx = ax - cx; fz = az - cz; }
      // the deck (local x) runs across the flow: perpendicular to (fx, fz)
      if (bp && bd0 < 0.5) { fx = bp.tx; fz = bp.tz; }
      g.rotation.y = Math.atan2(-fx, -fz); g.updateMatrixWorld();
      // an old hump-backed Scots bridge: one round arch of rubble stone, a ring of voussoirs, low parapets with coping, splayed wing walls
      const HL = 1.02, WD = 0.62, top = x => 0.2 - 0.21 * (x / HL) * (x / HL), AR = 0.4, AY = -0.3;
      const prof = new THREE.Shape(); prof.moveTo(-HL, -0.62); for (let k = 0; k <= 20; k++) { const x = -HL + 2 * HL * k / 20; prof.lineTo(x, top(x)); } prof.lineTo(HL, -0.62); prof.closePath();
      const hole = new THREE.Path(); hole.moveTo(AR, -0.58); hole.lineTo(AR, AY); hole.absarc(0, AY, AR, 0, Math.PI, false); hole.lineTo(-AR, -0.58); hole.closePath(); prof.holes.push(hole);
      const body = new THREE.ExtrudeGeometry(prof, { depth: WD, bevelEnabled: false, curveSegments: 18 }); body.translate(0, 0, -WD / 2);
      const faceM = rubbleP([2.2, 2.2]), deckM = rubbleP([2.2, 1.6], '#c2b293');
      g.add(mesh(body, [faceM, deckM], 0, 0, 0));
      // parapets follow the hump; coping stones on top
      const band = (lo, hi, x0, x1) => { const sh = new THREE.Shape(); sh.moveTo(x0, top(x0) + lo); for (let k = 0; k <= 16; k++) { const x = x0 + (x1 - x0) * k / 16; sh.lineTo(x, top(x) + hi); } for (let k = 16; k >= 0; k--) { const x = x0 + (x1 - x0) * k / 16; sh.lineTo(x, top(x) + lo); } return sh; };
      const parM = rubbleP([3, 3]), copeM = PM('#b9b09c');
      for (const sz of [-1, 1]) {
        const pg = new THREE.ExtrudeGeometry(band(-0.02, 0.13, -HL, HL), { depth: 0.07, bevelEnabled: false }); pg.translate(0, 0, -0.035);
        g.add(mesh(pg, parM, 0, 0, sz * (WD / 2 - 0.035)));
        const cg = new THREE.ExtrudeGeometry(band(0.13, 0.165, -HL - 0.01, HL + 0.01), { depth: 0.095, bevelEnabled: false }); cg.translate(0, 0, -0.0475);
        g.add(mesh(cg, copeM, 0, 0, sz * (WD / 2 - 0.035)));
        // voussoirs: a ring of dressed stones round the arch on each face, the keystone a touch proud
        const ring = 13;
        for (let k = 0; k < ring; k++) {
          const a = Math.PI * (k + 0.5) / ring, key = k === (ring - 1) / 2, rr = AR + 0.05;
          const v = mesh(new THREE.BoxGeometry(key ? 0.13 : 0.11, 2 * AR * Math.sin(Math.PI / ring / 2) * 1.25 - 0.012, 0.03), PM(k % 2 ? '#b3aa96' : '#a59d8b'), Math.cos(a) * rr, AY + Math.sin(a) * rr, sz * (WD / 2 + (key ? 0.02 : 0.012)));
          v.rotation.z = a; g.add(v);
        }
        // wing walls splay out to meet the banks at each end
        for (const sx of [-1, 1]) {
          const lx = sx * (HL + 0.2), lz = sz * (WD / 2 + 0.09), w = new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld), gy = Math.max(-0.15 + by, H(w.x, w.z)) - by;
          const ww = mesh(new THREE.BoxGeometry(0.46, 0.34, 0.07), rubbleP([1, 0.7]), lx, gy + 0.02, lz); ww.rotation.y = sx * sz * -0.42; g.add(ww);
          const cp = mesh(new THREE.BoxGeometry(0.48, 0.035, 0.095), copeM, lx, gy + 0.2, lz); cp.rotation.y = ww.rotation.y; g.add(cp);
          g.add(mesh(new THREE.BoxGeometry(0.11, 0.26, 0.11), copeM, sx * HL, top(HL) + 0.1, sz * (WD / 2 - 0.035)));
        }
      }
      world.add(g);
    }
  }
  m.objs.forEach(([q, rr], i) => {
    const onBridge = i === 0 && m.t[E.I(q, rr)] === E.BRIDGE, [hx0, hz0] = hx(q, rr), [cx, cz] = onBridge ? [hx0, hz0] : drySpot(hx0, hz0, 0.45), g = new THREE.Group();
    siteOff.set(q + ',' + rr, [cx - hx0, cz - hz0]);
    if (onBridge) g.position.set(cx + 0.8, 0.18, cz + 0.2);
    else {
      g.position.set(cx, H(cx, cz), cz);
      // a rubble-stone watch tower: battered base, tapered drum, corbelled crenellated parapet, slated caphouse, slit windows, a brazier for the night watch
      // painted-normal pilot: every part uses the stroke material, and the round parts are smooth enough for strokes to model them
      const wallM = rubbleP([3, 2.4]), dressed = PM('#b9b09c'), dark = PM('#2b2116'), slate = PM('#565d66'), iron = PM('#3a3530');
      g.add(mesh(new THREE.CylinderGeometry(0.33, 0.38, 0.16, 36, 2), rubbleP([4, 0.6]), 0, 0.03, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.92, 40, 8), wallM, 0, 0.5, 0));
      { const band = mesh(new THREE.TorusGeometry(0.255, 0.018, 10, 48), dressed, 0, 0.93, 0); band.rotation.x = Math.PI / 2; g.add(band); }
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const c = mesh(new THREE.BoxGeometry(0.07, 0.09, 0.06), dressed, Math.cos(a) * 0.27, 0.99, Math.sin(a) * 0.27); c.rotation.y = -a; g.add(c); }
      const par = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 44, 1, true);
      { const pm = rubbleP([5, 0.6]); pm.side = THREE.DoubleSide; g.add(mesh(par, pm, 0, 1.08, 0)); }
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 40), PM('#8a7f6c'), 0, 1.04, 0));
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; const mb = mesh(new THREE.BoxGeometry(0.1, 0.09, 0.07), dressed, Math.cos(a) * 0.305, 1.17, Math.sin(a) * 0.305); mb.rotation.y = -a + Math.PI / 2; g.add(mb); }
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.2, 28, 2), rubbleP([1.6, 0.5]), -0.06, 1.14, -0.04));
      g.add(mesh(new THREE.ConeGeometry(0.2, 0.34, 32, 4), slate, -0.06, 1.41, -0.04));
      g.add(mesh(new THREE.SphereGeometry(0.025, 12, 8), dressed, -0.06, 1.59, -0.04));
      // brazier on the parapet where the night torch burns
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.05, 16), iron, 0, 1.05, 0.24));
      // door with a stone surround, a couple of steps, and slit windows up the drum
      const door = mesh(new THREE.BoxGeometry(0.11, 0.17, 0.02), dark, 0, 0.18, 0.31); door.rotation.x = -0.07; g.add(door);
      const lint = mesh(new THREE.BoxGeometry(0.16, 0.035, 0.035), dressed, 0, 0.28, 0.305); lint.rotation.x = -0.07; g.add(lint);
      g.add(mesh(new THREE.BoxGeometry(0.18, 0.04, 0.09), dressed, 0, 0.1, 0.37)); g.add(mesh(new THREE.BoxGeometry(0.18, 0.04, 0.08), dressed, 0, 0.06, 0.43));
      [[0.55, 0.3], [0.62, 2.4], [0.78, 4.2], [0.45, 1.3]].forEach(([y, a]) => { const rr = 0.32 - (y - 0.04) * 0.077, sl = mesh(new THREE.BoxGeometry(0.022, 0.1, 0.02), dark, Math.sin(a) * rr, y, Math.cos(a) * rr); sl.rotation.y = a; g.add(sl); });
    }
    const top = onBridge ? 0 : 0.75;
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), L('#4b3a28'), 0.2, 0.75 + top, 0));
    const fl = mesh(new THREE.PlaneGeometry(0.56, 0.36), M('#f3ead2', { side: THREE.DoubleSide }), 0.5, 1.3 + top, 0);
    g.add(fl); stdFlags.push(fl); world.add(g);
  });
  yield 0;
  buildHamlets(m);
  yield 0;
  buildContours(m);
}
// contour lines on the hex edges where the ground steps up a band, like an old survey map
function buildContours(m) {
  if (!m.h) return;
  // the user loves these hand-drawn survey strokes; they are the only hex marking (the full thin grid is hidden)
  const CONTOURS = true;
  const buf = { p: [], c: [] }, wet = t => t === E.RIVER || t === E.FORD || t === E.BRIDGE;
  if (CONTOURS) for (const [q, r] of E.CELLS) for (let d = 0; d < 3; d++) {
    const q2 = q + E.DIRS[d][0], r2 = r + E.DIRS[d][1]; if (!E.inB(q2, r2)) continue;
    const ha = m.h[E.I(q, r)], hb = m.h[E.I(q2, r2)]; if (ha === hb || wet(m.t[E.I(q, r)]) || wet(m.t[E.I(q2, r2)])) continue;
    const [hi, lo] = ha > hb ? [[q, r], [q2, r2]] : [[q2, r2], [q, r]];
    const [ax, az] = hx(...hi), [bx, bz] = hx(...lo), l = Math.hypot(bx - ax, bz - az), vx = (bx - ax) / l, vz = (bz - az) / l, mx = (ax + bx) / 2, mz = (az + bz) / 2, half = S * 0.46;
    const seed = (E.hash(q, r, d) % 997) / 97;
    penStroke(buf, [[mx - vz * half, mz + vx * half], [mx + vz * half, mz - vx * half]], 0.05, '#4a3a26', seed, 0.025);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buf.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(buf.c, 3));
  const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  mm.renderOrder = 1; world.add(mm);
  // fords: a dashed ink crossing over the stepping stones, as an old map marks them
  if (curWater && curWater.fords && curWater.fords.length) {
    const fb = { p: [], c: [] };
    curWater.fords.forEach((f, fi) => {
      const p = curWater.main.reduce((a, b) => Math.abs(b.s - f) < Math.abs(a.s - f) ? b : a); if (!p.inMap) return;
      const nx = -p.tz, nz = p.tx, half = p.wid + 0.42;
      for (let o = -half, k = 0; o < half - 0.05; o += 0.2, k++) penStroke(fb, [[p.x + nx * o, p.z + nz * o], [p.x + nx * Math.min(half, o + 0.12), p.z + nz * Math.min(half, o + 0.12)]], 0.06, '#3b2c1c', fi * 7 + k, 0.01);
    });
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fb.p, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fb.c, 3));
    const fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    fm.renderOrder = 2; world.add(fm);
  }
}
let hamFlags = [];
// heather thatch, dark and rough, tied down with heather ropes
function thatchTexture() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = E.rng(E.hash('heather'));
  g.fillStyle = '#5e4a35'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { g.strokeStyle = ['#6e5640', '#4f3d2c', '#7a6249', '#5a4a3a', '#6b5a4a', '#584536'][r() % 6]; g.globalAlpha = 0.6; g.lineWidth = 1 + r() % 2; const x = r() % N, y = r() % N; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() % 7) - 3, y + 4 + r() % 8); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(120,96,110,0.35)'; g.fillRect(r() % N, r() % N, 2, 2); }
  g.globalAlpha = 0.45; g.strokeStyle = '#2f2419'; g.lineWidth = 1.4;
  for (let x = 10; x < N; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// turf walls: cut sods laid in courses, grass side out, earth showing at the joints
function turfTexture() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = E.rng(E.hash('turf'));
  g.fillStyle = '#4a3a28'; g.fillRect(0, 0, N, N);
  for (let y = 0, row = 0; y < N; y += 16, row++) for (let x = -(row % 2) * 14; x < N; x += 28) { g.fillStyle = ['#6b6a3e', '#5d5a36', '#77714a', '#625e3a', '#6f6542'][r() % 5]; g.fillRect(x + 1, y + 2, 26, 12); g.fillStyle = 'rgba(70,52,34,0.5)'; g.fillRect(x + 1, y + 11, 26, 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(210,205,196,0.8)'); gr.addColorStop(0.6, 'rgba(190,184,176,0.3)'); gr.addColorStop(1, 'rgba(180,175,168,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
let hamSmoke = [];
// a hipped roof: two long slopes up to a short ridge, the ends hipped
function hipRoof(l, w, h) {
  const L2 = l / 2, W2 = w / 2, rr = Math.max(0.02, L2 - W2 * 0.95), A = [-L2, 0, -W2], B = [L2, 0, -W2], C = [L2, 0, W2], D = [-L2, 0, W2], R1 = [-rr, h, 0], R2 = [rr, h, 0];
  const tris = [[A, B, R2], [A, R2, R1], [C, D, R1], [C, R1, R2], [B, C, R2], [D, A, R1]], p = [], uv = [];
  tris.forEach((t, k) => t.forEach(v => { p.push(...v); uv.push(k < 4 ? v[0] * 3 : v[2] * 3, (k < 4 ? Math.hypot(v[1], Math.abs(v[2]) - W2) : Math.hypot(v[1], Math.abs(v[0]) - L2)) * 3); }));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); return geo;
}
// a Highland township of about 1400: low houses of turf on a rubble footing under heather thatch, a longhouse with the byre at one end,
// peat smoke seeping through the roofs (no chimneys), a wattle-fenced kailyard, a turf dyke, a peat stack and stooks of oats
function buildHamlets(m) {
  hamFlags = []; hamSmoke = [];
  const thatchT = thatchTexture(); thatchT.repeat.set(1, 1);
  const turfT = turfTexture(); turfT.repeat.set(3, 1);
  const thatch = PM('#ffffff', { map: thatchT, side: THREE.DoubleSide }), turf = PM('#ffffff', { map: turfT }), foot = rubbleP([3, 3]), dykeTurf = L('#ffffff', { map: turfT });
  const woodM = L('#5e4630'), wattleM = L('#7a5e3e'), dark = L('#241b12'), peat = L('#4a3627'), straw = L('#b39a5e'), ridge = L('#5b5a36');
  const smokeM = new THREE.SpriteMaterial({ map: smokeTex, color: '#cfc9bd', transparent: true, depthWrite: false, opacity: 0.5 });
  const house = (len, wid, byre) => {
    const c = new THREE.Group(), rc = 0.035, hl = len / 2 - rc, hw = wid / 2 - rc;
    const sh = new THREE.Shape(); sh.moveTo(-hl, -wid / 2); sh.lineTo(hl, -wid / 2); sh.absarc(hl, -hw, rc, -Math.PI / 2, 0, false); sh.lineTo(len / 2, hw); sh.absarc(hl, hw, rc, 0, Math.PI / 2, false); sh.lineTo(-hl, wid / 2); sh.absarc(-hl, hw, rc, Math.PI / 2, Math.PI, false); sh.lineTo(-len / 2, -hw); sh.absarc(-hl, -hw, rc, Math.PI, Math.PI * 1.5, false);
    const ext = (d, y0, mat) => { const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 }); geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); return mesh(geo, mat, 0, 0, 0); };
    c.add(ext(0.09, -0.05, foot));
    const tw = ext(0.065, 0.04, turf); tw.scale.set(0.985, 1, 0.97); c.add(tw);
    // heather thatch on a hipped roof, a turf ridge along the top
    const rf = mesh(hipRoof(len + 0.04, wid + 0.05, 0.15), thatch, 0, 0.1, 0); c.add(rf);
    const rl = Math.max(0.04, (len + 0.04) - (wid + 0.05) * 0.95);
    c.add(mesh(new THREE.BoxGeometry(rl, 0.022, 0.035), ridge, 0, 0.25, 0));
    // low door on the long side, a wattle door half open; the byre end gets its own wider door
    c.add(mesh(new THREE.BoxGeometry(0.045, 0.075, 0.02), dark, byre ? -len * 0.12 : 0, 0.07, wid / 2 + 0.003));
    if (byre) { c.add(mesh(new THREE.BoxGeometry(0.06, 0.07, 0.02), dark, len * 0.3, 0.065, wid / 2 + 0.003)); c.add(mesh(new THREE.BoxGeometry(0.012, 0.15, wid * 0.9), L('#4a3b2a'), len * 0.12, 0.1, 0)); }
    return c;
  };
  (m.hamlets || []).forEach(([q, rr], i) => {
    const [hx0, hz0] = hx(q, rr), [cx, cz] = drySpot(hx0, hz0, 0.8), g = new THREE.Group(); siteOff.set(q + ',' + rr, [cx - hx0, cz - hz0]); g.position.set(cx, H(cx, cz), cz); g.rotation.y = (E.hash(m.seed, 'ham', i) % 628) / 100;
    // an irregular cluster: the longhouse (folk at one end, cattle at the other), a smaller house, a barn
    const spots = [[-0.2, -0.13, 0.3, 0.5, 0.2, 1], [0.24, -0.02, -0.55, 0.3, 0.18, 0], [0.0, 0.25, 1.25, 0.26, 0.16, 0]];
    spots.forEach(([a, b, rot, len, wid, byre], k) => {
      const c = house(len, wid, byre); c.position.set(a, 0, b); c.rotation.y = rot; g.add(c);
      // peat smoke seeps up through the thatch of the dwellings
      if (k < 2) for (let j = 0; j < 3; j++) { const sp = new THREE.Sprite(smokeM.clone()); const ox = Math.cos(rot) * (byre ? -len * 0.18 : 0), oz = -Math.sin(rot) * (byre ? -len * 0.18 : 0); sp.position.set(a + ox, 0.26, b + oz); sp.userData = { x: a + ox, z: b + oz, ph: j / 3 + k * 0.37 + i * 0.13 }; g.add(sp); hamSmoke.push(sp); }
    });
    // kailyard fenced with wattle hurdles on stakes
    const hurdle = (x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
      const w = mesh(new THREE.BoxGeometry(l, 0.055, 0.012), wattleM, (x0 + x1) / 2, 0.035, (z0 + z1) / 2); w.rotation.y = -ang; g.add(w);
      for (let k = 0, n = Math.max(2, Math.round(l / 0.09)); k <= n; k++) { const t = k / n; g.add(mesh(new THREE.BoxGeometry(0.012, 0.085, 0.012), woodM, x0 + dx * t, 0.04, z0 + dz * t)); }
    };
    hurdle(-0.47, 0.42, 0.28, 0.42); hurdle(-0.47, 0.42, -0.47, 0.12); hurdle(-0.47, 0.12, -0.32, 0.12);
    // rigs of kail and bere in the yard
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.BoxGeometry(0.06, 0.018, 0.24), L(k % 2 ? '#56603a' : '#4a3c2a'), -0.4 + k * 0.08, 0.005, 0.3));
    // a turf dyke off to the far side, the head dyke that kept the beasts off the infield
    const dk = mesh(new THREE.BoxGeometry(0.6, 0.06, 0.07), dykeTurf, 0.12, 0.02, -0.4); dk.rotation.y = 0.2; g.add(dk);
    g.add(mesh(new THREE.BoxGeometry(0.11, 0.06, 0.07), peat, 0.38, 0.03, -0.2)); g.add(mesh(new THREE.BoxGeometry(0.09, 0.03, 0.055), L('#5a4331'), 0.38, 0.075, -0.2));
    [[0.14, 0.42], [0.2, 0.47], [0.08, 0.48]].forEach(([x, z]) => g.add(mesh(new THREE.ConeGeometry(0.03, 0.09, 6), straw, x, 0.045, z)));
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 5), woodM, 0.36, 0.4, 0.2));
    const fl = mesh(new THREE.PlaneGeometry(0.3, 0.2), M('#f3ead2', { side: THREE.DoubleSide }), 0.52, 0.7, 0.2);
    g.add(fl); hamFlags.push(fl); world.add(g);
  });
}
// peat smoke: each wisp rises, drifts with the wind and thins out, then starts again at the roof
function smokeTick(now) {
  for (const sp of hamSmoke) { const u = sp.userData, t = (now / 6000 + u.ph) % 1; sp.position.set(u.x + t * 0.18, 0.24 + t * 0.5, u.z + t * 0.06); sp.scale.setScalar(0.08 + t * 0.22); sp.material.opacity = 0.28 * Math.sin(t * Math.PI); }
}
function setFlags(obj, ham) {
  stdFlags.forEach((f, i) => f.material.color.set(obj[i] >= 0 ? colorOf(obj[i]) : '#f3ead2'));
  hamFlags.forEach((f, i) => f.material.color.set(ham && ham[i] >= 0 ? colorOf(ham[i]) : '#f3ead2'));
  buildZones(obj, ham);
}
// every objective and hamlet has a badge above it: a star for glory, a coin for silver.
// Tap one (or the site) and the ground it can be taken from washes gold for a few seconds.
let zoneMesh = null, siteKey = '', zoneShow = null;
function showZone(q, r, kind, secs) {
  if (zoneMesh) { zoneMesh.parent && zoneMesh.parent.remove(zoneMesh); zoneMesh.geometry.dispose(); zoneMesh.material.dispose(); zoneMesh = null; }
  const p = [], c = [], col = new THREE.Color(kind === 'obj' ? '#f0b42a' : '#cfd8de'), R0 = S * 0.985;
  const at = (x, z) => { const [hq, hr] = toHex(x, z); return (E.inB(hq, hr) && curMap.t[E.I(hq, hr)] === E.BRIDGE ? 0.24 : Math.max(-0.2, H(x, z))) + 0.05; };
  for (const [a, b] of E.CELLS) {
    if (E.hd(a, b, q, r) > 1) continue;
    const [cx, cz] = hx(a, b), ring = k => { const out = []; for (let j = 0; j < 12; j++) { const ang = Math.PI / 6 + j * Math.PI / 6, rad = (j % 2 ? Math.cos(Math.PI / 6) : 1) * R0 * k; const t2 = Math.PI / 6 * Math.floor(j / 2) * 2 + Math.PI / 6, x = cx + Math.cos(ang) * rad, z = cz + Math.sin(ang) * rad; out.push([x, at(x, z), z]); } return out; };
    const C = [cx, at(cx, cz), cz], A = ring(0.5), B = ring(1);
    const tri = (u, v, w) => { p.push(...u, ...v, ...w); for (let k = 0; k < 3; k++) c.push(col.r, col.g, col.b); };
    for (let j = 0; j < 12; j++) { const n = (j + 1) % 12; tri(C, A[j], A[n]); tri(A[j], B[j], B[n]); tri(A[j], B[n], A[n]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  zoneMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
  zoneMesh.renderOrder = 1; world.add(zoneMesh);
  zoneShow = { t0: performance.now(), dur: (secs || 3.5) * 1000 * (window.__zoneSlow || 1) };
}
function tickZone(now) {
  if (!zoneMesh || !zoneShow) return;
  const t = (now - zoneShow.t0) / zoneShow.dur, a = t < 0.12 ? t / 0.12 : t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1;
  zoneMesh.material.opacity = 0.42 * a;
  if (t >= 1) { world.remove(zoneMesh); zoneMesh.geometry.dispose(); zoneMesh.material.dispose(); zoneMesh = null; zoneShow = null; }
}
function siteCoach(q, r) {
  const { T, oi, hi } = siteInfo(q, r);
  coachFlash(`<b>${oi >= 0 ? curMap.objNames[oi] : hi >= 0 ? curMap.hamNames[hi] : T.name}.</b> ${T.note}${hi >= 0 ? ` <span class="hk">${COIN}+${E.HAM_GOLD}<small>/turn</small></span><span class="hk">${svgI('flag')}+${E.ARMY_HAM}<small> army</small></span>` : ''}${T.cost < 99 ? ` Costs ${T.cost} to enter.` : ''}${oi >= 0 ? ` Hold it (no rival within 1 hex) for +1 glory a turn and ${curMap.objPerk[oi] === 'tower' ? `sight ${E.TOWER} hexes around it` : '+1 march for all your battalions'}.` : ''}`, 'info', 3900);
}
function siteInfo(q, r) {
  const T = E.terrainAt(curMap, q, r), oi = curMap.objs.findIndex(([a, b]) => a === q && b === r), hi = (curMap.hamlets || []).findIndex(([a, b]) => a === q && b === r);
  if (oi >= 0) showZone(q, r, 'obj', 3.9); else if (hi >= 0) showZone(q, r, 'ham', 3.9);
  return { T, oi, hi };
}
const siteEl = document.createElement('div'); siteEl.style.cssText = 'position:fixed;inset:0;pointer-events:none'; document.getElementById('labels').appendChild(siteEl);
siteEl.addEventListener('click', e => { const b = e.target.closest('.site'); if (b && mode === 'plan') { e.stopPropagation(); siteCoach(+b.dataset.q, +b.dataset.r); } });
function buildZones(obj, ham) {
  if (!curMap) return;
  const key = curMap.seed + ':' + obj.join(',') + '|' + (ham || []).join(',');
  if (key === siteKey && siteEl.children.length) return; siteKey = key;
  const badge = (q, r, i, kind, own) => `<div role="button" tabindex="0" aria-label="${kind === 'obj' ? esc(curMap.objNames[i]) : esc(curMap.hamNames[i])}" class="site ${kind}${own >= 0 ? ' own' : ''}${G && own === G.me ? ' mine' : ''}" data-q="${q}" data-r="${r}" data-k="${kind}" data-i="${i}" style="--c:${own >= 0 ? esc(colorOf(own)) : '#f3ead2'}">${kind === 'obj' ? '★' : COIN}</div>`;
  siteEl.innerHTML = curMap.objs.map(([q, r], i) => badge(q, r, i, 'obj', obj[i])).join('') + (curMap.hamlets || []).map(([q, r], i) => badge(q, r, i, 'ham', ham ? ham[i] : -1)).join('');
}
function placeSites() {
  const w = window.innerWidth, h = window.innerHeight, show = mode === 'plan' || mode === 'play';
  siteEl.style.display = show ? '' : 'none'; if (!show) return;
  for (const el of siteEl.children) {
    const q = +el.dataset.q, r = +el.dataset.r, [x, z] = hx(q, r);
    pv.set(x, hexY(q, r) + (el.dataset.k === 'obj' ? 1.55 : 1.05), z).project(camera);
    el.style.transform = `translate(${((pv.x + 1) / 2 * w).toFixed(1)}px,${((1 - pv.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`;
  }
}

// ---------- camps ----------
let tentPos = [];
function setupCamps(st) {
  scene.remove(campGroup); campGroup = new THREE.Group(); scene.add(campGroup); tentPos = [];
  st.players.forEach((p, seat) => {
    const [cq, cr] = E.CAMPS[p.camp], col = colorOf(seat), [wx, wz] = hx(cq, cr);
    const len = Math.hypot(wx, wz) || 1, ax = wx / len, az = wz / len, px = -az, pz = ax;
    const at = (a, b) => { const x = wx + ax * a + px * b, z = wz + az * a + pz * b; return [x, H(x, z), z]; };
    const team = M(col), canvasM = M('#efe4cb'), wood = L('#6b4c2e'), roof = L('#7a4a32');
    const add = (o, a, b, rot) => { const [x, y, z] = at(a, b); o.position.set(x, y, z); o.rotation.y = Math.atan2(ax, az) + (rot || 0); campGroup.add(o); return o; };
    const g = new THREE.Group();
    g.add(mesh(new THREE.ConeGeometry(0.38, 0.66, 8), team, 0, 0.33, 0)); g.add(mesh(new THREE.ConeGeometry(0.39, 0.2, 8, 1, true), canvasM, 0, 0.1, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.4, 5), wood, 0, 0.7, 0));
    g.add(mesh(new THREE.PlaneGeometry(0.44, 0.28), M(col, { side: THREE.DoubleSide }), 0.23, 1.25, 0));
    add(g, 1.9, 0); tentPos[seat] = new THREE.Vector3(...at(1.9, 0)).add(new THREE.Vector3(0, 1, 0));
    const hut = (w, d, h2, mat) => { const o = new THREE.Group(); o.add(mesh(new THREE.BoxGeometry(w, h2, d), mat, 0, h2 / 2, 0)); const rf = mesh(new THREE.CylinderGeometry(0.01, d * 0.62, w, 3), roof, 0, h2 + d * 0.28, 0); rf.rotation.z = Math.PI / 2; o.add(rf); return o; };
    add(hut(0.75, 0.42, 0.28, L('#a8926c')), 1.6, 1.45, Math.PI / 2);
    for (let k = 0; k < 1; k++) { const s2 = new THREE.Group(); s2.add(mesh(new THREE.BoxGeometry(0.3, 0.16, 0.22), wood, 0, 0.08, 0)); s2.add(mesh(new THREE.BoxGeometry(0.36, 0.03, 0.28), k % 2 ? team : canvasM, 0, 0.3, 0)); add(s2, 2.6 + k * 0.1, -1.3 + k * 0.42); }
    if (p.fork && p.fork.spear) { const s2 = hut(0.4, 0.36, 0.26, L('#8f8a7c')); s2.add(mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), L('#5e5d58'), 0.12, 0.42, 0.1)); add(s2, 2.7, 1.2); }
    { const f2 = hut(0.32, 0.3, 0.22, L('#a8926c')); const tg = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12), M('#efe4cb'), 0.4, 0.2, 0); tg.rotation.z = Math.PI / 2; f2.add(tg); add(f2, 1.4, -1.55); }
    { const s3 = new THREE.Group(); [[-0.35, 0], [0.35, 0], [0, -0.3], [0, 0.3]].forEach(([a, b]) => s3.add(mesh(new THREE.BoxGeometry(a ? 0.03 : 0.7, 0.1, a ? 0.6 : 0.03), wood, a, 0.08, b))); s3.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 0.26), L('#5a3d2b'), 0, 0.12, 0)); add(s3, 2.4, 2.2); }
  });
}

// ---------- soldiers ----------
const MAXFIG = 6 * E.MAXUNITS * 12 + 60;
// painted miniatures: chunky rounded figures with big heads and oversized kit, each type told apart by silhouette
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const TM = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
const cyl = (rt, rb, h, n) => new THREE.CylinderGeometry(rt, rb, h, n || 7);
const sph = (r, w, hh) => new THREE.SphereGeometry(r, w || 8, hh || 6);
const dome = r => new THREE.SphereGeometry(r, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
const FOOT = ['levy', 'pikemen', 'swords', 'highland', 'maa', 'archer', 'longbow', 'skirm'], RIDE = ['horse', 'knight', 'hobelar', 'pricker'];
const on = (types, m) => Object.fromEntries(types.map(t => [t, typeof m === 'function' ? m(t) : m]));
const RY = 0.17; // a rider's body sits this much higher than a man on foot
const KITE = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.04, 0.05); sh.lineTo(0.04, 0.05); sh.quadraticCurveTo(0.045, -0.02, 0, -0.07); sh.quadraticCurveTo(-0.045, -0.02, -0.04, 0.05); return new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }); })();
// the matrix for a point capping a shaft of length l set at (x, y, z) and tilted by rx, rz
const tipTM = (x, y, z, rx, rz, l) => { const v = new THREE.Vector3(0, l / 2 + 0.015, 0).applyEuler(new THREE.Euler(rx, 0, rz)); return TM(x + v.x, y + v.y, z + v.z, rx, 0, rz); };
const PARTS = [
  // legs and boots (foot), or a rider's legs astride
  { geo: cyl(0.017, 0.021, 0.085, 6), tint: 'legs', at: on(FOOT, t => TM(0.021, 0.043, 0)) },
  { geo: cyl(0.017, 0.021, 0.085, 6), tint: 'legs', at: Object.assign(on(FOOT, t => TM(-0.021, 0.043, 0)), on(RIDE, TM(0, 0.2, 0.01, 0, 0, Math.PI / 2, 1, 1.7, 1))) },
  // tunic skirt flaring out from the belt (a kilt for highlanders)
  { geo: cyl(0.04, 0.056, 0.05, 8), tint: 'skirt', at: on(FOOT, TM(0, 0.095, 0)) },
  // body: tapered, broad at the shoulders
  { geo: cyl(0.047, 0.037, 0.1, 8), tint: 'team', at: Object.assign(on(FOOT, TM(0, 0.165, 0, 0, 0, 0, 1, 1, 0.78)), on(RIDE, TM(0, 0.165 + RY, -0.01, 0, 0, 0, 1, 1, 0.78))) },
  // arms
  { geo: cyl(0.014, 0.012, 0.085, 5), tint: 'team2', at: Object.assign(on(FOOT, TM(0.053, 0.16, 0.012, -0.35, 0, 0.12)), on(RIDE, TM(0.053, 0.16 + RY, 0.01, -0.6, 0, 0.12))) },
  { geo: cyl(0.014, 0.012, 0.085, 5), tint: 'team2', at: Object.assign(on(FOOT, TM(-0.053, 0.16, 0.012, -0.35, 0, -0.12)), on(RIDE, TM(-0.053, 0.16 + RY, 0.01, -0.6, 0, -0.12))) },
  // a big head
  { geo: sph(0.043, 9, 7), tint: 'skin', at: Object.assign(on(FOOT, TM(0, 0.252, 0)), on(RIDE, TM(0, 0.252 + RY, -0.01))) },
  // caps, hoods and helmets
  { geo: dome(0.047), tint: 'hat', at: Object.assign(on(['levy', 'maa', 'pikemen', 'swords'], TM(0, 0.256, -0.003)), on(['archer', 'longbow', 'skirm'], TM(0, 0.252, -0.014, -0.35, 0, 0, 0.98, 1, 1.05)), on(['horse', 'hobelar', 'pricker'], TM(0, 0.256 + RY, -0.013))) },
  { geo: cyl(0.045, 0.045, 0.062, 9), color: '#b8bcbd', at: { knight: TM(0, 0.262 + RY, -0.01) } },
  { geo: box(0.07, 0.008, 0.012), color: '#2b2116', at: { knight: TM(0, 0.27 + RY, 0.035) } },
  { geo: cyl(0.056, 0.05, 0.016, 10), color: '#2c3e66', at: { highland: TM(0, 0.293, -0.004, -0.15) } },
  { geo: sph(0.011, 5, 4), color: '#a8432c', at: { highland: TM(0, 0.305, -0.004) } },
  { geo: cyl(0.008, 0.0, 0.05, 4), tint: 'hat', at: { archer: TM(0, 0.275, -0.06, -1.25), skirm: TM(0, 0.275, -0.06, -1.25), longbow: TM(0, 0.275, -0.06, -1.25) } },
  // levy: a long spear held upright, leaf head
  { spear: 1, geo: cyl(0.0075, 0.0075, 0.64, 5), color: '#6b4a2a', at: { levy: TM(0.068, 0.27, 0.035, 0.08), horse: TM(0.068, 0.27 + RY, 0.06, 0.45) } },
  { spear: 1, geo: cyl(0.0, 0.018, 0.065, 5), color: '#c9ced3', at: { levy: TM(0.068 + 0, 0.6, 0.06, 0.08), horse: TM(0.068, 0.57 + RY, 0.2, 0.45) } },
  // pikemen: a much longer pike, levelled forward
  { geo: cyl(0.0075, 0.0075, 0.82, 5), color: '#6b4a2a', at: { pikemen: TM(0.068, 0.36, 0.035, 0.25) } },
  { geo: cyl(0.0, 0.018, 0.065, 5), color: '#c9ced3', at: { pikemen: TM(0.068, 0.786, 0.145, 0.25) } },
  // swordsmen: a round shield in the team colour
  { geo: cyl(0.05, 0.05, 0.012, 12), tint: 'team2', at: { swords: TM(-0.07, 0.16, 0.035, Math.PI / 2, 0, 0) } },
  // highlander: claymore over the shoulder and a round targe with a boss
  { geo: box(0.014, 0.25, 0.005), color: '#c9ced3', at: { highland: TM(0.07, 0.29, -0.03, -0.35) } },
  { geo: box(0.07, 0.011, 0.014), color: '#6b4a2a', at: { highland: TM(0.07, 0.165, 0.012, -0.35) } },
  { geo: cyl(0.056, 0.056, 0.014, 12), color: '#6b4a2a', at: { highland: TM(-0.07, 0.16, 0.035, Math.PI / 2, 0, 0) } },
  { geo: sph(0.014, 6, 4), color: '#c9ced3', at: { highland: TM(-0.07, 0.16, 0.045), swords: TM(-0.07, 0.16, 0.043) } },
  // men-at-arms and knights: kite shield in the team colour, a sword
  { geo: KITE, tint: 'team2', at: { maa: TM(-0.07, 0.15, 0.03, 0, -0.25, 0), knight: TM(-0.075, 0.15 + RY, 0.02, 0, -0.25, 0) } },
  { geo: box(0.012, 0.17, 0.005), color: '#c9ced3', at: { maa: TM(0.07, 0.2, 0.04, 0.25), swords: TM(0.07, 0.2, 0.04, 0.25) } },
  // bows: a strung arc, bigger for the longbow; a quiver on the back
  { geo: new THREE.TorusGeometry(0.13, 0.0065, 4, 12, Math.PI * 0.8), color: '#5a3c22', at: { archer: TM(-0.07, 0.17, 0.02, 0, Math.PI / 2, Math.PI * 0.6), skirm: TM(-0.07, 0.165, 0.02, 0, Math.PI / 2, Math.PI * 0.6, 0.85, 0.85, 1), longbow: TM(-0.07, 0.2, 0.02, 0, Math.PI / 2, Math.PI * 0.6, 1.35, 1.35, 1) } },
  { geo: cyl(0.016, 0.014, 0.1, 6), color: '#7a5136', at: on(['archer', 'longbow', 'skirm'], TM(0.025, 0.2, -0.045, -0.35, 0, 0.3)) },
  // horse: round barrel, arched neck, long head, four legs, a tail
  { geo: sph(0.06, 10, 7), tint: 'horse', at: on(RIDE, TM(0, 0.165, 0, 0, 0, 0, 0.8, 0.85, 2.0)) },
  { geo: cyl(0.026, 0.038, 0.13, 7), tint: 'horse', at: on(RIDE, TM(0, 0.245, 0.11, 0.55)) },
  { geo: cyl(0.02, 0.03, 0.1, 7), tint: 'horse', at: on(RIDE, TM(0, 0.29, 0.17, 1.95)) },
  { geo: cyl(0.012, 0.014, 0.13, 5), color: '#2e241c', at: on(RIDE, TM(0.03, 0.065, 0.075)) },
  { geo: cyl(0.012, 0.014, 0.13, 5), color: '#2e241c', at: on(RIDE, TM(-0.03, 0.065, 0.075)) },
  { geo: cyl(0.012, 0.014, 0.13, 5), color: '#2e241c', at: on(RIDE, TM(0.03, 0.065, -0.075)) },
  { geo: cyl(0.012, 0.014, 0.13, 5), color: '#2e241c', at: on(RIDE, TM(-0.03, 0.065, -0.075)) },
  { geo: cyl(0.004, 0.02, 0.1, 5), color: '#2e241c', at: on(RIDE, TM(0, 0.17, -0.13, -2.4)) },
  // knight: couched lance with a pennon
  { geo: cyl(0.008, 0.008, 0.56, 5), color: '#6b4a2a', at: { knight: TM(0.065, 0.3 + RY - 0.05, 0.13, Math.PI / 2 - 0.12) } },
  { geo: box(0.004, 0.035, 0.06), tint: 'team', at: { knight: TM(0.065, 0.315 + RY, 0.36, -0.12) } },
  // hobelar: a short spear
  { geo: cyl(0.007, 0.007, 0.42, 5), color: '#6b4a2a', at: { hobelar: TM(0.065, 0.24 + RY, 0.05, 0.3), pricker: TM(0.065, 0.24 + RY, 0.05, 0.3) } },
  // javelinmen: a sheaf of short javelins over the shoulder
  { geo: cyl(0.006, 0.006, 0.34, 4), color: '#6b4a2a', at: { javelin: TM(0.062, 0.25, -0.02, -0.45, 0, 0.12) } },
  { geo: cyl(0.006, 0.006, 0.34, 4), color: '#6b4a2a', at: { javelin: TM(0.078, 0.24, -0.03, -0.6, 0, 0.22) } },
  { geo: cyl(0.0, 0.014, 0.045, 4), color: '#c9ced3', at: { javelin: tipTM(0.062, 0.25, -0.02, -0.45, 0.12, 0.34) } },
  { geo: cyl(0.0, 0.014, 0.045, 4), color: '#c9ced3', at: { javelin: tipTM(0.078, 0.24, -0.03, -0.6, 0.22, 0.34) } },
  // howlers: a long-hafted axe and a wolf-pelt hood
  { geo: cyl(0.008, 0.008, 0.44, 5), color: '#4a3520', at: { terror: TM(0.07, 0.25, 0.03, 0.15) } },
  { geo: box(0.01, 0.038, 0.045), color: '#c9ced3', at: { terror: TM(0.07, 0.43, 0.075, 0.15, 0, 0) } },
  { geo: dome(0.055), color: '#5a5048', at: { terror: TM(0, 0.258, -0.014, -0.25, 0, 0, 1, 1.1, 1.15) } },
  { geo: cyl(0.0, 0.016, 0.04, 4), color: '#5a5048', at: { terror: TM(0.028, 0.31, -0.01, 0, 0, -0.3) } },
  { geo: cyl(0.0, 0.016, 0.04, 4), color: '#5a5048', at: { terror: TM(-0.028, 0.31, -0.01, 0, 0, 0.3) } },
  // shield wall: a big round shield carried square in front, boss and rim
  { geo: cyl(0.08, 0.08, 0.014, 14), tint: 'team2', at: { shieldwall: TM(-0.02, 0.15, 0.062, Math.PI / 2, 0, 0) } },
  { geo: sph(0.018, 6, 4), color: '#c9ced3', at: { shieldwall: TM(-0.02, 0.15, 0.072) } },
  // berserkers: a hand axe in each fist, a red beard under wild hair
  { geo: cyl(0.0065, 0.0065, 0.2, 5), color: '#4a3520', at: { berserk: TM(0.07, 0.17, 0.05, -0.7, 0, 0.15) } },
  { geo: box(0.01, 0.05, 0.045), color: '#c9ced3', at: { berserk: tipTM(0.07, 0.17, 0.05, -0.7, 0.15, 0.16) } },
  { geo: cyl(0.0065, 0.0065, 0.2, 5), color: '#4a3520', at: { berserk: TM(-0.07, 0.17, 0.05, -0.7, 0, -0.15) } },
  { geo: box(0.01, 0.05, 0.045), color: '#c9ced3', at: { berserk: tipTM(-0.07, 0.17, 0.05, -0.7, -0.15, 0.16) } },
  { geo: sph(0.03, 7, 5), color: '#8a4a22', at: { berserk: TM(0, 0.222, 0.03, 0, 0, 0, 1, 0.9, 0.6) } },
  // scouts: a pale feather in the cap; forest riders: a green sprig
  { geo: cyl(0.0, 0.009, 0.08, 4), color: '#efe4cb', at: { scout: TM(0.02, 0.3 + RY, -0.035, -0.55) } },
  { geo: cyl(0.0, 0.013, 0.045, 4), color: '#6f8f4a', at: { forestr: TM(0.026, 0.292 + RY, -0.02, 0, 0, -0.5) } },
  // hunters: a hatchet at the belt
  { geo: cyl(0.005, 0.005, 0.09, 4), color: '#4a3520', at: { hunter: TM(0.05, 0.1, 0.03, 0.3) } },
  { geo: box(0.008, 0.026, 0.028), color: '#c9ced3', at: { hunter: TM(0.05, 0.142, 0.045, 0.3) } },
  // barding for the barded knights: a team-coloured caparison over the horse
  { geo: cyl(0.075, 0.09, 0.1, 10, 1, true), tint: 'team2', at: {} },
  // elite crest
  { geo: box(0.05, 0.03, 0.05), color: '#d9a441', at: {} }
];
// clan units and the hunter borrow a kit; howlers and javelinmen take levy's body but not its spear
const KIT_AS = { hunter: 'skirm', forestr: 'horse', scout: 'pricker', boatmen: 'swords', shieldwall: 'levy', berserk: 'levy', terror: 'levy', javelin: 'levy' };
const NO_SPEAR = new Set(['terror', 'javelin', 'berserk']);
PARTS.forEach(p => { const a = p.at; Object.entries(KIT_AS).forEach(([t, k]) => { if (a[k] && !a[t] && !(p.spear && NO_SPEAR.has(t))) a[t] = a[k]; }); });
// elites wear their fork's kit, plus a gold crest
PARTS.forEach(p => { const a = p.at; Object.entries(ELITE_ALL).forEach(([f, el]) => { if (a[f]) a[el] = a[f]; }); });
PARTS[PARTS.length - 2].at.barded = TM(0, 0.15, 0, 0, 0, 0, 0.75, 1, 1.75);
{ const crest = PARTS[PARTS.length - 1].at, top = { schiltron: 0.31, household: 0.31, sergeant: 0.31 + RY, gallow: 0.33, retinue: 0.31, yeoman: 0.31, woodsman: 0.31, barded: 0.31 + RY, reiver: 0.31 + RY }; Object.entries(top).forEach(([k, y]) => { crest[k] = TM(0, y, E.UNITS[k].cav ? -0.01 : 0); }); }
// thin parts (shafts, poles) stay plainly lit: strokes band a thin cylinder like a barber's pole
const thinPart = g => { const q = g.parameters; return !!q && q.radiusTop !== undefined && Math.max(q.radiusTop, q.radiusBottom) < 0.011; };
PARTS.forEach(p => { const po = p.geo === KITE || p.geo.parameters && p.geo.parameters.openEnded ? { side: THREE.DoubleSide } : {}; p.mesh = new THREE.InstancedMesh(p.geo, thinPart(p.geo) ? LV(p.color || '#ffffff', po) : L(p.color || '#ffffff', po, 0.022), MAXFIG); p.mesh.frustumCulled = false; p.mesh.castShadow = true; if (p.tint) p.mesh.setColorAt(0, new THREE.Color('#fff')); p.mesh.count = 0; scene.add(p.mesh); });
// skin, headgear, legs and skirts by type
const SKIN = ['#e0b48c', '#e0b48c', '#e0b48c', '#e0b48c'];
const HATC = { levy: '#6b4a2a', maa: '#b8bcbd', retinue: '#d0d4d8', archer: '#7a5a3a', longbow: '#7a5a3a', yeoman: '#6b4a2a', skirm: '#8a6a44', woodsman: '#5a4a2e', horse: '#6b4a2a', hobelar: '#6b4a2a', sergeant: '#b8bcbd', pricker: '#3e5d3a', pikemen: '#b8bcbd', schiltron: '#c9ced3', swords: '#9a9fa2', household: '#d0d4d8', reiver: '#3b3226' };
Object.assign(HATC, { hunter: '#5a4a2e', forestr: '#3e5d3a', scout: '#a08a5a', boatmen: '#2f4a5a', shieldwall: '#c9ced3', berserk: '#8a4a22', terror: '#3b3226', javelin: '#7a5a3a' });
// berserkers fight bare-chested: their body and arms take skin, the kilt keeps the team colour
const BARE = { berserk: 1 };
const LEGC = { highland: '#d9a982', gallow: '#d9a982', berserk: '#d9a982' };
const SKIRTC = { highland: '#3e5d3a', gallow: '#2f4a3a', terror: '#2b2116' };
const FORM = {};
function formation(type) {
  if (FORM[type]) return FORM[type];
  const cv = E.UNITS[type].cav, n = E.UNITS[type].men, cols = cv ? (n > 6 ? 4 : 3) : 4, sx = cv ? 0.27 : 0.2, sz = cv ? 0.33 : 0.21, rows = Math.ceil(n / cols), out = [];
  for (let i = 0; i < n; i++) { const row = (i / cols) | 0, c = i % cols, inRow = Math.min(cols, n - row * cols); out.push([(c - (inRow - 1) / 2) * sx + ((E.hash(type, i) % 7) - 3) / 140, ((rows - 1) / 2 - row) * sz + ((E.hash(i, type) % 7) - 3) / 140]); }
  return (FORM[type] = out);
}
const mB = new THREE.Matrix4(), mP = new THREE.Matrix4(), qY = new THREE.Quaternion(), vS = new THREE.Vector3(), vP = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), cTmp = new THREE.Color();
// boatmen on a river hex sit in longboats, one boat to each file of men, oars out
const BOAT_KIT = {
  hull: new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), L('#7a5136', { side: THREE.DoubleSide }, 0.22), 8 * 6 * E.MAXUNITS),
  deck: new THREE.InstancedMesh(cyl(1, 1, 1, 14), L('#a98352', null, 0.22), 8 * 6 * E.MAXUNITS),
  rim: new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.16, 4, 18), L('#ffffff', null, 0.22), 8 * 6 * E.MAXUNITS),
  prow: new THREE.InstancedMesh(cyl(0.01, 0.018, 0.13, 5), LV('#5a3c22'), 8 * 6 * E.MAXUNITS),
  oar: new THREE.InstancedMesh(cyl(0.005, 0.005, 0.24, 4), LV('#6b4a2a'), MAXFIG)
};
Object.values(BOAT_KIT).forEach(k => { k.frustumCulled = false; k.castShadow = true; k.count = 0; scene.add(k); });
BOAT_KIT.rim.setColorAt(0, new THREE.Color('#fff'));
const boatK = new Map(), mH = new THREE.Matrix4(); let boatT = 0;
// strikes and deaths: the front rank swings into the blow while a battalion is fighting; each man lost topples over backwards,
// lies a moment and sinks away; a battalion wiped out falls together
const lastN = new Map(), lastSc = new Map(), fallen = new Map(), qX = new THREE.Quaternion(), qF = new THREE.Quaternion(), xAxis = new THREE.Vector3(1, 0, 0);
const FALL_MS = 2200;
const onRiver = (x, z) => { const [q, r] = toHex(x, z); return !!curMap && E.inB(q, r) && curMap.t[E.I(q, r)] === E.RIVER; };
// returns true while a boat is still being boarded or left, so the caller keeps drawing
function drawArmies(list, now) {
  const dt = boatT ? Math.min(0.1, Math.max(0, (now - boatT) / 1000)) : 0; boatT = now; let busy = false;
  Object.values(BOAT_KIT).forEach(k => { k.count = 0; });
  PARTS.forEach(p => { p.mesh.count = 0; });
  for (const u of list) {
    const f = formation(u.type), ca = Math.cos(u.ang), sa = Math.sin(u.ang), team = colorOf(u.seat);
    qY.setFromAxisAngle(up, u.ang);
    const n = Math.max(0, Math.min(f.length, Math.round(u.str)));
    let k = 0;
    if (E.UNITS[u.type].boat) {
      const tgt = onRiver(u.wx, u.wz) ? 1 : 0, was = boatK.has(u.id) ? boatK.get(u.id) : tgt;
      k = was + Math.sign(tgt - was) * Math.min(Math.abs(tgt - was), dt * 3.5); boatK.set(u.id, k); if (k !== tgt) busy = true;
    }
    if (k > 0.01) {
      // two longboats, each carrying two files of the formation; the formation is laid out in world units, the kit at 1.35
      const rows = Math.ceil(f.length / 4), half = (rows * 0.105 + 0.08) / 1.35, team = colorOf(u.seat);
      for (let b = 0; b < 2 && b * 2 < n; b++) {
        const cx = b ? 0.2 : -0.2, x = u.wx + cx * ca + (u.lx || 0), z = u.wz - cx * sa + (u.lz || 0), sc = u.scale * 1.35;
        vP.set(x, unitH(x, z) - (1 - u.scale) * 0.3, z); vS.setScalar(sc);
        mB.compose(vP, qY, vS);
        const put = (mesh, m4) => { mP.multiplyMatrices(mB, m4); mesh.setMatrixAt(mesh.count++, mP); };
        put(BOAT_KIT.hull, TM(0, 0.035 * k, 0, 0, 0, 0, 0.12 * k, 0.07 * k, half * k));
        put(BOAT_KIT.deck, TM(0, 0.03 * k, 0, 0, 0, 0, 0.115 * k, 0.008, half * 0.97 * k));
        BOAT_KIT.rim.setColorAt(BOAT_KIT.rim.count, cTmp.set(team).multiplyScalar(0.8));
        put(BOAT_KIT.rim, TM(0, 0.035 * k, 0, Math.PI / 2, 0, 0, 0.12 * k, half * k, 0.25 * k));
        put(BOAT_KIT.prow, TM(0, 0.07 * k, (half + 0.01) * k, 0.45, 0, 0, k, k, k));
      }
    }
    // men lost since the last frame start to fall; a battalion that is going (its scale shrinking) falls as a whole
    if (anim) { const ln = lastN.get(u.id); if (ln != null && n < ln) { const fl = fallen.get(u.id) || []; for (let i = n; i < ln && i < f.length; i++) fl.push({ i, t0: now }); fallen.set(u.id, fl); } }
    lastN.set(u.id, n);
    const ls = lastSc.has(u.id) ? lastSc.get(u.id) : 1, dying = anim && u.scale < 0.999 && u.scale < ls + 1e-4 && u.scale < ls; lastSc.set(u.id, u.scale);
    const fighting = anim && !k && (Math.abs(u.lx || 0) + Math.abs(u.lz || 0)) > 0.01;
    const fl = fallen.get(u.id);
    const nn = fl && fl.length ? Math.max(n, ...fl.map(o => o.i + 1)) : n;
    for (let i = 0; i < nn; i++) {
      let fallK = 0;
      if (i >= n) { const o = fl.find(o2 => o2.i === i); if (!o) continue; const t = now - o.t0; if (t > FALL_MS) continue; fallK = t; busy = true; }
      const [ox, oz] = f[i];
      const x = u.wx + ox * ca + oz * sa + (u.lx || 0), z = u.wz - ox * sa + oz * ca + (u.lz || 0);
      const bob = u.walk ? Math.abs(Math.sin(now / 90 + i * 1.7)) * 0.025 : 0;
      // pose: a swing forward when striking, a fall backward when killed
      // every man keeps his own timing: when he goes down, how fast, which way he falls, how he swings
      const hm = E.hash(u.id, i, 'man') >>> 0, dl = (hm % 100) / 100, sp = 0.7 + ((hm >> 7) % 60) / 100, fdir = (((hm >> 13) % 100) / 100 - 0.5) * 2.6;
      let pitch = 0, sink = 0, sc = u.scale, fall = 0;
      if (fallK) { const t = fallK - dl * 450; if (t > 0) { const ft = Math.min(1, t * sp / 380); fall = ft * ft; sink = Math.max(0, (t - 1100) / (FALL_MS - 1300)) * 0.22; } }
      else if (dying) { const d = 1 - u.scale, ft = Math.max(0, Math.min(1, (d * 2.6 - dl * 1.1) * sp)); fall = ft * ft; sink = Math.max(0, d - 0.6 - dl * 0.15) * 0.55; sc = 1; }
      else if (fighting && oz > -0.12) { const per = 75 + (hm % 50), amp = 0.3 + ((hm >> 5) % 30) / 100; pitch = Math.max(0, Math.sin(now / per + dl * 6.28)) * amp; }
      if (fall) { xAxis.set(Math.cos(fdir), 0, Math.sin(fdir)); pitch = -1.45 * fall; }
      else xAxis.set(1, 0, 0);
      vP.set(x, unitH(x, z) + (k ? 0 : bob) - (1 - sc) * 0.3 - 0.08 * k * sc - sink, z); vS.setScalar(sc * 1.35);
      if (pitch) { qX.setFromAxisAngle(xAxis, pitch); qF.multiplyQuaternions(qY, qX); mB.compose(vP, qF, vS); } else mB.compose(vP, qY, vS);
      if (k > 0.5 && (i % 4 === 0 || i % 4 === 3) && BOAT_KIT.oar.count < MAXFIG) { const sd = i % 4 ? 1 : -1, sw = anim ? Math.sin(now / 260 + ((i / 4) | 0)) * 0.35 : 0.2; mP.multiplyMatrices(mB, TM(sd * 0.07, 0.11, 0, sw, 0, sd * 1.2, k, k, k)); BOAT_KIT.oar.setMatrixAt(BOAT_KIT.oar.count++, mP); }
      for (const p of PARTS) {
        const at = p.at[u.type]; if (!at || p.mesh.count >= MAXFIG) continue;
        if (k > 0.5 && (p.tint === 'legs' || p.tint === 'skirt')) continue;
        mP.multiplyMatrices(mB, at); p.mesh.setMatrixAt(p.mesh.count, mP);
        if (p.tint) {
          const tt = p.tint;
          if (BARE[u.type] && (tt === 'team' || tt === 'team2')) cTmp.set(SKIN[0]);
          else if (tt === 'team') cTmp.set(team); else if (tt === 'team2') cTmp.set(team).multiplyScalar(0.72);
          else if (tt === 'skin') cTmp.set(SKIN[(i + u.wx * 7 | 0) & 3]); else if (tt === 'hat') cTmp.set(HATC[u.type] || '#6b4a2a');
          else if (tt === 'legs') cTmp.set(LEGC[u.type] || '#3d3326'); else if (tt === 'skirt') cTmp.set(SKIRTC[u.type] || cTmp.set(team).multiplyScalar(0.6).getStyle());
          else cTmp.set(i % 3 === 1 ? '#e0d6c2' : i % 3 === 2 ? '#3a2a20' : '#7a5136');
          p.mesh.setColorAt(p.mesh.count, cTmp);
        }
        p.mesh.count++;
      }
    }
  }
  for (const [id, fl2] of fallen) { const keep = fl2.filter(o => now - o.t0 <= FALL_MS); if (keep.length) fallen.set(id, keep); else fallen.delete(id); }
  PARTS.forEach(p => { p.mesh.instanceMatrix.needsUpdate = true; if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true; });
  Object.values(BOAT_KIT).forEach(b => { b.instanceMatrix.needsUpdate = true; if (b.instanceColor) b.instanceColor.needsUpdate = true; });
  return busy;
}
function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

// ---------- map tags ----------
const labelsEl = $('#labels'), labelMap = new Map();
let visList = [], lastMini = false;
function orderOf(id) { return G && G.plan && G.plan.orders[id]; }
// a team colour faded toward grey: your battalions once they have their orders
function fadeCol(c) { const k = new THREE.Color(c), l = 0.299 * k.r + 0.587 * k.g + 0.114 * k.b; return '#' + k.lerp(new THREE.Color(l * 0.85 + 0.12, l * 0.83 + 0.12, l * 0.8 + 0.12), 0.7).getHexString(); }
function hasOrder(o) { return !!(o && (o.k === 'hold' || o.k === 'attack' || (o.k === 'walk' && o.p && o.p.length))); }
const ORDER_ICON = { walk: 'march', hold: 'hold', attack: 'chase' };
function targetedIds() { const s = new Set(); if (G && G.plan && mode === 'plan') for (const id in G.plan.orders) { const o = G.plan.orders[id]; if (o.k === 'attack') s.add(o.c); } return s; }
function syncLabels() {
  const seen = new Set(), tg = targetedIds();
  for (const u of visList) {
    if (u.scale < 0.5 || mode === 'home') continue;
    seen.add(u.id);
    let el = labelMap.get(u.id);
    if (!el) { el = document.createElement('button'); el.dataset.uid = u.id; labelsEl.appendChild(el); labelMap.set(u.id, el); el._k = ''; }
    const mine = G && u.seat === G.me, sel = G && G.sel === u.id, o = orderOf(u.id), mini = cam.dist > 22 && !sel;
    let badge = '';
    if (mode === 'plan' && mine) badge = hasOrder(o) ? `<span class="bd on">${svgI(ORDER_ICON[o.k])}</span>` : '<span class="bd idle">!</span>';
    if (mode === 'plan' && !mine && tg.has(u.id)) badge = `<span class="bd tg">${svgI('chase')}</span>`;
    let fc = '';
    if (mode === 'plan' && !mine && G && G.sel && !u.rout) {
      const su = cur().units.find(x => x.id === G.sel), so = su && orderOf(su.id);
      if (su && !su.rout && ((G.mode === 'attack' && E.hd(su.x, su.y, u.x, u.y) <= E.UNITS[su.type].move + (E.UNITS[su.type].range || 1) + 1) || (so && so.k === 'attack' && so.c === u.id))) {
        const T = cur().units.find(x => x.id === u.id); if (T) fc = marksHtml(edgeOf(su, T).n);
      }
    }
    const dim = mode === 'plan' && G && G.sel && !sel;
    const mx = E.morMax(cur(), u), mor = u.mor == null ? mx : u.mor, pct = Math.max(0, Math.min(100, Math.round(mor / mx * 100)));
    const mc = u.rout ? '#f3ead2' : mor < E.WAVER ? '#a8432c' : pct < 60 ? '#c79a3a' : '#4f7a3a';
    if (u.rout) badge = `<span class="bd rrb">${rallyRing(u)}</span>`;
    else if (u.mor != null && u.mor < E.WAVER) badge = `<span class="bd fearb">${FEAR}</span>` + badge;
    // battalions carry a small painted token: their sign on a wash of their team's colour (yours fade toward grey once ordered)
    const tok = mode !== 'over', idle = mode === 'plan' && mine && !hasOrder(o) && !u.rout, tgd = mode === 'plan' && !mine && tg.has(u.id);
    const vl = E.vetOf(u);
    const k = [u.type, Math.round(u.str), colorOf(u.seat), sel, mini, badge, dim, Math.round(pct / 10), !!u.rout, fc, tok, idle, tgd, vl].join('|');
    if (el._k !== k) {
      const changedOrder = el._k && el._k.split('|')[5] !== badge && mine;
      el._k = k; el.style.setProperty('--c', colorOf(u.seat));
      el.className = 'ul' + (sel ? ' sel' : '') + (mine ? '' : ' foe') + (mini ? ' mini' : '') + (dim ? ' dim' : '') + (u.rout ? ' rout' : '') + (changedOrder ? ' pop' : '') + (tok ? ' tok' : '') + (idle ? ' idle' : '') + (tgd ? ' tgd' : '');
      el.innerHTML = tok ? `${svgI(u.type)}${vl ? `<i class="vet v${vl}" aria-hidden="true"></i>` : ''}${sel ? '<i class="pin"></i>' : ''}${u.rout ? `<span class="bd rrb">${rallyRing(u)}</span>` : u.mor != null && u.mor < E.WAVER ? `<span class="bd fearb">${FEAR}</span>` : ''}${fc}`
        : `${svgI(u.type)}<span>${Math.round(u.str)}</span>${badge}<i class="mb" style="--m:${pct}%;--mc:${mc}"></i>${fc}`;
      el.setAttribute('aria-label', `${unitName(u)}, ${Math.round(u.str)} men${vl ? vl === 2 ? ', hardened veterans' : ', veterans' : ''}`);
    }
  }
  for (const [id, el] of labelMap) if (!seen.has(id)) { el.remove(); labelMap.delete(id); }
}
const pv = new THREE.Vector3();
// the selected token floats just above the men's heads as the camera sees them: the highest point on screen of the formation's
// corners at head height (riders sit higher), so it never covers the battalion it names
const HEADY = { foot: 0.3 * 1.35, cav: (0.3 + RY) * 1.35 }, FBOX = {};
function fbox(type) { if (FBOX[type]) return FBOX[type]; const f = formation(type); let x0 = 0, x1 = 0, z0 = 0, z1 = 0; f.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return (FBOX[type] = [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [0, 0]]); }
function overHeads(u, w, h) {
  const ca = Math.cos(u.ang || 0), sa = Math.sin(u.ang || 0), hy = (E.UNITS[u.type].cav ? HEADY.cav : HEADY.foot) * u.scale, lx = u.lx || 0, lz = u.lz || 0;
  let top = Infinity, sx = 0, n = 0;
  for (const [ox, oz] of fbox(u.type)) {
    const x = u.wx + ox * ca + oz * sa + lx, z = u.wz - ox * sa + oz * ca + lz;
    pv.set(x, unitH(x, z) + hy, z).project(camera);
    if (pv.z > 1) return null;
    const y = (1 - pv.y) / 2 * h; if (y < top) top = y; sx += (pv.x + 1) / 2 * w; n++;
  }
  return [sx / n, top];
}
function placeLabels() {
  const w = window.innerWidth, h = window.innerHeight;
  for (const u of visList) {
    const el = labelMap.get(u.id); if (!el) continue;
    if (G && G.sel === u.id && el.classList.contains('tok')) {
      const p = overHeads(u, w, h);
      if (!p || p[0] < -0.1 * w || p[0] > 1.1 * w || p[1] < -0.1 * h || p[1] > 1.1 * h) { el.style.display = 'none'; continue; }
      el.style.display = '';
      el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,calc(-100% - 9px))`;
      continue;
    }
    pv.set(u.wx + (u.lx || 0), unitH(u.wx, u.wz) + (E.UNITS[u.type].cav ? 0.5 : 0.42), u.wz + (u.lz || 0)).project(camera);
    if (pv.z > 1 || Math.abs(pv.x) > 1.2 || Math.abs(pv.y) > 1.2) { el.style.display = 'none'; continue; }
    el.style.display = '';
    el.style.transform = `translate(${((pv.x + 1) / 2 * w).toFixed(1)}px,${((1 - pv.y) / 2 * h).toFixed(1)}px) translate(-50%,-75%)`;
  }
}
document.addEventListener('click', e => { const f = e.target.closest('#tray .fx[data-fx]'); if (f) { e.stopPropagation(); coachFlash(FXNAME[f.dataset.fx], 'ok', 1400); } }, true);
labelsEl.addEventListener('click', e => { const b = e.target.closest('.ul'); if (b) tapUnit(b.dataset.uid); });

// ---------- fx (drawn crisp on top of the painting) ----------
const fts = [];
function floatText(text, pos, cls, html, life) {
  if (G && G.demo) return; const d = document.createElement('div'); d.className = 'ft ' + (cls || ''); if (html) d.innerHTML = html; else d.textContent = text; labelsEl.appendChild(d); fts.push({ d, p: pos.clone(), t0: performance.now(), life: (life || 1.6) / Math.max(1, speed * 0.7), rise: life ? 0.25 : 0.6 }); }
const CHEER = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 36V5" stroke="#2b2116" stroke-width="3" stroke-linecap="round"/><path d="M13 6h20l-5 7 5 7H13z" fill="#4f7a3a" stroke="#2b2116" stroke-width="2" stroke-linejoin="round"/><path d="M20 10l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z" fill="#f3dc9a"/></svg>';
// wavering: a frightened soldier under a conical helm (wide eyes, open mouth, rust tremble marks), drawn like the FXI signs
const FEAR = '<svg viewBox="0 0 32 32" fill="none" stroke="#2b2116" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 15c0-6 3-11 7-12 4 1 7 6 7 12z" fill="#9a9a8e"/><path d="M9 15h14"/><path d="M10 15v6c0 5 3 8 6 8s6-3 6-8v-6" fill="#f3ead2"/><path d="M16 15v4" stroke-width="2"/><circle cx="12.8" cy="19.5" r="1.6" fill="#2b2116" stroke="none"/><circle cx="19.2" cy="19.5" r="1.6" fill="#2b2116" stroke="none"/><ellipse cx="16" cy="25" rx="1.6" ry="2" fill="#2b2116" stroke-width="1.2"/><path d="M4 17l2 2M3 22h2.6M28 17l-2 2M29 22h-2.6" stroke="#a8432c" stroke-width="2"/></svg>';
// fight factors: the few things that swung a blow, drawn as inked signs
const FXW = b => `<svg viewBox="0 0 32 32" fill="none" stroke="#2b2116" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const FXI = {
  flank: FXW('<rect x="5" y="12" width="15" height="13" rx="2" fill="#f3ead2"/><path d="M8 9l4.5-4 4.5 4z" fill="#2b2116"/><path d="M31 18.5h-8M27 14.5l-4 4 4 4" stroke="#a8432c" stroke-width="3"/>'),
  rear: FXW('<rect x="8.5" y="8" width="15" height="12" rx="2" fill="#f3ead2"/><path d="M11.5 5.5l4.5-4 4.5 4z" fill="#2b2116"/><path d="M16 31v-8M12 27l4-4 4 4" stroke="#a8432c" stroke-width="3"/>'),
  downhill: FXW('<path d="M2 12L30 26V30H2z" fill="#c9a874"/><path d="M5 4l16 8M21 12l-6 .4M21 12l-3-5.2" stroke-width="2.8"/>'),
  uphill: FXW('<path d="M2 12L30 26V30H2z" fill="#c9a874"/><path d="M21 13L5 5M5 5l6-.4M5 5l3 5.2" stroke-width="2.8"/>'),
  woods: FXW('<path d="M16 3l8 11h-4l6 9H6l6-9H8z" fill="#6f8f4a"/><path d="M16 23v7"/>'),
  hamlet: FXW('<path d="M8 14v14h16V14" fill="#f3ead2"/><path d="M4 16L16 5l12 11" fill="#b5653f"/><path d="M14 28v-6h4v6"/>'),
  dyke: FXW('<path d="M3 13h26v14H3z" fill="#bdb29b"/><path d="M3 20h26M10 13v7M20 13v7M15 20v7M25 20v7M6 20v7"/>'),
  wet: FXW('<path d="M3 11q4-4 8 0t8 0 8 0M3 18q4-4 8 0t8 0 8 0M3 25q4-4 8 0t8 0 8 0" stroke="#3f6a80" stroke-width="2.6"/>'),
  charge: FXW('<path d="M4 28L27 5M27 5l-1.5 6.5M27 5l-6.5 1.5"/><path d="M11 21l6-1-2 6z" fill="#a8432c"/><path d="M3 17l5-5M9 30l5-5" stroke-width="1.8"/>'),
  spears: FXW('<path d="M16 30V5M7 30L11 6M25 30L21 6"/><path d="M16 2l-2.6 5h5.2zM11 3l-3 4.6 4.8.8zM21 3l3 4.6-4.8.8z" fill="#2b2116"/>'),
  river: FXW('<path d="M4 17h24l-4 7H8z" fill="#8a6a44"/><path d="M16 17V5M16 6l7 8h-7"/><path d="M2 28q4-3 8 0t8 0 8 0" stroke="#3f6a80" stroke-width="2.4"/>'),
  gang: FXW('<circle cx="25" cy="16" r="4.5" fill="#2b2116"/><path d="M3 6l15 7.5M3 26l15-7.5M18 13.5l-5.5-.5M18 13.5l-3-4.6M18 18.5l-5.5.5M18 18.5l-3 4.6"/>')
};
const FXNAME = { flank: 'Flank', rear: 'Rear', downhill: 'Downhill', uphill: 'Uphill', woods: 'Woods', hamlet: 'Hamlet', dyke: 'Dyke', wet: 'Bog', charge: 'Charge', spears: 'Spear wall', gang: 'Outnumbered', river: 'From the river' };
const FXKEY = { rear: ['rear', 100, 1], routing: ['rear', 100, 1], flank: ['flank', 50, 1], charge: ['charge', 50, 1], horsearch: ['charge', 100, 1], antihorse: ['spears', 75, 1], brace: ['spears', 40, 1], spearwall: ['spears', 75, 0], braced: ['spears', 50, 0], gang: ['gang', 25, 1], ambush: ['woods', 50, 1], fromriver: ['river', 50, 1], downhill: ['downhill', E.SLOPE, 1], uphill: ['uphill', E.SLOPE, 0] };
// the signs behind the blows landing on `victim`; att: the sign helped the striker
function factorsOf(strikes, victim, all) {
  const acc = {}, add = (k, mag, att) => { if (!acc[k] || acc[k].mag < mag) acc[k] = { k, mag, att }; };
  for (const st of strikes) for (const md of st.mods) {
    if (md === 'terrain') {
      const t = E.tile(curMap, victim.x, victim.y), d = E.terrainAt(curMap, victim.x, victim.y).def;
      const k = t === E.FOREST ? 'woods' : t === E.HAMLET ? 'hamlet' : t === E.WALL ? 'dyke' : t === E.MARSH || t === E.FORD ? 'wet' : null;
      if (k) add(k, Math.abs(d), d < 0); continue;
    }
    const f = FXKEY[md]; if (f) add(f[0], f[1], !!f[2]);
  }
  if (strikes.length > 1) add('gang', 25 * (strikes.length - 1), true);
  const out = Object.values(acc).filter(f => f.mag >= E.SLOPE).sort((a, b) => b.mag - a.mag);
  return all ? out : out.slice(0, 2);
}
const fxChip = (k, good) => `<i class="fx ${good ? 'g' : 'b'}" data-fx="${k}" aria-label="${FXNAME[k]}">${FXI[k]}</i>`;
// advantage marks for one exchange, from the attacker's side: ▲ per edge, ▼ per weakness
function edgeOf(u, T) {
  const st = cur();
  if (T.rout) return { n: 3, fx: [{ k: 'rear', good: true }] };
  if (E.isBow(u)) {
    const d = E.volleyDmg(curMap, u, T, false, plannedPlayer(), st.players[T.seat]), f = d / Math.max(1, T.str);
    const t = E.tile(curMap, T.x, T.y), fx = [];
    if (t === E.FOREST) fx.push({ k: 'woods', good: false }); else if (t === E.WALL) fx.push({ k: 'dyke', good: false }); else if (t === E.HAMLET) fx.push({ k: 'hamlet', good: false });
    return { n: f >= 0.25 ? 3 : f >= 0.15 ? 2 : f >= 0.07 ? 1 : 0, fx };
  }
  const pv2 = previewStrike(u, T), a = pv2.mine.dmg / Math.max(1, T.str), b = pv2.back.dmg / Math.max(1, u.str);
  const L = Math.log2((a + 0.02) / (b + 0.02)), n = Math.sign(L) * (Math.abs(L) >= 1.5 ? 3 : Math.abs(L) >= 0.8 ? 2 : Math.abs(L) >= 0.3 ? 1 : 0);
  const me = Object.assign({}, u, { x: pv2.from[0], y: pv2.from[1] });
  const fx = [...factorsOf([{ mods: pv2.mine.mods }], T, true).map(f => ({ k: f.k, mag: f.mag, good: f.att })), ...factorsOf([{ mods: pv2.back.mods }], me, true).map(f => ({ k: f.k, mag: f.mag, good: !f.att }))]
    .sort((x, y) => y.mag - x.mag).filter((f, i, arr) => arr.findIndex(g => g.k === f.k) === i).slice(0, 2);
  return { n, fx };
}
const marksHtml = n => n > 0 ? `<span class="fc g">${'▲'.repeat(n)}</span>` : n < 0 ? `<span class="fc b">${'▼'.repeat(-n)}</span>` : '<span class="fc e">▲▼</span>';
// a routed battalion: ravens can't reach it (broken raven); the ring fills toward rallying
function rallyRing(u) {
  const p = Math.max(0, Math.min(1, (u.mor || 0) / E.RALLY)), C = 2 * Math.PI * 10.5;
  return `<svg class="rr" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" class="trk"/><circle cx="12" cy="12" r="10.5" class="prg" stroke-dasharray="${(p * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 12 12)"/><path d="${IC.raven}" transform="translate(4.5 4) scale(.62)"/><path d="M6 18L18 6" class="x"/></svg>`;
}
const NOFLAG = FXW('<path d="M9 30V3M9 4h15l-4 5 4 5H9" fill="#f3ead2"/><path d="M4 6l24 22" stroke="#a8432c" stroke-width="3.2"/>');
const ripples = []; const rippleGeo = new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2);
function ripple(x, z, col, reach) { const m = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: col || '#2b2116', transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide })); m.position.set(x, unitH(x, z) + 0.15, z); m.renderOrder = 3; uiScene.add(m); ripples.push({ m, t: 0, reach: reach || 2.1 }); }
const sparks = []; const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
function burst(pos, color, count, spd) { const mat = new THREE.MeshBasicMaterial({ color }); for (let k = 0; k < count; k++) { const m = new THREE.Mesh(sparkGeo, mat); m.position.copy(pos); uiScene.add(m); const a = Math.random() * 6.28; sparks.push({ m, v: new THREE.Vector3(Math.cos(a) * spd * Math.random(), spd * (0.5 + Math.random()), Math.sin(a) * spd * Math.random()), life: 0.7 }); } }
// brawl clouds: when battalions clash, a cartoon cloud of torn paper puffs boils up over them,
// with weapon flashes and impact stars popping out, so the fight reads without seeing every blow
const BRAWL_TEX = (() => {
  const mk = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; draw(g); const t = new THREE.CanvasTexture(c); t.anisotropy = 2; return t; };
  const puff = seed => mk(g => {
    const pts = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, r = 46 + Math.sin(a * 3 + seed) * 7 + Math.sin(a * 5 + seed * 2.3) * 4 + ((E.hash(seed, i) % 9) - 4); pts.push([64 + Math.cos(a) * r, 66 + Math.sin(a) * r * 0.9]); }
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    g.save(); g.clip(); const gr = g.createRadialGradient(48, 44, 6, 64, 70, 64); gr.addColorStop(0, '#ece0c4'); gr.addColorStop(0.65, '#d6c39d'); gr.addColorStop(1, '#b49f78'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(110,90,60,0.18)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = (E.hash(seed, i, 'f') % 110) + 9, y = (E.hash(seed, i, 'g') % 110) + 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y + 2); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(70,55,38,0.7)'; g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke();
    g.lineWidth = 1.8; g.beginPath(); for (let i = 18; i < 26; i++) { const [x, y] = pts[i]; const k = 0.8; i === 18 ? g.moveTo(64 + (x - 64) * k, 66 + (y - 66) * k) : g.lineTo(64 + (x - 64) * k, 66 + (y - 66) * k); } g.stroke();
  });
  const star = mk(g => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 22 : 56 - (i % 4) * 5; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#efe4cb'; g.fill(); g.strokeStyle = '#2b2116'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#a8432c'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); });
  const swords = mk(g => { g.strokeStyle = '#2b2116'; const sw = (a) => { g.save(); g.translate(64, 64); g.rotate(a); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -48); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 26); g.lineTo(14, 26); g.stroke(); g.strokeStyle = '#efe4cb'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 18); g.lineTo(0, -42); g.stroke(); g.strokeStyle = '#2b2116'; g.restore(); }; sw(0.7); sw(-0.7); });
  const swish = mk(g => { g.strokeStyle = '#2b2116'; for (let i = 0; i < 3; i++) { g.lineWidth = 6 - i * 1.5; g.beginPath(); g.arc(64, 90, 40 + i * 13, Math.PI * 1.15, Math.PI * 1.75); g.stroke(); } });
  return { puffs: [puff(1), puff(2.7), puff(4.1), puff(5.9)], glyphs: [star, swords, swish, star] };
})();
const brawls = [];
function spawnBrawl(c, axis, t0, dur) {
  if (!SET.clouds) return;
  const parts = [], ax = Math.atan2(axis.z, axis.x), n = 6;
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: BRAWL_TEX.puffs[i % 4], transparent: true, opacity: 0.72, depthWrite: false });
    const sp = new THREE.Sprite(m); sp.renderOrder = 6 + i; sp.visible = false; scene.add(sp);
    const a = i / n * Math.PI * 2 + Math.random() * 0.5, rr = 0.12 + Math.random() * 0.22;
    parts.push({ sp, glyph: false, a, rr, h: 0.05 + Math.random() * 0.4, w: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random()), sz: 0.26 + Math.random() * 0.14, ph: Math.random() * 6, rot: (Math.random() - 0.5) * 2.4, del: Math.random() * 0.12 });
  }
  for (let i = 0; i < 4; i++) {
    const m = new THREE.SpriteMaterial({ map: BRAWL_TEX.glyphs[i % 4], transparent: true, opacity: 0.8, depthWrite: false });
    const sp = new THREE.Sprite(m); sp.renderOrder = 14 + i; sp.visible = false; scene.add(sp);
    parts.push({ sp, glyph: true, a: Math.random() * Math.PI * 2, rr: 0.38 + Math.random() * 0.12, h: 0.25 + Math.random() * 0.35, sz: 0.28 + Math.random() * 0.08, ta: 0.15 + Math.random() * Math.max(0.1, dur - 0.55), rot: (Math.random() - 0.5) * 1.6 });
  }
  brawls.push({ c, ax, t0, dur, parts });
}
function updateBrawls() {
  for (let b = brawls.length - 1; b >= 0; b--) {
    const B = brawls[b], t = aclock - B.t0;
    if (t > B.dur + 0.05) { B.parts.forEach(p => { scene.remove(p.sp); p.sp.material.dispose(); }); brawls.splice(b, 1); continue; }
    const out = 1 - Math.max(0, Math.min(1, (t - (B.dur - 0.35)) / 0.35));
    for (const p of B.parts) {
      if (t < 0) { p.sp.visible = false; continue; }
      if (p.glyph) {
        const k = (t - p.ta) / 0.3; p.sp.visible = k > 0 && k < 1; if (!p.sp.visible) continue;
        const pop = Math.sin(Math.PI * k), a = p.a + B.ax;
        p.sp.position.set(B.c.x + Math.cos(a) * p.rr * (0.8 + 0.4 * k), B.c.y + p.h + k * 0.12, B.c.z + Math.sin(a) * p.rr * (0.8 + 0.4 * k));
        p.sp.scale.setScalar(p.sz * pop); p.sp.material.rotation = p.rot + k * 0.6; continue;
      }
      const tt = t - p.del, grow = tt <= 0 ? 0 : tt < 0.22 ? (() => { const x = tt / 0.22 - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; })() : 1;
      p.sp.visible = grow > 0.01 && out > 0.01;
      const a = p.a + B.ax + t * p.w * 0.9, boil = 1 + 0.09 * Math.sin(t * 9 + p.ph);
      p.sp.position.set(B.c.x + Math.cos(a) * p.rr * 1.4, B.c.y + p.h + Math.sin(t * 7 + p.ph) * 0.03, B.c.z + Math.sin(a) * p.rr);
      p.sp.scale.setScalar(p.sz * grow * out * boil); p.sp.material.rotation = p.rot + t * p.w * 0.5;
    }
  }
}
function clearBrawls() { brawls.splice(0).forEach(B => B.parts.forEach(p => { scene.remove(p.sp); p.sp.material.dispose(); })); }
const arrowMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.014, 0.22), new THREE.MeshBasicMaterial({ color: '#2b2116' }), 700); arrowMesh.frustumCulled = false; arrowMesh.count = 0; uiScene.add(arrowMesh);
let arrows = [];
// ravens: birds carrying a sealed order scroll, with a shadow on the ground
const RAVENS = 70, INK = '#1b1510';
const mkInst = (geo, col, n, extra) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(Object.assign({ color: col, side: THREE.DoubleSide }, extra || {})), n); m.frustumCulled = false; m.count = 0; uiScene.add(m); return m; };
// the ravens are modelled birds in the painted scene, so the brush and ink pass treats them like everything else:
// heavy body, wedge tail, thick beak, fingered primaries, and wings that bend at the elbow as they beat
function ravenGeo() {
  const parts = [], col = new THREE.Color();
  const add = (g, c, part, f) => { g = g.index ? g.toNonIndexed() : g; if (f) f(g); const n = g.attributes.position.count, cs = [], ps = [];
    for (let i = 0; i < n; i++) { const x = g.attributes.position.getX(i); col.set(typeof c === 'function' ? c(x, g.attributes.position.getZ(i)) : c); cs.push(col.r, col.g, col.b); ps.push(part); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(ps, 1)); if (g.attributes.uv) g.deleteAttribute('uv'); parts.push(g); };
  const shape = pts => { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); return new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2); };
  add(new THREE.SphereGeometry(0.07, 10, 7).scale(0.78, 0.72, 2.0), '#1d1916', 0);
  add(new THREE.SphereGeometry(0.05, 9, 6).scale(0.85, 0.82, 1.15).translate(0, 0.025, 0.15), '#1a1613', 0);
  add(new THREE.ConeGeometry(0.024, 0.085, 6).rotateX(Math.PI / 2).translate(0, 0.018, 0.225), '#2e2a26', 0);
  add(new THREE.SphereGeometry(0.008, 5, 4).translate(0.03, 0.04, 0.17), '#cfc2a4', 0);
  add(new THREE.SphereGeometry(0.008, 5, 4).translate(-0.03, 0.04, 0.17), '#cfc2a4', 0);
  add(shape([[-0.035, -0.1], [0.035, -0.1], [0.075, -0.27], [0, -0.235], [-0.075, -0.27]]).translate(0, 0.01, 0), '#1f1a17', 0);
  const wing = [[0.03, 0.05], [0.2, 0.065], [0.33, 0.035], [0.43, -0.01], [0.375, -0.03], [0.415, -0.055], [0.355, -0.065], [0.385, -0.095], [0.325, -0.095], [0.335, -0.125], [0.275, -0.115], [0.2, -0.125], [0.1, -0.115], [0.03, -0.07]];
  const wingCol = x => { const t = Math.min(1, Math.abs(x) / 0.43); return '#' + new THREE.Color('#2b2622').lerp(new THREE.Color('#0f0c0a'), t * t).getHexString(); };
  for (const sd of [1, -1]) add(shape(wing.map(([x, z]) => [x * sd, z])).translate(0, 0.02, 0), wingCol, 1);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 8).rotateZ(Math.PI / 2).translate(0, -0.065, 0.01), '#efe4cb', 3);
  add(new THREE.SphereGeometry(0.017, 7, 5).translate(0.045, -0.072, 0.03), '#a8432c', 3);
  const g = new THREE.BufferGeometry(), cat = k => { const arr = []; for (const p of parts) arr.push(...p.attributes[k].array); return arr; };
  g.setAttribute('position', new THREE.Float32BufferAttribute(cat('position'), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cat('normal'), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cat('color'), 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(cat('aPart'), 1));
  return g;
}
const ravenMesh = (() => {
  const geo = ravenGeo();
  geo.setAttribute('aFlap', new THREE.InstancedBufferAttribute(new Float32Array(RAVENS), 1));
  geo.setAttribute('aScroll', new THREE.InstancedBufferAttribute(new Float32Array(RAVENS), 1));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart; attribute float aFlap; attribute float aScroll;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      if (aPart > 0.5 && aPart < 1.5) {
        float sd = sign(position.x), ax = abs(position.x);
        float A1 = aFlap * 0.8, A = A1 + aFlap * 0.5 - 0.12;
        vec2 piv = vec2(0.03, 0.02), el = vec2(0.2, 0.02), p = vec2(ax, position.y);
        mat2 R1 = mat2(cos(A1), sin(A1), -sin(A1), cos(A1)), R2 = mat2(cos(A), sin(A), -sin(A), cos(A));
        vec2 q = ax <= 0.2 ? piv + R1 * (p - piv) : piv + R1 * (el - piv) + R2 * (p - el);
        transformed.x = sd * q.x; transformed.y = q.y;
      }
      if (aPart > 2.5) transformed *= aScroll;`);
  };
  const m = new THREE.InstancedMesh(geo, mat, RAVENS); m.frustumCulled = false; m.count = 0; scene.add(m); return m;
})();
// a soft ink smudge on the ground under each bird
const ravenShadow = mkInst(new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2), '#2b2116', RAVENS, { transparent: true, opacity: 0.22, depthWrite: false });
const SEAL = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="9" width="30" height="22" rx="3" fill="#efe4cb" stroke="#2b2116" stroke-width="2"/><path d="M10 15h20M10 20h14" stroke="#6b5a43" stroke-width="2"/><circle cx="28" cy="27" r="7" fill="#a8432c" stroke="#2b2116" stroke-width="2"/></svg>';
let ravens = [];
const vC = new THREE.Vector3();
const mA = new THREE.Matrix4(), vA = new THREE.Vector3(), vB = new THREE.Vector3(), qA = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eA = new THREE.Euler(), m2 = new THREE.Matrix4(), off = new THREE.Matrix4();
// a capture can't be missed: a banner in the holder's colour, the flag swells, a ring of their colour runs out
function captureBanner(name, to, from) {
  if (G && G.demo) return;
  const me = G && G.me, d = document.createElement('div');
  d.className = 'capb' + (to === me ? ' mine' : from === me ? ' lost' : '');
  d.style.setProperty('--c', to >= 0 ? colorOf(to) : '#f3ead2');
  // who took it from whom, each in their colour; several captures in one turn stack down the screen instead of covering each other
  const who = s => `<em><u style="background:${colorOf(s)}"></u>${esc(nameOf(s))}</em>`;
  d.innerHTML = `<b>★</b><span>${esc(name)}</span><i>${from >= 0 ? `${who(from)} → ` : ''}${to >= 0 ? who(to) : 'nobody'}</i>`;
  captureBanner.up = (captureBanner.up || []).filter(x => x.isConnected);
  d.style.top = `calc(30% + ${captureBanner.up.length * 118}px)`; captureBanner.up.push(d);
  document.body.appendChild(d); setTimeout(() => d.remove(), 2600 / Math.max(1, speed * 0.7));
}
// your glory for a held objective flies up to the tally in the corner
function flyStar(p) {
  if (G && G.demo) return;
  pv.copy(p).project(camera); const w = innerWidth, h = innerHeight, x0 = (pv.x + 1) / 2 * w, y0 = (1 - pv.y) / 2 * h;
  const tgt = $('#standBtn').getBoundingClientRect(), d = document.createElement('div'); d.className = 'flystar'; d.textContent = '★';
  d.style.left = x0 + 'px'; d.style.top = y0 + 'px'; document.body.appendChild(d);
  const T = 900 / Math.max(1, speed * 0.7);
  d.animate([{ transform: 'translate(-50%,-50%) scale(1.6)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.1)', offset: 0.25 }, { transform: `translate(${tgt.left + 22 - x0}px,${tgt.top + tgt.height / 2 - y0}px) translate(-50%,-50%) scale(.8)`, opacity: 0.9 }], { duration: T, easing: 'cubic-bezier(.5,0,.6,1)' }).onfinish = () => {
    d.remove(); const b = $('#standBtn'), m = /★\s*(\d+)\/(\d+)/.exec(b.textContent);
    if (m) b.innerHTML = `★ ${+m[1] + 1}/${m[2]}`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  };
}
function updateProjectiles(phaseT, now) {
  arrowMesh.count = 0;
  for (const a of arrows) {
    const k = (phaseT - a.t0) / a.dur; if (k < 0 || k > 1.15) continue;
    const kk = Math.min(1, k);
    vA.lerpVectors(a.from, a.to, kk); vA.y += Math.sin(Math.PI * kk) * a.arc;
    vB.lerpVectors(a.from, a.to, Math.min(1, kk + 0.02)); vB.y += Math.sin(Math.PI * Math.min(1, kk + 0.02)) * a.arc;
    if (k >= 1) { vB.copy(vA); vB.y -= 0.1; vB.x += 0.03; }
    mA.lookAt(vA, vB, up); mA.setPosition(vA); arrowMesh.setMatrixAt(arrowMesh.count++, mA);
  }
  arrowMesh.instanceMatrix.needsUpdate = true;
  ravenShadow.count = 0; ravenMesh.count = 0;
  for (const r of ravens) {
    // out (k 0..1): flapping climb, cruise with flap-and-glide on a curved line, slow approach
    // hover (1..1.3): beat wings over the battalion and drop the scroll
    // away (1.3..2): climb off in a curve and fade
    const k = (phaseT - r.t0) / r.dur; if (k < 0 || k > 2) continue;
    if (!r.P) {
      const d = r.to.clone().sub(r.from); d.y = 0; const D = Math.max(1, d.length()); d.normalize();
      const side = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(((E.hash(r.ph, 'b') % 2) ? 1 : -1) * D * (0.12 + (E.hash(r.ph, 'c') % 10) / 100));
      const hov = r.to.clone().add(new THREE.Vector3(0, 0.25, 0)), cruise = 1.3 + r.arc * 0.5;
      r.P = [r.from.clone().add(new THREE.Vector3(0, 0.25, 0)), r.from.clone().addScaledVector(d, D * 0.2).add(side).add(new THREE.Vector3(0, cruise, 0)), r.to.clone().addScaledVector(d, -D * 0.3).addScaledVector(side, 0.6).add(new THREE.Vector3(0, cruise * 0.8, 0)), hov];
      const aw = d.clone().applyAxisAngle(up, (E.hash(r.ph, 'a') % 2 ? 1 : -1) * 0.9);
      r.Q = [hov, hov.clone().addScaledVector(aw, 0.5).add(new THREE.Vector3(0, 0.3, 0)), hov.clone().addScaledVector(aw, 2.2).add(new THREE.Vector3(0, 1.8, 0)), hov.clone().addScaledVector(aw, 4).add(new THREE.Vector3(0, 4, 0))];
      r.bank = side.length() > 0 ? Math.sign(side.x * d.z - side.z * d.x) : 0;
    }
    const bez = (P, t, out) => { const u1 = 1 - t; return out.set(0, 0, 0).addScaledVector(P[0], u1 * u1 * u1).addScaledVector(P[1], 3 * u1 * u1 * t).addScaledVector(P[2], 3 * u1 * t * t).addScaledVector(P[3], t * t * t); };
    const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
    const pathAt = (kk, out) => {
      if (kk <= 1) { const e = ease(kk); bez(r.P, e, out); out.y += Math.sin(e * Math.PI * 4 + r.ph) * 0.07 * Math.sin(Math.PI * e); }
      else if (kk <= 1.3) { out.copy(r.P[3]); out.y += Math.sin(kk * 60) * 0.03; }
      else bez(r.Q, Math.min(1, (kk - 1.3) / 0.7), out);
      return out;
    };
    pathAt(k, vA);
    if (k > 0.98 && k < 1.32) { pathAt(0.98, vB); vB.sub(pathAt(0.95, vC)).add(vA); vB.y = vA.y; }
    else pathAt(k + 0.01, vB);
    if (vB.distanceToSquared(vA) < 1e-8) vB.x += 0.001;
    mA.lookAt(vB, vA, up); qA.setFromRotationMatrix(mA);
    const bank = (k < 1 ? Math.sin(Math.PI * ease(k)) * 0.35 * r.bank : 0) + Math.sin(k * 7 + r.ph) * 0.08;
    q2.setFromEuler(eA.set(0, 0, bank)); qA.multiply(q2);
    const fade = k > 1.75 ? Math.max(0.01, 1 - (k - 1.75) / 0.25) : 1;
    // wingbeats: fast at take-off, beats easing into glides in the cruise, hard beating to hover, then off again
    const beat = (rate, amp) => Math.sin(now / rate + r.ph) * amp + 0.15;
    let flap;
    if (k < 0.18) flap = beat(60, 1);
    else if (k < 0.8) { const g = Math.max(0, Math.min(1, (Math.sin(k * 14 + r.ph) + 0.1) * 2.5)); flap = beat(90, 0.9) * g + 0.12 * (1 - g); }
    else if (k < 1.3) flap = beat(48, 1.05);
    else flap = beat(70, 0.95);
    const drop = k < 1.08 ? 0 : Math.min(1, (k - 1.08) / 0.12);
    const i2 = ravenMesh.count++, ga = ravenMesh.geometry.attributes;
    m2.compose(vA, qA, vS.setScalar(0.9 * (0.5 + 0.5 * fade)));
    ravenMesh.setMatrixAt(i2, m2); ga.aFlap.array[i2] = flap; ga.aScroll.array[i2] = drop < 1 ? 1 : 0;
    if (!r.delivered && drop >= 1) { r.delivered = true; floatText('', r.to.clone().add(new THREE.Vector3(0, 0.15, 0)), 'seal', SEAL); }
    const gh = H(vA.x, vA.z), hgt = Math.max(0.1, vA.y - gh);
    m2.compose(vB.set(vA.x, Math.max(-0.2, gh) + 0.03, vA.z), qA.identity(), vS.setScalar(Math.max(0.35, 1.1 - hgt * 0.25) * fade));
    ravenShadow.setMatrixAt(ravenShadow.count++, m2);
  }
  ravenShadow.instanceMatrix.needsUpdate = true; ravenMesh.instanceMatrix.needsUpdate = true;
  ravenMesh.geometry.attributes.aFlap.needsUpdate = true; ravenMesh.geometry.attributes.aScroll.needsUpdate = true;
}

// ---------- overlays ----------
const hexGeo = new THREE.CircleGeometry(S * 0.9, 6, Math.PI / 6); hexGeo.rotateX(-Math.PI / 2);
const ringGeo = new THREE.RingGeometry(S * 0.74, S * 0.95, 6, 1, Math.PI / 6); ringGeo.rotateX(-Math.PI / 2);
const chevGeo = new THREE.BufferGeometry(); chevGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, -0.06, 0, 0, 0.1, 0.13, 0, -0.06], 3));
const dotGeo = new THREE.CircleGeometry(0.06, 8); dotGeo.rotateX(-Math.PI / 2);
const OV = {};
[['fill', hexGeo, 400, 0.42], ['ring', ringGeo, 160, 0.95], ['chev', chevGeo, 400, 0.95], ['dot', dotGeo, 600, 0.95]].forEach(([k, geo, n, op]) => {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: op, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), n);
  m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); m.count = 0; m.renderOrder = k === 'fill' ? 1 : 2; uiScene.add(m); OV[k] = m;
});
// the selected battalion gets a gold beacon: thick ring, filled hex and a bobbing arrow above it
const GOLD = '#e8b030';
const selGroup = new THREE.Group(); selGroup.visible = false; uiScene.add(selGroup);
{
  const mat = o => new THREE.MeshBasicMaterial(Object.assign({ color: GOLD, depthTest: false, depthWrite: false, transparent: true }, o));
  const fill = new THREE.Mesh(hexGeo, mat({ opacity: 0.5 })); fill.renderOrder = 3; selGroup.add(fill);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 1.06, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), mat({ opacity: 1, side: THREE.DoubleSide })); ring.renderOrder = 4; selGroup.add(ring);
  const arrowG = new THREE.Group(); arrowG.name = 'arrow';
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 4), mat({ opacity: 1 })); cone.rotation.x = Math.PI; cone.renderOrder = 5; arrowG.add(cone);
  const edge = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.46, 4), new THREE.MeshBasicMaterial({ color: '#2b2116', depthTest: false, depthWrite: false })); edge.rotation.x = Math.PI; edge.position.y = 0.02; edge.renderOrder = 4; arrowG.add(edge);
  selGroup.add(arrowG);
}
const hexY = (q, r) => { const [x, z] = hx(q, r); return Math.max(-0.2, curMap.t[E.I(q, r)] === E.BRIDGE ? 0.22 + bridgeLift(q, r) : H(x, z)) + 0.05; };
function ovPut(k, q, r, col, s, yOff) { const m = OV[k]; if (m.count >= m.instanceMatrix.count) return; const [x, z] = hx(q, r); mA.makeScale(s || 1, 1, s || 1).setPosition(x, hexY(q, r) + (yOff || 0), z); m.setMatrixAt(m.count, mA); m.setColorAt(m.count, cTmp.copy(inkOf(col))); m.count++; }
function ovAt(k, x, y, z, ang, col, s) { const m = OV[k]; if (m.count >= m.instanceMatrix.count) return; mA.makeRotationY(ang || 0); if (s) mA.scale(vS.set(s, 1, s)); mA.setPosition(x, y, z); m.setMatrixAt(m.count, mA); m.setColorAt(m.count, cTmp.copy(inkOf(col))); m.count++; }
function ovClear() { for (const k in OV) OV[k].count = 0; }
function ovCommit() { for (const k in OV) { OV[k].instanceMatrix.needsUpdate = true; if (OV[k].instanceColor) OV[k].instanceColor.needsUpdate = true; } }
function drawPath(from, path, col) {
  let [pq, pr] = from;
  for (const [q, r] of path) {
    const [x1, z1] = hx(pq, pr), [x2, z2] = hx(q, r), ang = Math.atan2(x2 - x1, z2 - z1);
    for (const f of [0.35, 0.7]) { const x = x1 + (x2 - x1) * f, z = z1 + (z2 - z1) * f; ovAt('chev', x, unitH(x, z) + 0.12, z, ang, col, 1.3); }
    pq = q; pr = r;
  }
}
function drawArc(from, to, col) {
  const [x1, z1] = hx(...from), [x2, z2] = hx(...to);
  for (let k = 1; k < 12; k++) { const f = k / 12, x = x1 + (x2 - x1) * f, z = z1 + (z2 - z1) * f; ovAt('dot', x, unitH(x, z) + 0.2 + Math.sin(Math.PI * f) * 1.6, z, 0, col, 1); }
}
// ---------- ink pen routes ----------
// orders are drawn as hand-inked strokes: wobble, pressure taper, two-stroke arrowheads, sketched circles.
// the high-frequency wobble steps a few times a second, like the line boil on the painting.
const PEN = { strong: null, faint: null, specs: [], boil: 0, lastBoil: 0 };
// in poor light the pen turns to chalk: dark ink to cream, rust to a pale coral
let inkDark = 0; const CHALK = new THREE.Color('#f3e7cc'), CORAL = new THREE.Color('#ffa883'), inkC = new THREE.Color();
// golds stay gold in the dark (pale gold chalk), so the gold selection never reads as the coral used for reds
const GOLDCHALK = new THREE.Color('#f3d98a');
function inkOf(col) { inkC.set(col); if (inkDark <= 0.01) return inkC; const l = 0.299 * inkC.r + 0.587 * inkC.g + 0.114 * inkC.b, warm = inkC.r - inkC.b, gold = warm > 0.25 && inkC.g > 0.5; return inkC.lerp(l < 0.2 ? CHALK : gold ? GOLDCHALK : warm > 0.25 ? CORAL : CHALK, inkDark * (l < 0.2 ? 1 : 0.7)); }
for (const k of ['strong', 'faint']) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: k === 'strong' ? 0.95 : 0.45, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 2; uiScene.add(m); PEN[k] = m;
}
const inkY = (x, z) => { const [q, r] = toHex(x, z); return (curMap && E.inB(q, r) && curMap.t[E.I(q, r)] === E.BRIDGE ? 0.22 + bridgeLift(q, r) : Math.max(-0.2, H(x, z), wAt(x, z))) + 0.12; };
const wob = (t, seed, boil) => Math.sin(t * 1.7 + seed) * 0.6 + Math.sin(t * 4.3 + seed * 2.3) * 0.3 + Math.sin(t * 9.1 + seed * 0.7 + boil * 2.1) * 0.09;
function resample(pts, step) {
  const out = [pts[0].slice()]; let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 1e-6) continue;
    let d = step - carry;
    while (d <= L) { out.push([ax + (bx - ax) * d / L, az + (bz - az) * d / L]); d += step; }
    carry = L - (d - step);
  }
  const last = pts[pts.length - 1]; if (Math.hypot(last[0] - out[out.length - 1][0], last[1] - out[out.length - 1][1]) > step * 0.3) out.push(last.slice());
  return out;
}
function trimEnds(pts, a, b) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len[len.length - 1]; if (L <= a + b + 0.05) return null;
  const at = d => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const f = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  const out = [at(a)]; for (let i = 0; i < pts.length; i++) if (len[i] > a && len[i] < L - b) out.push(pts[i]); out.push(at(L - b)); return out;
}
// one tapered, wobbling stroke along a polyline in the ground plane
function penStroke(buf, pts, w, col, seed, amp) {
  const P = resample(pts, 0.07); if (P.length < 2) return;
  const n = P.length, c = cTmp.copy(inkOf(col)), boil = PEN.boil;
  const nx = [], nz = [];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; nx.push(-dz / l); nz.push(dx / l); }
  let prevL = null, prevR = null;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), off = wob(i * 0.07 * 2, seed, boil) * (amp == null ? 0.05 : amp);
    const press = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.92 + 0.04))), 0.45) * (0.85 + 0.15 * Math.sin(i * 0.9 + seed));
    const hw = w * 0.5 * Math.max(0.18, press);
    const cx = P[i][0] + nx[i] * off, cz = P[i][1] + nz[i] * off, y = inkY(cx, cz);
    const L = [cx + nx[i] * hw, y, cz + nz[i] * hw], R = [cx - nx[i] * hw, y, cz - nz[i] * hw];
    if (prevL) { buf.p.push(...prevL, ...prevR, ...L, ...prevR, ...R, ...L); for (let k = 0; k < 6; k++) buf.c.push(c.r, c.g, c.b); }
    prevL = L; prevR = R;
  }
}
const rot = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
function penArrow(buf, end, dir, w, col, seed, size) {
  for (const sd of [-1, 1]) { const [dx, dz] = rot(dir[0], dir[1], sd * (0.5 + 0.08 * Math.sin(seed + sd))); penStroke(buf, [[end[0] - dx * size, end[1] - dz * size], [end[0] + dir[0] * 0.03, end[1] + dir[1] * 0.03]], w, col, seed + sd * 3, 0.012); }
}
function penCircle(buf, cx, cz, rad, w, col, seed) {
  const a0 = seed % 6.28, pts = [];
  for (let k = 0; k <= 26; k++) { const a = a0 + k / 26 * (Math.PI * 2 + 0.55), rr = rad * (1 + 0.07 * Math.sin(a * 2 + seed) + k / 26 * 0.06); pts.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]); }
  penStroke(buf, pts, w, col, seed, 0.015);
}
function penCross(buf, cx, cz, s, w, col, seed) {
  penStroke(buf, [[cx - s, cz - s * 0.9], [cx + s, cz + s]], w, col, seed, 0.01);
  penStroke(buf, [[cx + s * 0.9, cz - s], [cx - s, cz + s * 0.95]], w, col, seed + 1, 0.01);
}
function routePts(from, path) {
  const ctr = [from, ...path].map(([q, r]) => hx(q, r));
  if (ctr.length < 3) return ctr;
  const curve = new THREE.CatmullRomCurve3(ctr.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  return curve.getSpacedPoints(ctr.length * 6).map(v => [v.x, v.z]);
}
// the outline of a set of hexes as closed loops, rounded so it reads as a pen line rather than a grid
function perimeter(cells) {
  // boundary edges are directed with the inside on one side, so every vertex has as many edges out as in and the walk always closes,
  // even where two parts of the region touch at a single corner
  const inside = new Set(cells.map(([q, r]) => q + ',' + r)), key = p => Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20);
  // pockets the region surrounds (a hill or wood too costly to enter) are drawn as inside, so there is one clean outline
  const outside = new Set(), fr = E.CELLS.filter(([q, r]) => E.hd(0, 0, q, r) === R && !inside.has(q + ',' + r));
  fr.forEach(([q, r]) => outside.add(q + ',' + r));
  while (fr.length) { const [q, r] = fr.pop(); for (const [a, b] of E.DIRS) { const k = (q + a) + ',' + (r + b); if (E.inB(q + a, r + b) && !inside.has(k) && !outside.has(k)) { outside.add(k); fr.push([q + a, r + b]); } } }
  for (const [q, r] of E.CELLS) { const k = q + ',' + r; if (!outside.has(k)) inside.add(k); }
  cells = E.CELLS.filter(([q, r]) => inside.has(q + ',' + r));
  const out = new Map(), edges = [];
  for (const [q, r] of cells) for (const [a, b] of E.DIRS) {
    if (inside.has((q + a) + ',' + (r + b))) continue;
    const [ax, az] = hx(q, r), [bx, bz] = hx(q + a, r + b), l = Math.hypot(bx - ax, bz - az), vx = (bx - ax) / l, vz = (bz - az) / l, mx = (ax + bx) / 2, mz = (az + bz) / 2, h = l / (2 * Math.sqrt(3));
    const e = { a: [mx + vz * h, mz - vx * h], b: [mx - vz * h, mz + vx * h], used: false }; e.ka = key(e.a); e.kb = key(e.b);
    edges.push(e); if (!out.has(e.ka)) out.set(e.ka, []); out.get(e.ka).push(e);
  }
  const loops = [];
  for (const e0 of edges) {
    if (e0.used) continue;
    const loop = []; let e = e0;
    while (e && !e.used) { e.used = true; loop.push(e.a); if (e.kb === e0.ka) break; e = (out.get(e.kb) || []).find(x => !x.used); }
    if (loop.length > 2) loops.push(loop);
  }
  return loops.map(L => { let P = L; for (let it = 0; it < 2; it++) { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } P = Q; } return P; });
}
function penLoop(buf, loop, w, col, seed, dash) {
  if (!dash) { penStroke(buf, [...loop, ...loop.slice(0, 4)], w, col, seed, 0.03); return; }
  const P = resample([...loop, loop[0]], 0.07); let run = [], acc = 0, on = true;
  for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (on) run.push(P[i - 1]); if (acc > (on ? dash : dash * 0.45)) { if (on && run.length > 1) penStroke(buf, [...run, P[i]], w, col, seed + i, 0.01); run = []; acc = 0; on = !on; } }
}
function buildInk() {
  const bufs = { strong: { p: [], c: [] }, faint: { p: [], c: [] } };
  for (const mk of PEN.marks || []) {
    const b = bufs.strong;
    if (mk.loop) penLoop(b, mk.loop, mk.w, mk.col, mk.seed, mk.dash);
    else if (mk.circle) penCircle(b, mk.circle[0], mk.circle[1], mk.rad, mk.w, mk.col, mk.seed);
    else if (mk.line) { penStroke(b, mk.line, mk.w, mk.col, mk.seed, 0.01); if (mk.arrow) { const [a, e] = [mk.line[0], mk.line[mk.line.length - 1]], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; penArrow(b, e, [(e[0] - a[0]) / l, (e[1] - a[1]) / l], mk.w * 0.95, mk.col, mk.seed, 0.2); } }
  }
  for (const sp of PEN.specs) {
    const b = bufs[sp.strong ? 'strong' : 'faint'], w = sp.strong ? 0.13 : 0.075, seed = sp.seed;
    const raw = routePts(sp.from, sp.path); if (raw.length < 2) continue;
    const endGap = sp.target ? S * 0.75 : sp.strong ? 0.12 : 0.18;
    const pts = trimEnds(raw, S * 0.55, endGap);
    if (pts) {
      penStroke(b, pts, w, sp.col, seed);
      if (sp.strong) penStroke(b, pts, w * 0.35, sp.col, seed + 9.3, 0.07);
      const e = pts[pts.length - 1], p2 = pts[Math.max(0, pts.length - 4)], l = Math.hypot(e[0] - p2[0], e[1] - p2[1]) || 1;
      if (sp.strong || sp.target || sp.flee) penArrow(b, e, [(e[0] - p2[0]) / l, (e[1] - p2[1]) / l], w * 0.95, sp.col, seed, sp.strong ? 0.32 : 0.22);
    }
    const [ex, ez] = hx(...(sp.target || sp.path[sp.path.length - 1]));
    if (sp.target) penCircle(b, ex, ez, S * 0.72, w * 0.9, sp.col, seed + 4);
    else if (sp.strong) penCircle(b, ex, ez, S * 0.62, w * 0.85, sp.col, seed + 4);
    else if (!sp.flee) penCross(b, ex, ez, 0.11, w * 0.9, sp.col, seed + 4);
    if (sp.shoot) { // archers: a dotted line of shafts from their firing spot to the target
      const [ax, az] = hx(...sp.shoot), segs = 6;
      for (let k = 0; k < segs; k += 1) { const f0 = (k + 0.25) / segs, f1 = (k + 0.65) / segs; penStroke(b, [[ax + (ex - ax) * f0, az + (ez - az) * f0], [ax + (ex - ax) * f1, az + (ez - az) * f1]], w * 0.8, sp.col, seed + k, 0.005); }
    }
  }
  for (const k of ['strong', 'faint']) {
    const m = PEN[k]; m.geometry.dispose(); const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bufs[k].p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(bufs[k].c, 3)); m.geometry = g;
  }
  PEN.faint.material.opacity = G && G.sel ? 0.38 : 0.7;
}
function inkTick(now) { if (!PEN.specs.length) return; if (now - PEN.lastBoil > 220) { PEN.lastBoil = now; PEN.boil = (PEN.boil + 1) % 4; buildInk(); } }
let forecast = null;
// where a routed battalion will run: toward camp, away from enemies, as the engine does
function fleeGuess(u) {
  const st = cur(), [cq, cr] = E.CAMPS[st.players[u.seat].camp];
  const engaged = st.units.some(o => o.seat !== u.seat && !o.rout && o.str > 0 && E.hd(o.x, o.y, u.x, u.y) === 1);
  if (!engaged && (u.mor || 0) + 20 + (E.hd(u.x, u.y, cq, cr) <= 3 ? 20 : 0) >= E.RALLY) return [];
  const occ = (q, r) => st.units.some(o => o.x === q && o.y === r && o.id !== u.id);
  const d = E.dijkstra(E.mFor(curMap, u), u.x, u.y, E.moveOf(curMap, st, u), occ);
  let best = null, bs = 1e9;
  for (const [q, r] of E.CELLS) { if (d.dist[E.I(q, r)] >= 1e9) continue; const near = st.units.filter(o => o.seat !== u.seat && !o.rout && o.str > 0 && E.hd(o.x, o.y, q, r) <= 2).length, sc = E.hd(q, r, cq, cr) * 2 + near * 5; if (sc < bs) { bs = sc; best = [q, r]; } }
  return best && (best[0] !== u.x || best[1] !== u.y) ? E.pathTo(d, best[0], best[1]) : [];
}
function updateOverlays() {
  ovClear(); selGroup.visible = false;
  if (mode !== 'plan' || !G || G.me < 0) { PEN.specs = []; PEN.marks = []; buildInk(); ovCommit(); return; }
  const st = cur(), mine = st.units.filter(u => u.seat === G.me), myCol = colorOf(G.me);
  const sel = G.sel && mine.find(u => u.id === G.sel);
  PEN.marks = [];
  if (forecast) for (const u of forecast.state.units.filter(v => v.seat === G.me)) ovPut('fill', u.x, u.y, myCol);
  if (sel) {
    const seed = (E.hash(sel.id) % 997) / 97;
    // how far they can march: one inked perimeter
    if (G.mode === 'walk' && !sel.rout) {
      const d = reachFor(sel, E.moveOf(curMap, cur(), sel), true), cells = E.CELLS.filter(([q, r]) => d.dist[E.I(q, r)] < 1e9);
      for (const L of perimeter(cells)) PEN.marks.push({ loop: L, w: 0.075, col: '#2b2116', seed });
    }
    // bow range: a dashed rust perimeter
    if (E.isBow(sel) && G.mode !== 'walk') { const rg = E.rangeOf(curMap, sel, sel.x, sel.y, plannedPlayer()); for (const L of perimeter(E.CELLS.filter(([q, r]) => E.hd(sel.x, sel.y, q, r) <= rg))) PEN.marks.push({ loop: L, w: 0.07, col: '#8f2f1c', seed: seed + 2, dash: 0.55 }); }
    // enemies they can reach: a ring in that enemy's colour
    const vis0 = visFor(st.units), reach = E.UNITS[sel.type].move + (E.UNITS[sel.type].range || 1) + 1;
    for (const v of st.units) if (v.seat !== G.me && seenNow(vis0, v.id) && E.hd(sel.x, sel.y, v.x, v.y) <= reach) { const [vx, vz] = hx(v.x, v.y); PEN.marks.push({ circle: [vx, vz], rad: S * 0.7, w: G.mode === 'attack' ? 0.1 : 0.06, col: colorOf(v.seat), seed: seed + E.hash(v.id) % 13 }); }
    // hold: the facing as a pen arrow, the other five edges as ticks to tap
    const ho = G.plan.orders[sel.id];
    if (ho && ho.k === 'hold') {
      const [cx, cz] = hx(sel.x, sel.y), fo = ho.f != null ? ho.f : sel.f;
      for (let f = 0; f < 6; f++) {
        const [dx, dz] = hx(...E.DIRS[f]), l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
        if (f === fo) PEN.marks.push({ line: [[cx + ux * S * 0.9, cz + uz * S * 0.9], [cx + ux * S * 1.75, cz + uz * S * 1.75]], w: 0.14, col: '#2b2116', seed: seed + f, arrow: true });
        else PEN.marks.push({ line: [[cx + ux * S * 1.0, cz + uz * S * 1.0], [cx + ux * S * 1.3, cz + uz * S * 1.3]], w: 0.075, col: '#6b5a44', seed: seed + f });
      }
    }
    // selected: an inked ring in your team colour, faded once it has its order (a thin dark ring outside it so it reads on any ground)
    { const [sx, sz] = hx(sel.x, sel.y); PEN.marks.push({ circle: [sx, sz], rad: S * 0.7, w: 0.12, col: hasOrder(G.plan.orders[sel.id]) ? fadeCol(myCol) : myCol, seed: seed + 3 }); PEN.marks.push({ circle: [sx, sz], rad: S * 0.8, w: 0.05, col: '#2b2116', seed: seed + 5 }); }
    const [x, z] = hx(sel.x, sel.y);
    selGroup.position.set(x, hexY(sel.x, sel.y) + 0.01, z);
  }
  // a wedge on the front edge of every battalion you can see: hit them anywhere else for a flank or rear bonus
  const visF = visFor(st.units);
  for (const u of st.units) {
    if (!seenNow(visF, u.id)) continue;
    const o = G.plan.orders[u.id], f = u.seat === G.me && o && o.k === 'hold' && o.f != null ? o.f : u.f;
    const [cx, cz] = hx(u.x, u.y), [dx, dz] = hx(...E.DIRS[f]), l = Math.hypot(dx, dz), x = cx + dx / l * S * 0.8, z = cz + dz / l * S * 0.8;
    ovAt('chev', x, unitH(x, z) + 0.08, z, Math.atan2(dx, dz), u.seat === G.me ? '#2b2116' : '#a8432c', 1.15);
  }
  // a bow watching a hex: an inked eye on it, its long axis across the line of sight
  for (const u of mine) {
    const o = G.plan.orders[u.id]; if (!o || o.k !== 'hold' || !o.w) continue;
    const [bx, bz] = hx(u.x, u.y), [cx, cz] = hx(o.w[0], o.w[1]), l = Math.hypot(cx - bx, cz - bz) || 1, ax = -(cz - bz) / l, az = (cx - bx) / l, fx = (cx - bx) / l, fz = (cz - bz) / l;
    const eye = []; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, a = Math.cos(t) * S * 0.5, b = Math.sin(t) * Math.sqrt(Math.abs(Math.sin(t))) * S * 0.24; eye.push([cx + ax * a + fx * b, cz + az * a + fz * b]); }
    const sd = (E.hash(u.id, 'eye') % 997) / 97, strong = G.sel === u.id;
    PEN.marks.push({ loop: eye, w: strong ? 0.09 : 0.06, col: '#8f2f1c', seed: sd });
    PEN.marks.push({ circle: [cx, cz], rad: S * 0.11, w: strong ? 0.1 : 0.07, col: '#8f2f1c', seed: sd + 1 });
  }
  PEN.specs = [];
  for (const u of st.units) { if (!u.rout || !seenNow(visF, u.id)) continue; const fp = fleeGuess(u); if (fp.length) PEN.specs.push({ from: [u.x, u.y], path: fp, col: '#7a6a52', strong: false, seed: (E.hash(u.id) % 997) / 97, flee: true }); }
  for (const u of mine) {
    const o = G.plan.orders[u.id]; if (!o) continue;
    const strong = G.sel === u.id, seed = (E.hash(u.id) % 997) / 97;
    if (o.k === 'walk' && o.p.length) PEN.specs.push({ from: [u.x, u.y], path: o.p, col: '#2b2116', strong, seed });
    if (o.k === 'attack') {
      const T = st.units.find(v => v.id === o.c);
      if (T) {
        const pre = o.p && o.p.length ? o.p : chasePreview(u, T);
        if (E.isBow(u)) PEN.specs.push({ from: [u.x, u.y], path: pre.length ? pre : [[u.x, u.y]], col: '#8f2f1c', strong, seed, target: [T.x, T.y], shoot: pre.length ? pre[pre.length - 1] : [u.x, u.y], archer: true });
        else PEN.specs.push({ from: [u.x, u.y], path: [...pre, [T.x, T.y]], col: '#8f2f1c', strong, seed, target: [T.x, T.y] });
      }
    }
  }
  buildInk();
  ovCommit();
}

// ---------- camera ----------
const cam = { tx: 0, tz: 0, az: 0, el: 1.0, dist: 30, spin: false };
let fitBox = { x0: -1, x1: 1, y0: -1, y1: 1 };
function layout() {
  const w = window.innerWidth, h = window.innerHeight, wide = w >= 900;
  renderer.setSize(w, h, false); resizeRT();
  const tray = $('#tray'), pb = $('#playbar'), trayOn = !tray.classList.contains('hide');
  let vb = trayOn ? tray.offsetHeight : !pb.classList.contains('hide') ? pb.offsetHeight + 24 : 0;
  let vt = $('#hud').classList.contains('hide') ? 0 : 58;
  let fx = 0, fw = w;
  if (mode === 'home') { if (wide) { vt = 30; vb = 30; fx = Math.min(560, w * 0.45); fw = w - fx; } else { vt = Math.round(h * 0.17); vb = Math.round(h * 0.4); } }
  const V = Math.max(160, h - vb - vt);
  camera.aspect = fw / V; camera.setViewOffset(fw, V, -fx, -vt, w, h); camera.updateProjectionMatrix();
  fitBox = { x0: -1 + 2 * fx / w, x1: -1 + 2 * (fx + fw) / w, y0: 1 - 2 * (vt + V) / h, y1: 1 - 2 * vt / h };
  const cc = $('#camCtl'); cc.style.bottom = (trayOn ? tray.offsetHeight + 8 : (pb.classList.contains('hide') ? 16 : pb.offsetHeight + 34)) + 'px';
  $('#campBtn').style.bottom = (trayOn ? tray.offsetHeight + 8 : 16) + 'px';
  // the clear button takes the free bottom-left corner when only Send sits in the tray (it's at the right); with a card across the bottom it goes beside camp
  { const clb = $('#clearBtn'), cb0 = trayOn ? tray.offsetHeight + 8 : 16, free = !trayOn || tray.classList.contains('bare'); if (clb) { clb.style.bottom = (free ? 16 : cb0) + 'px'; clb.style.left = (free ? 8 : 68) + 'px'; } }
}
function setCam() {
  // low angles: lift the camera until it clears the ground behind it (and the half-way point) so it never dips into a hill
  for (let k = 0; k < 30 && typeof hgrid !== 'undefined' && hgrid; k++) {
    const ce = Math.cos(cam.el), px = cam.tx + Math.sin(cam.az) * ce * cam.dist, pz = cam.tz + Math.cos(cam.az) * ce * cam.dist;
    const clear = Math.max(H(px, pz), wAt(px, pz)) + 0.8, half = Math.max(H((px + cam.tx) / 2, (pz + cam.tz) / 2), wAt((px + cam.tx) / 2, (pz + cam.tz) / 2)) + 0.4;
    if (Math.sin(cam.el) * cam.dist >= clear && Math.sin(cam.el) * cam.dist / 2 >= half || cam.el >= 1.35) break;
    cam.el += 0.03;
  }
  const ce = Math.cos(cam.el);
  camera.position.set(cam.tx + Math.sin(cam.az) * ce * cam.dist, Math.sin(cam.el) * cam.dist, cam.tz + Math.cos(cam.az) * ce * cam.dist);
  camera.lookAt(cam.tx, 0, cam.tz); camera.updateMatrixWorld();
  scene.fog.near = cam.dist * 1.05; scene.fog.far = cam.dist * 2.3 + 18;
}
const corners = E.DIRS.map(([a, b]) => { const [x, z] = hx(a * (R + 0.6), b * (R + 0.6)); return new THREE.Vector3(x, 0, z); });
function fitDist() {
  const save = { ...cam }; cam.tx = 0; cam.tz = 0;
  let lo = 4, hi = 160;
  for (let k = 0; k < 14; k++) {
    cam.dist = (lo + hi) / 2; setCam(); let ok = true;
    for (const c of corners) { pv.copy(c).project(camera); if (pv.x < fitBox.x0 + 0.02 || pv.x > fitBox.x1 - 0.02 || pv.y < fitBox.y0 + 0.02 || pv.y > fitBox.y1 - 0.02 || pv.z > 1) { ok = false; break; } }
    if (ok) hi = cam.dist; else lo = cam.dist;
  }
  Object.assign(cam, save); return hi;
}
function overview() { cam.tx = 0; cam.tz = 0; cam.dist = fitDist(); }
function focusCamp(seat) {
  const [cq, cr] = E.CAMPS[cur().players[seat].camp], [x, z] = hx(cq, cr);
  cam.az = Math.atan2(x, z); cam.tx = x * 0.8; cam.tz = z * 0.8; cam.dist = Math.min(fitDist(), 14);
}
function focusUnit(u) { const [x, z] = hx(u.x, u.y); cam.tx = x; cam.tz = z; cam.dist = Math.min(cam.dist, 15); }
{
  const pts = new Map(); let pinch = null, downAt = 0, moved = 0, startXY = null, btn = 0;
  // drawing a route: press on one of your battalions and drag. Each hex the finger passes joins the route while the march
  // allows (drag back over it to undo); end on an enemy in reach of the route's end and it is an attack along that route.
  let draw = null, lpT = 0, lpDone = false;
  const drawStart = (sx, sy) => {
    if (mode !== 'plan' || !G || G.me < 0 || scenic) return null;
    const h = hexAtScreen(sx, sy); if (!h) return null;
    const u = cur().units.find(v => v.seat === G.me && v.x === h[0] && v.y === h[1] && !v.rout);
    return u ? { id: u.id, path: [], tgt: null, prev: G.plan.orders[u.id], on: false, sig: '', far: 0, fx: 0, fz: 0 } : null;
  };
  const drawMove = (sx, sy) => {
    const u = unitById(draw.id), h = hexAtScreen(sx, sy); if (!u || !h) return;
    { const gp = groundAt(sx, sy), [cx, cz] = hx(u.x, u.y); if (gp) { const dd = Math.hypot(gp[0] - cx, gp[1] - cz); if (dd > draw.far) { draw.far = dd; draw.fx = gp[0]; draw.fz = gp[1]; } } }
    const st = cur(), vis = visFor(st.units), mm = E.mFor(curMap, u), bud = E.moveOf(curMap, st, u), pp = plannedPlayer(), P = draw.path;
    const endAt = () => P.length ? P[P.length - 1] : [u.x, u.y];
    const foe = (q, r) => st.units.find(v => v.seat !== G.me && v.x === q && v.y === r && seenNow(vis, v.id));
    const inReach = T => { const [eq, er] = endAt(), d = E.hd(eq, er, T.x, T.y); return E.isBow(u) ? d >= 1 && d <= E.rangeOf(curMap, u, eq, er, pp) : d === 1; };
    const step = (q, r) => {
      const [eq, er] = endAt(); if (eq === q && er === r) return;
      if (q === u.x && r === u.y) { P.length = 0; draw.tgt = null; return; }
      const k = P.findIndex(([a, b]) => a === q && b === r); if (k >= 0) { P.length = k + 1; draw.tgt = null; return; }
      if (E.hd(eq, er, q, r) !== 1) return;
      const T = foe(q, r); if (T) { draw.tgt = inReach(T) ? T.id : null; return; }
      draw.tgt = null;
      if (!E.stepOk(mm, eq, er, q, r) || standsAt(u, q, r)) return;
      if (E.trimPath(mm, [...P, [q, r]], bud).length < P.length + 1) return;
      P.push([q, r]);
    };
    const T0 = foe(h[0], h[1]);
    if (T0 && E.isBow(u)) draw.tgt = inReach(T0) ? T0.id : null; // bows: end on any enemy within range of the route's end
    else if (!(T0 && draw.tgt === T0.id)) {
      // a quick finger skips hexes: walk the line to it
      const [sq, sr] = endAt(), n = E.hd(sq, sr, h[0], h[1]);
      for (let i = 1; i <= n; i++) { const [lq, lr] = hexLerp(sq, sr, h[0], h[1], i / n); step(lq, lr); }
    }
    const face = faceOf(draw, u, h);
    const sig = JSON.stringify([P, draw.tgt, face]); if (sig === draw.sig) return; draw.sig = sig;
    G.plan.orders[u.id] = face != null ? { k: 'hold', f: face } : draw.tgt ? { k: 'attack', c: draw.tgt, p: P.slice() } : { k: 'walk', p: P.slice() };
    forecast = null; updateOverlays();
  };
  // a flick that is let go on the battalion's own hex (or goes out and comes back) turns it to face the way the finger went
  const faceOf = (d, u, h) => !d.path.length && !d.tgt && h && h[0] === u.x && h[1] === u.y && d.far > S * 0.3 ? sideToward(u.x, u.y, d.fx, d.fz) : null;
  const drawBack = d => { if (d.prev) G.plan.orders[d.id] = d.prev; else delete G.plan.orders[d.id]; };
  const drawEnd = (sx, sy) => {
    const d = draw; draw = null; const u = d && unitById(d.id); if (!d || !d.on || !u) return;
    G.sel = d.id; G.fresh = null;
    const face = faceOf(d, u, hexAtScreen(sx, sy));
    if (face != null) { setOrder({ k: 'hold', f: face }); return; }
    if (!d.path.length && !d.tgt) { drawBack(d); refresh(); return; }
    setOrder(d.tgt ? { k: 'attack', c: d.tgt, p: d.path.slice() } : { k: 'walk', p: d.path.slice() });
  };
  const drawCancel = () => { const d = draw; draw = null; if (d && d.on) { drawBack(d); refresh(); } };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId);
    if (pts.size === 1) { downAt = performance.now(); moved = 0; startXY = { x: e.clientX, y: e.clientY }; btn = e.button; draw = btn === 0 && !e.shiftKey ? drawStart(e.clientX, e.clientY) : null;
      clearTimeout(lpT); lpDone = false; if (btn === 0) lpT = setTimeout(() => { if (pts.size === 1 && moved < 7 && !scenic && longPress(startXY.x, startXY.y)) { lpDone = true; draw = null; } }, 480); }
    else clearTimeout(lpT);
    if (pts.size === 2) { drawCancel(); const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), dist: cam.dist, az: cam.az, el: cam.el, my: (a.y + b.y) / 2, lock: null, a0: { x: a.x, y: a.y }, b0: { x: b.x, y: b.y } }; moved = 99; }
    cam.spin = false;
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return;
      clearTimeout(lpT); if (lpDone) return;
      if (draw) {
        if (!draw.on) { draw.on = true; G.sel = draw.id; G.fresh = null; G.mode = 'walk'; G.armed = false; G.report = null; G.campCard = false; refresh(); }
        drawMove(e.clientX, e.clientY); return;
      }
      if (btn === 2 || e.shiftKey) { cam.az += dx * 0.008; cam.el = Math.min(1.35, Math.max(0.2, cam.el + dy * 0.004)); return; }
      const k = cam.dist * 0.0022 * (900 / Math.max(500, window.innerHeight));
      const rx = Math.cos(cam.az), rz = -Math.sin(cam.az), fx = -Math.sin(cam.az), fz = -Math.cos(cam.az);
      cam.tx = Math.max(-14, Math.min(14, cam.tx - (rx * dx - fx * dy) * k)); cam.tz = Math.max(-14, Math.min(14, cam.tz - (rz * dx - fz * dy) * k));
    } else if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
      // the first few pixels decide the gesture: both fingers sliding up or down together tilts, anything else pinches and turns
      const dAng = Math.atan2(Math.sin(ang - pinch.ang), Math.cos(ang - pinch.ang));
      if (!pinch.lock) {
        // fingers never move perfectly in parallel, so judge each finger: both heading the same way vertically, each mostly up or down, is a tilt
        const ax = a.x - pinch.a0.x, ay = a.y - pinch.a0.y, bx = b.x - pinch.b0.x, by = b.y - pinch.b0.y;
        const dm = Math.abs(my - pinch.my), dd = Math.abs(d - pinch.d), da = Math.abs(dAng) * pinch.d / 2;
        const together = ay * by > 0 && Math.abs(ay) > Math.abs(ax) * 0.6 && Math.abs(by) > Math.abs(bx) * 0.6;
        if (dm + dd + da > 20) pinch.lock = (together && dm > dd * 0.8) || dm > (dd + da) * 0.7 ? 'tilt' : 'pinch';
        if (pinch.lock) { pinch.my = my; pinch.d = d; pinch.ang = ang; pinch.el = cam.el; pinch.dist = cam.dist; pinch.az = cam.az; }
      }
      if (pinch.lock === 'tilt') cam.el = Math.min(1.35, Math.max(0.2, pinch.el + (my - pinch.my) * 0.005));
      else if (pinch.lock === 'pinch') {
        cam.dist = Math.max(5, Math.min(60, pinch.dist * pinch.d / Math.max(20, d)));
        // a small twist while pinching is ignored; past it the turn follows smoothly
        const tw = 0.14; cam.az = pinch.az + (Math.abs(dAng) > tw ? dAng - Math.sign(dAng) * tw : 0);
      }
    }
  });
  canvas.addEventListener('pointerup', e => {
    const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    clearTimeout(lpT); if (lpDone) { lpDone = false; draw = null; return; }
    // a busy frame can hold the timer past the release: a long still press still counts
    if (was && pts.size === 0 && moved < 7 && performance.now() - downAt >= 480 && startXY && !scenic && longPress(startXY.x, startXY.y)) { draw = null; return; }
    if (draw && draw.on) { if (pts.size === 0) drawEnd(e.clientX, e.clientY); return; }
    draw = null;
    if (was && pts.size === 0 && moved < 7 && performance.now() - downAt < 600 && startXY && !scenic) tapScreen(startXY.x, startXY.y);
  });
  canvas.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = null; clearTimeout(lpT); lpDone = false; drawCancel(); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist = Math.max(5, Math.min(60, cam.dist * (1 + e.deltaY * 0.001))); }, { passive: false });
}
$('#rotL').addEventListener('click', () => { cam.az -= Math.PI / 3; });
$('#rotR').addEventListener('click', () => { cam.az += Math.PI / 3; });
$('#fitBtn').addEventListener('click', () => overview());
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hexAtScreen(sx, sy) {
  if (!terrain) return null;
  ndc.set(sx / window.innerWidth * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(terrain)[0]; if (!hit) return null;
  const h = toHex(hit.point.x, hit.point.z); return E.inB(h[0], h[1]) ? h : null;
}
// the ground point under the finger, [x, z]
function groundAt(sx, sy) {
  if (!terrain) return null;
  ndc.set(sx / window.innerWidth * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(terrain)[0]; return hit ? [hit.point.x, hit.point.z] : null;
}
// the hex side (0–5) a ground direction from a hex centre points through
function sideToward(q, r, x, z) {
  const [cx, cz] = hx(q, r); let best = 0, bd = -Infinity;
  for (let f = 0; f < 6; f++) { const [dx, dz] = hx(...E.DIRS[f]), d = ((x - cx) * dx + (z - cz) * dz) / Math.hypot(dx, dz); if (d > bd) { bd = d; best = f; } }
  return best;
}
// the hex a fraction t of the way along the straight line between two hexes (cube rounding)
function hexLerp(aq, ar, bq, br, t) {
  const x = aq + (bq - aq) * t + 1e-6, z = ar + (br - ar) * t + 2e-6, y = -x - z;
  let rx = Math.round(x), rz = Math.round(z); const ry = Math.round(y);
  const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (!(dy > dz)) rz = -rx - ry;
  return [rx, rz];
}
function tapScreen(sx, sy) {
  if (!terrain || mode === 'home' || mode === 'lobby') return;
  ndc.set(sx / window.innerWidth * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(terrain)[0]; if (!hit) return;
  const [q, r] = toHex(hit.point.x, hit.point.z);
  if (E.inB(q, r)) tapHex(q, r);
}

// ================= game model =================
let G = null, mode = 'home';
const online = { net: null, uid: null, unsubs: [], names: {}, sent: {}, lobby: null };
function getSubFor(g, t, seat) {
  if (g.kind === 'solo') return g.subs[t + ':' + seat] || null;
  const s = g.seats[seat], p = s && g.remote[s.uid], raw = p && p.subs && p.subs['r' + t];
  if (typeof raw !== 'string') return null;
  try { const o = JSON.parse(raw); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
const getSub = (t, seat) => getSubFor(G, t, seat);
// a bot plays its own orders unless orders were stored for it (the dev turn jump stores 'hold' for everyone)
const replayFor = g => E.replay(g.n, g.seed, (i, t) => !!g.seats[i].bot && !(g.subs && g.subs[t + ':' + i]), (t, s) => getSubFor(g, t, s), undefined, g.level);
function recompute() { G.res = replayFor(G); }
const cur = () => G.res.states[G.res.states.length - 1];
function colorOf(i) {
  if (!G || !G.seats || !G.seats[i]) return '#999';
  return G.seats[i].color;
}
function nameOf(i) { const s = G && G.seats[i]; if (!s) return '?'; if (i === G.me) return 'You'; if (s.bot) return s.name; return online.names[s.uid] || 'Commander ' + (i + 1); }
function hasSent(i, t) { const s = G.seats[i]; return !!getSub(t, i) || (G.kind === 'online' && !!s && (online.sent[s.uid] | 0) >= t); }
function unitName(u) { return u.seat === (G && G.me) ? `${captainOf(u.id)}'s ${E.UNITS[u.type].name}` : `${nameOf(u.seat)}'s ${E.UNITS[u.type].name}`; }
function plannedPlayer() {
  const p = E.clone(cur().players[G.me]);
  if (!p.elite) p.elite = { spear: null, bow: null, horse: null };
  if (!p.clan && G.plan.clan && E.CLANS[G.plan.clan]) p.clan = G.plan.clan;
  for (const ty of G.plan.forks || []) if (p.gold >= E.unlockCost(ty) && (E.canFork(p, ty) || E.canElite(p, ty))) { p.gold -= E.unlockCost(ty); E.grant(p, ty); }
  if (!p.relics) p.relics = {};
  for (const k of G.plan.relics || []) if (!p.relics[k] && p.gold >= E.RELICS[k].cost) { p.gold -= E.RELICS[k].cost; p.relics[k] = 1; }
  for (const id of G.plan.refill || []) { const u = cur().units.find(v => v.id === id); if (u) p.gold -= E.refillCost(u); }
  for (const ty of G.plan.buys) p.gold -= E.UNITS[ty].cost;
  return p;
}
function endOf(u) { const o = G.plan.orders[u.id]; return o && o.k === 'walk' && o.p.length ? o.p[o.p.length - 1] : [u.x, u.y]; }
function reachFor(u, limit, walls) { const st = cur(); const foeAt = (q, r) => st.units.some(o => o.seat !== u.seat && o.x === q && o.y === r); return E.dijkstra(E.mFor(curMap, u), u.x, u.y, limit, walls ? (q, r) => foeAt(q, r) || standsAt(u, q, r) : foeAt, foeAt); }
// a friend with no move planned stays where it is, so walks go round it
function staysPut(f) { const o = G.plan.orders[f.id]; return !o || o.k === 'hold' || (o.k === 'walk' && !(o.p && o.p.length)); }
function standsAt(u, q, r) { return cur().units.some(f => f.seat === u.seat && f.id !== u.id && f.x === q && f.y === r && staysPut(f)); }
// path round standing friends; if the goal is one of them or they wall it off, the reachable hex nearest the goal
function walkPath(u, q, r) {
  if (!E.pathTo(reachFor(u, 80), q, r)) return null;
  const d = reachFor(u, 80, true);
  if (!standsAt(u, q, r)) { const p = E.pathTo(d, q, r); if (p) return p; }
  const back = E.dijkstra(E.mFor(curMap, u), q, r, 80), far = (a, b) => { const v = back.dist[E.I(a, b)]; return v < 1e9 ? v : 500 + E.hd(a, b, q, r); };
  let best = null, bd = far(u.x, u.y), bc = 0;
  for (const [a, b] of E.CELLS) {
    const k = E.I(a, b); if (d.dist[k] >= 1e9 || (a === u.x && b === u.y) || standsAt(u, a, b)) continue;
    const dd = far(a, b); if (dd < bd || (dd === bd && best && d.dist[k] < bc)) { bd = dd; bc = d.dist[k]; best = [a, b]; }
  }
  if (best) return E.pathTo(d, best[0], best[1]);
  // right beside a friend that stays put: aim at its hex anyway (the march waits there; if it is told onto this hex they trade places)
  const one = E.hd(u.x, u.y, q, r) === 1 && E.stepOk(E.mFor(curMap, u), u.x, u.y, q, r);
  return one ? [[q, r]] : [];
}
// walks aimed at a friend's hex are re-planned whenever orders change, since where they end depends on that friend's own order
function repathFriends() {
  for (let pass = 0; pass < 2; pass++) for (const id in G.plan.orders) {
    const o = G.plan.orders[id], u = o && o.k === 'walk' && o.g && unitById(id); if (!u) continue;
    if (!cur().units.some(f => f.seat === u.seat && f.id !== u.id && f.x === o.g[0] && f.y === o.g[1])) continue;
    const pth = walkPath(u, o.g[0], o.g[1]); if (!pth) continue;
    const tr = E.trimPath(E.mFor(curMap, u), pth, E.moveOf(curMap, cur(), u)); if (tr.length) o.p = tr;
  }
}
function chasePreview(u, T) {
  const d = reachFor(u, 80), p = E.pathTo(d, T.x, T.y); if (!p) return [];
  const tr = E.trimPath(E.mFor(curMap, u), p, E.moveOf(curMap, cur(), u));
  if (E.isBow(u)) {
    const pp = plannedPlayer(); if (E.hd(u.x, u.y, T.x, T.y) <= E.rangeOf(curMap, u, u.x, u.y, pp)) return [];
    const out = []; for (const st of tr) { out.push(st); if (E.hd(st[0], st[1], T.x, T.y) <= E.rangeOf(curMap, u, st[0], st[1], pp)) break; } return out;
  }
  if (tr.length && tr[tr.length - 1][0] === T.x && tr[tr.length - 1][1] === T.y) tr.pop();
  return tr;
}
// the muster point carries over from last turn's orders while you still hold that hamlet; lose it and it's back to camp
function lastMuster(t) {
  const p = t > 1 && getSubFor(G, t - 1, G.me), i = p && Number.isInteger(p.musterAt) ? p.musterAt : -1;
  return i >= 0 && (cur().ham || [])[i] === G.me ? i : -1;
}
function freshPlan() {
  if (G) G.campCard = false;
  const t = cur().turn + 1, ex = G.kind === 'online' ? getSub(t, G.me) : null;
  G.plan = ex ? { clan: ex.clan || null, forks: [...(ex.forks || []), ...(ex.fork ? [ex.fork] : [])], buys: [...(ex.buys || [])], relics: [...(ex.relics || [])], refill: [...(ex.refill || [])], musterAt: Number.isInteger(ex.musterAt) ? ex.musterAt : -1, orders: E.clone(ex.orders || {}) } : { clan: null, forks: [], buys: [], relics: [], refill: [], musterAt: lastMuster(t), orders: {} };
  G.sel = null; G.mode = 'walk'; forecast = null;
}

// ---------- fog of war ----------
// Valley mist. Stacked translucent sheets rise from the river to the high glens in the main scene, so the painterly pass
// paints them too. Hills rise through them, the river and lowlands fill up. Where you can't see, the mist thickens
// into a bank; where your men can see, it thins to a light haze in the hollows.
const FOG_EXT = 14, FOG_RES = 128;
const fogData = new Uint8Array(FOG_RES * FOG_RES * 4);
const fogTex = new THREE.DataTexture(fogData, FOG_RES, FOG_RES, THREE.RGBAFormat);
fogTex.magFilter = THREE.LinearFilter; fogTex.minFilter = THREE.LinearFilter; fogTex.needsUpdate = true;
// tileable fbm noise baked once; two channels so the shader can warp one with the other
const NOISE_RES = 256, noiseData = new Uint8Array(NOISE_RES * NOISE_RES * 4);
{
  const lattice = (period, seed) => { const g = new Float32Array(period * period); const r = E.rng(seed); for (let k = 0; k < g.length; k++) g[k] = (r() % 1000) / 1000; return g; };
  const sample = (g, period, x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const at = (a, b) => g[((b % period + period) % period) * period + ((a % period + period) % period)]; return (at(x0, y0) * (1 - ux) + at(x0 + 1, y0) * ux) * (1 - uy) + (at(x0, y0 + 1) * (1 - ux) + at(x0 + 1, y0 + 1) * ux) * uy; };
  for (let ch = 0; ch < 2; ch++) {
    const octs = [4, 8, 16, 32].map((p2, o) => ({ p: p2, g: lattice(p2, 90 + ch * 10 + o), a: 0.5 / Math.pow(1.9, o) }));
    for (let y = 0; y < NOISE_RES; y++) for (let x = 0; x < NOISE_RES; x++) {
      let v = 0, tot = 0; for (const o of octs) { v += o.a * sample(o.g, o.p, x / NOISE_RES * o.p, y / NOISE_RES * o.p); tot += o.a; }
      noiseData[(y * NOISE_RES + x) * 4 + ch] = Math.round(v / tot * 255);
    }
  }
  for (let k = 0; k < NOISE_RES * NOISE_RES; k++) noiseData[k * 4 + 3] = 255;
}
const noiseTex = new THREE.DataTexture(noiseData, NOISE_RES, NOISE_RES, THREE.RGBAFormat);
noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearFilter; noiseTex.needsUpdate = true;
// baked flow field: mist slides downhill, gathers in the hollows, follows the burn and curls in eddies
const flowData = new Uint8Array(FOG_RES * FOG_RES * 4);
const flowTex = new THREE.DataTexture(flowData, FOG_RES, FOG_RES, THREE.RGBAFormat);
flowTex.magFilter = THREE.LinearFilter; flowTex.minFilter = THREE.LinearFilter;
function bakeFlow() {
  const cell = 2 * FOG_EXT / FOG_RES, e = cell;
  const pot = (x, z) => vnoise(x / 3.2, z / 3.2, 41);
  for (let j = 0; j < FOG_RES; j++) for (let i = 0; i < FOG_RES; i++) {
    const x = -FOG_EXT + (i + 0.5) * cell, z = -FOG_EXT + (j + 0.5) * cell;
    const gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e);
    // downhill pull, eddies from the curl of a noise potential, and a light westerly drift
    let fx = -gx * 2.2 + (pot(x, z + e) - pot(x, z - e)) / (2 * e) * 3.2 + 0.18;
    let fz = -gz * 2.2 - (pot(x + e, z) - pot(x - e, z)) / (2 * e) * 3.2 + 0.06;
    const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
    const k = (j * FOG_RES + i) * 4;
    flowData[k] = Math.round((fx * 0.5 + 0.5) * 255); flowData[k + 1] = Math.round((fz * 0.5 + 0.5) * 255); flowData[k + 2] = 0; flowData[k + 3] = 255;
  }
  flowTex.needsUpdate = true;
}
const fogUniforms = { mask: { value: fogTex }, noise: { value: noiseTex }, flow: { value: flowTex }, time: { value: 0 }, ext: { value: FOG_EXT }, col: { value: new THREE.Color('#f2f4f4') }, shade: { value: new THREE.Color('#9ea7ae') } };
// ---------- the day: each turn is an hour of light, from first grey to torchlight ----------
const DAY = [
  // t: turn index; sun colour, strength, elevation, bearing (90 east, 270 west); sky, ground, sky strength; water; mist; grade; saturation; frame
  { t: 0, sh: '#e9b49a', sz: '#8d90ae', sc: '#ff8f6a', si: 0.25, el: 4, az: 80, hs: '#7d86a8', hg: '#4a4038', hi: 0.5, w: 0.62, mc: '#c9cede', tint: [0.88, 0.9, 1.0], sat: 0.8, vig: '#d8d6d8' },
  { t: 1.5, sh: '#f8c48e', sz: '#aab3cc', sc: '#ffb36a', si: 0.95, el: 12, az: 95, hs: '#f0c8a0', hg: '#6a5040', hi: 0.58, w: 0.9, mc: '#f3e0cc', tint: [1.04, 0.98, 0.9], sat: 1.06, vig: '#f2e0c6' },
  { t: 4, sh: '#ece4d2', sz: '#9cb8d3', sc: '#fff1d8', si: 0.74, el: 42, az: 140, hs: '#fff4e0', hg: '#8a6a48', hi: 0.78, w: 1, mc: '#f2f4f4', tint: [1, 1, 1], sat: 1, vig: '#efe4cb' },
  { t: 8, sh: '#ebe6d8', sz: '#94b3d0', sc: '#fff1d8', si: 0.72, el: 55, az: 180, hs: '#fff4e0', hg: '#8a6a48', hi: 0.8, w: 1, mc: '#f2f4f4', tint: [1, 1, 1], sat: 1, vig: '#efe4cb' },
  { t: 11, sh: '#d6d6d2', sz: '#a6abb0', sc: '#e8e6de', si: 0.45, el: 38, az: 220, hs: '#d2d5d8', hg: '#776e62', hi: 0.95, w: 0.92, mc: '#e0e2e4', tint: [0.97, 0.98, 1.0], sat: 0.8, vig: '#e6e1d6' },
  { t: 13.5, sh: '#dad0c2', sz: '#a5a4a9', sc: '#eadcc6', si: 0.45, el: 24, az: 240, hs: '#cbcacb', hg: '#6c6156', hi: 0.88, w: 0.88, mc: '#d9d9da', tint: [0.97, 0.96, 0.97], sat: 0.8, vig: '#e0d9cc' },
  { t: 15, sh: '#f2a26c', sz: '#8e86a5', sc: '#ff8a48', si: 1.0, el: 9, az: 265, hs: '#e8a888', hg: '#5a4038', hi: 0.55, w: 0.85, mc: '#f0c8b0', tint: [1.06, 0.95, 0.88], sat: 1.1, vig: '#efcfb2' },
  { t: 17, sh: '#bf7b6a', sz: '#4f4b6b', sc: '#e0603a', si: 0.5, el: 2, az: 276, hs: '#9a7a9a', hg: '#3a3038', hi: 0.42, w: 0.6, mc: '#b8a8b8', tint: [0.95, 0.88, 0.95], sat: 0.9, vig: '#b9a8ae' },
  { t: 18, sh: '#59617f', sz: '#252a3f', sc: '#9fb4e0', si: 0.2, el: 38, az: 200, hs: '#4a5680', hg: '#1e1e28', hi: 0.32, w: 0.42, mc: '#7a84a0', tint: [0.84, 0.88, 1.0], sat: 0.88, vig: '#59607a' }
];
DAY.forEach(k => { ['sc', 'hs', 'hg', 'mc', 'vig', 'sh', 'sz'].forEach(f => { k[f] = new THREE.Color(k[f]); }); });
let dayT = -1;
// the sky: a watercolour wash painted into the scene (so it gets the same brushwork, and the horizon is inked where the land meets it),
// with loose pen outlines round the clouds; it follows the day and fades back to bare paper higher up
const skyU = { skyH: { value: new THREE.Color('#ebe6d8') }, skyZ: { value: new THREE.Color('#a1b7cb') }, sunC: { value: new THREE.Color('#fff1d8') }, paperC: { value: PAPER.clone() }, inkC: { value: new THREE.Color('#5a4630') }, time: { value: 0 }, landE: { value: 0 }, cover: { value: 0 } };
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, fog: false, depthWrite: true,
  extensions: { derivatives: true },
  vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `
    precision highp float;
    uniform vec3 skyH, skyZ, sunC, paperC, inkC; uniform float time, landE, cover; varying vec3 wp;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n2(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
    void main(){
      vec3 d = normalize(wp - cameraPosition);
      // measured from where the island ends, both up and down: the map floats in open sky with clouds above and below it
      float e = abs(d.y - landE), az = atan(d.x, d.z);
      vec3 c = mix(skyH, skyZ, smoothstep(-0.02, 0.42, e));
      // long brushy cloud banks, stretched along the horizon and drifting slowly
      vec2 p = vec2(az * 2.6 + time * 0.004, e * 13.0);
      float n = fbm(p + vec2(fbm(p * 0.6 + 7.3) * 0.9, 0.0));
      float band = smoothstep(-0.01, 0.07, e) * (1.0 - smoothstep(0.3, 0.55, e));
      float cv = cover * step(landE, d.y);
      float cl = smoothstep(0.45 - 0.32 * cv, 0.6 - 0.3 * cv, n) * mix(band, smoothstep(-0.01, 0.07, e) * (1.0 - smoothstep(0.55, 0.9, e)), cv);
      vec3 lit = mix(mix(mix(skyH, vec3(1.0), 0.5), sunC, 0.3), mix(c, skyZ, 0.4) * 0.92, cv * 0.6), shade = mix(c, skyZ, 0.65) * (0.86 - 0.14 * cv);
      c = mix(c, mix(shade, lit, smoothstep(0.52, 0.72, n)), cl);
      // pen outlines round the cloud banks, broken like a quick sketch
      // only the undersides, the way you'd sketch them
      float ln = abs(n - 0.47) / max(fwidth(n), 1e-4);
      float stroke = (1.0 - smoothstep(0.3, 1.0, ln)) * step(0.0, dFdy(n)) * smoothstep(0.35, 0.55, n2(vec2(az * 30.0, e * 24.0))) * band;
      c = mix(c, inkC, stroke * 0.7);
      // the wash gives out higher up and leaves the paper bare
      c = mix(c, paperC, smoothstep(0.2 + 0.4 * cv, 0.62 + 0.3 * cv, e));
      gl_FragColor = vec4(c, 1.0);
    }`
}));
skyDome.renderOrder = -10; skyDome.frustumCulled = false; scene.add(skyDome);
const dayC = new THREE.Color(), dayV = new THREE.Vector3();
function dayAt(t) { let i = 0; while (i < DAY.length - 2 && t > DAY[i + 1].t) i++; const a = DAY[i], b = DAY[i + 1], f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))); return [a, b, f * f * (3 - 2 * f)]; }
// torches: a flame sprite, and a sphere of warm light round it (drawn by the torchlight pass, see torchPassMat)
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,200,120,1)'); gr.addColorStop(0.35, 'rgba(255,150,60,0.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const flameMat = new THREE.SpriteMaterial({ map: glowTex, color: '#ffd38a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const coreMat = new THREE.SpriteMaterial({ map: glowTex, color: '#ffd080', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); // depth-tested: no fire showing through walls, hills or mist
const torchG = new THREE.Group(); scene.add(torchG);
const flames = [], cores = [];
// (no scene point lights any more: every lit material paid for them all day; the torchlight pass lights the night instead)
function torch(i, x, y, z, fs, ps, n, now, core = true) { // returns the flicker, so the light can follow the flame
  if (!flames[i]) { flames[i] = new THREE.Sprite(flameMat); cores[i] = new THREE.Sprite(coreMat); flames[i].renderOrder = 20; cores[i].renderOrder = 21; torchG.add(flames[i], cores[i]); }
  const fl = 0.85 + 0.15 * Math.sin(now / 90 + i * 1.7) * Math.sin(now / 37 + i);
  flames[i].visible = true; cores[i].visible = core; flames[i].position.set(x, y, z); flames[i].scale.setScalar(fs * 1.5 * fl * n); cores[i].position.set(x, y, z); cores[i].scale.setScalar(fs * 0.45 * fl * n);
  return fl;
}
// one sphere of torchlight: centre and radius, for the torchlight pass
function torchSphere(x, y, z, R, fl) { const u = torchU.uN; if (u.value >= TORCH_N) return; torchU.uT.value[u.value++].set(x, y, z, R * (0.94 + 0.06 * fl)); }
// drizzle through the grey afternoon, clearing for the sunset: fine slanted streaks, drawn over the painting so they stay crisp
const DROPS = 1400, rainPos = new Float32Array(DROPS * 12), rainSeed = new Float32Array(DROPS * 3);
for (let i = 0; i < DROPS; i++) { rainSeed[i * 3] = Math.random(); rainSeed[i * 3 + 1] = Math.random(); rainSeed[i * 3 + 2] = Math.random(); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
rainGeo.setIndex(Array.from({ length: DROPS }, (_, i) => [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3]).flat());
const rain = new THREE.Mesh(rainGeo, new THREE.MeshBasicMaterial({ color: '#9aa6b6', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
rain.frustumCulled = false; rain.layers.enable(1); uiScene.add(rain);
const rainRight = new THREE.Vector3();
function rainTick(now, amt) {
  rain.visible = amt > 0.01; if (!rain.visible) return;
  rain.material.opacity = 0.36 * amt;
  rainRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const t = now / 1000, ext = 2 + cam.dist * 0.28, hgt = 5, fall = 6, wx = 0.9, wz = 0.35, hw = 0.004 + cam.dist * 0.0006;
  for (let i = 0; i < DROPS; i++) {
    const a = rainSeed[i * 3], b = rainSeed[i * 3 + 1], c = rainSeed[i * 3 + 2];
    const h = hgt - ((t * fall * (0.85 + c * 0.3) + c * hgt) % hgt), x = cam.tx + (a - 0.5) * 2 * ext + (hgt - h) * wx * 0.12, z = cam.tz + (b - 0.5) * 2 * ext + (hgt - h) * wz * 0.12;
    const y = H(x, z) + h, len = 0.24 + c * 0.14, x2 = x - wx * len * 0.3, y2 = y + len, z2 = z - wz * len * 0.3, rx = rainRight.x * hw, ry = rainRight.y * hw, rz = rainRight.z * hw, k = i * 12;
    rainPos[k] = x - rx; rainPos[k + 1] = y - ry; rainPos[k + 2] = z - rz; rainPos[k + 3] = x + rx; rainPos[k + 4] = y + ry; rainPos[k + 5] = z + rz;
    rainPos[k + 6] = x2 - rx; rainPos[k + 7] = y2 - ry; rainPos[k + 8] = z2 - rz; rainPos[k + 9] = x2 + rx; rainPos[k + 10] = y2 + ry; rainPos[k + 11] = z2 + rz;
  }
  rainGeo.attributes.position.needsUpdate = true;
}
// leaves torn off by the wind, tumbling through the drizzle
const LEAVES = 90, leafSeed = Array.from({ length: LEAVES }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.045, 0.026, 0, 0, 0, 0, 0.04, -0.026, 0, 0], 3)); leafGeo.setIndex([0, 1, 2, 0, 2, 3]); leafGeo.computeVertexNormals();
// painted with the scene and lit by it, so they sit in the picture rather than on it
const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: 0 }), LEAVES);
leaves.frustumCulled = false; scene.add(leaves);
{ const c = new THREE.Color(); leafSeed.forEach((s2, i) => leaves.setColorAt(i, c.set(['#c98a3a', '#b8642c', '#9e3f24', '#d6a447', '#8e5b31'][i % 5]))); }
const lQ = new THREE.Quaternion(), lE = new THREE.Euler(), lP = new THREE.Vector3(), lS = new THREE.Vector3();
function leafTick(now, amt) {
  leaves.visible = amt > 0.01; if (!leaves.visible) return;
  leaves.material.opacity = Math.min(1, amt * 1.2);
  const t = now / 1000, ext = 2 + cam.dist * 0.28, sc = 1.2 + cam.dist * 0.07;
  leafSeed.forEach(([a, b, c, d], i) => {
    // carried on a westerly gust, fluttering and sinking, looping round the view
    const run = (t * (0.5 + c * 0.5) + a * 40) % 20, x = cam.tx - ext + ((a * 2 * ext + run * 1.1) % (2 * ext)), z = cam.tz + (b - 0.5) * 2 * ext + Math.sin(t * 0.7 + d * 9) * 0.6 + run * 0.15;
    const y = H(x, z) + 0.25 + (1 - (run % 5) / 5) * (1.2 + c) + Math.sin(t * 3 + d * 20) * 0.08;
    lE.set(t * (2 + c * 3) + d * 6, t * (1.3 + d) + a * 6, t * (2.5 + b * 2)); lQ.setFromEuler(lE);
    leaves.setMatrixAt(i, mA.compose(lP.set(x, y, z), lQ, lS.set(sc, sc, sc)));
  });
  leaves.instanceMatrix.needsUpdate = true;
}
function dayTick(now, dt) {
  const st = G && G.res ? cur() : null, target = globalThis.RF_DAYT != null ? +globalThis.RF_DAYT : st ? Math.min(19, 0.75 + st.turn * 17.75 / Math.max(1, E.MAXTURNS - 2)) : 5;
  if (dayT < 0 || Math.abs(target - dayT) > 3) dayT = target; else dayT += (target - dayT) * Math.min(1, dt * 0.8);
  const [a, b, f] = dayAt(dayT), mix = (x, y) => x + (y - x) * f;
  sun.color.copy(a.sc).lerp(b.sc, f); sun.intensity = mix(a.si, b.si);
  const el = mix(a.el, b.el) * Math.PI / 180, az = mix(a.az, b.az) * Math.PI / 180;
  sun.position.set(Math.sin(az) * Math.cos(el) * 30, Math.max(0.6, Math.sin(el) * 30), -Math.cos(az) * Math.cos(el) * 30);
  hemi.color.copy(a.hs).lerp(b.hs, f); hemi.groundColor.copy(a.hg).lerp(b.hg, f); hemi.intensity = mix(a.hi, b.hi);
  const w = mix(a.w, b.w); { const lo = sstep(5, 35, mix(a.el, b.el)), day = 1 - sstep(17, 17.6, dayT), k = 1 - day * (1 - (0.58 + 0.42 * lo)), wm = day * 0.4 * (1 - lo), sc = sun.color;
    waterU.light.value.set(w * k * (1 - wm + wm * sc.r), w * k * (1 - wm + wm * sc.g), w * k * (1 - wm + wm * sc.b) * (dayT > 16.5 ? 1.15 : 1)); }
  fogUniforms.col.value.copy(a.mc).lerp(b.mc, f); fogUniforms.shade.value.copy(fogUniforms.col.value).multiplyScalar(0.66);
  postMat.uniforms.tint.value.set(mix(a.tint[0], b.tint[0]), mix(a.tint[1], b.tint[1]), mix(a.tint[2], b.tint[2]));
  postMat.uniforms.sat.value = mix(a.sat, b.sat); postMat.uniforms.vig.value.copy(a.vig).lerp(b.vig, f);
  skyU.skyH.value.copy(a.sh).lerp(b.sh, f); skyU.skyZ.value.copy(a.sz).lerp(b.sz, f); skyU.sunC.value.copy(sun.color); skyU.time.value = now / 1000;
  scene.fog.color.copy(skyU.skyH.value);
  // how dark is it: the ink turns to chalk below this
  const lightNow = hemi.intensity + sun.intensity * Math.max(0, Math.sin(el)), was = inkDark;
  const want = lightNow < 0.84 ? 1 : 0;
  if (Math.abs(want - inkDark) > 0.05 || (want !== inkDark && (want === 0 || want === 1))) { inkDark = want; if (G && mode === 'plan') { try { updateOverlays(); } catch (e) {} } }
  arrowMesh.material.color.copy(inkOf('#2b2116')); skyU.inkC.value.copy(inkOf('#4a3a28'));
  if (gridLines) { gridLines.material.color.copy(inkOf('#5a4630')); gridLines.material.opacity = 0.22 + inkDark * 0.08; }
  const wet = sstep(11.0, 11.6, dayT) * (1 - sstep(13.5, 14.1, dayT)); rainTick(now, wet); leafTick(now, wet);
  // the water sees the same sky
  waterU.skyH.value.copy(skyU.skyH.value); waterU.skyZ.value.copy(skyU.skyZ.value); waterU.sunC.value.copy(sun.color); waterU.sunDir.value.copy(sun.position).normalize(); waterU.wet.value = wet; waterU.wstyle.value = +(globalThis.RF_WSTYLE ?? 2);
  // torches from dusk on
  // each torch is a flame plus a sphere of light: towers and camps light a wide circle from their braziers, and every
  // battalion carries one, its light centred at chest height over the men so it lights them and the ground they stand on
  const n = Math.min(1, Math.max(0, (dayT - 16.6) / 1.2)); let i = 0;
  torchU.uN.value = 0; postMat.uniforms.tOn.value = n;
  if (n > 0 && curMap) {
    // only fires you can see: towers and camps in hexes your men can see (cached per state, it's not cheap)
    if (st && dayTick.visSt !== st) { dayTick.visSt = st; dayTick.vis = visFor(st.units); }
    const vis = st ? dayTick.vis : null, seenHex = (q, r) => !vis || vis.cells.has(E.I(q, r));
    // tower: the fire burns in the brazier on the parapet; its light is centred on the tower's axis at parapet height,
    // so the whole crown of the tower glows evenly and the light spills down round the foot
    curMap.objs.forEach(([q, r], k) => { if ((!k && curMap.t[E.I(q, r)] === E.BRIDGE) || !seenHex(q, r)) return; const [x0, z0] = hx(q, r), [ox, oz] = siteOff.get(q + ',' + r) || [0, 0], x = x0 + ox, z = z0 + oz, y = H(x, z), fl = torch(i++, x, y + 1.11, z + 0.24, 0.2, 0, n, now); torchSphere(x, y + 1.15, z, 2.6, fl); });
    // camp: the fire burns low on the ground in front of the tent (setupCamps puts the tent 1.9 out from the camp hex),
    // not over the hex centre, where it hung among whichever battalion stood in camp (usually the horse) like one big torch
    if (st) st.players.forEach(p => { const [cq, cr] = E.CAMPS[p.camp]; if (!seenHex(cq, cr)) return; const [wx, wz] = hx(cq, cr), len = Math.hypot(wx, wz) || 1, x = wx + wx / len * 1.25, z = wz + wz / len * 1.25, y = H(x, z) + 0.16, fl = torch(i++, x, y, z, 0.24, 0, n, now); torchSphere(x, y + 0.1, z, 2.4, fl); });
    // battalions: a few small torches held up among the men (no bright core), and one soft sphere of light over them all
    visList.forEach(v => {
      if (v.rout || v.scale < 0.3) return;
      const f = formation(v.type), cav = E.UNITS[v.type].cav, ca = Math.cos(v.ang || 0), sa = Math.sin(v.ang || 0), hy = (cav ? HEADY.cav : HEADY.foot) * v.scale + 0.05, lx = v.lx || 0, lz = v.lz || 0;
      // torches are carried by men still standing (drawArmies draws the first `alive` places of the formation),
      // so a thinned battalion never has a torch hanging over an empty place
      const alive = Math.max(1, Math.min(f.length, Math.round(v.str)));
      let fl = 1;
      [...new Set([0, Math.floor(alive / 2), alive - 1])].forEach(j => {
        const [ox, oz] = f[j], x = v.wx + ox * ca + oz * sa + lx, z = v.wz - ox * sa + oz * ca + lz;
        fl = torch(i++, x, unitH(x, z) + hy, z, 0.07 * v.scale, 0, n, now, false);
      });
      // the light sits at chest height: a rider's chest is higher than a man on foot's
      torchSphere(v.wx + lx, unitH(v.wx, v.wz) + (cav ? 0.28 + RY * 1.35 : 0.28), v.wz + lz, 1.55 * v.scale, fl);
    });
  }
  for (let k = i; k < flames.length; k++) flames[k].visible = cores[k].visible = false;
}
const fogLayers = [];
const FOG_LAYERS = 7;
for (let k = 0; k < FOG_LAYERS; k++) {
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ layer: { value: k } }, fogUniforms),
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      precision highp float; precision highp sampler2D;
      uniform sampler2D mask, noise, flow; uniform float time, ext, layer; uniform vec3 col, shade; varying vec3 wp;
      // the mist pattern is carried along the baked flow (two offset phases so it never resets visibly)
      // and warped by itself, which makes it curl and writhe
      float mist(vec2 p, vec2 f, float ph){
        vec2 q = p - f * ph * 0.32;
        vec2 w = texture2D(noise, q * 1.3 + vec2(time * 0.017, -time * 0.013)).rg - 0.5;
        vec2 w2 = texture2D(noise, q * 2.6 - w * 0.5 + vec2(-time * 0.023, time * 0.019)).rg - 0.5;
        return texture2D(noise, q + w * 0.85 + w2 * 0.3 + layer * 0.173).r;
      }
      void main(){
        vec2 uv = wp.xz / (2.0 * ext) + 0.5;
        float hidden = texture2D(mask, uv).r;
        vec2 f = (texture2D(flow, uv).rg - 0.5) * 2.0;
        float t = time * 0.3 + layer * 0.13;
        float p0 = fract(t), p1 = fract(t + 0.5);
        vec2 p = wp.xz * 0.1;
        float n = mix(mist(p, f, p0), mist(p + 0.37, f, p1), abs(p0 - 0.5) * 2.0);
        float edge = smoothstep(ext, ext * 0.8, length(wp.xz));
        float dens = mix(0.04, 1.0, hidden) * edge;
        float body = smoothstep(0.38 - hidden * 0.14, 0.56, n);
        // upper sheets are thin so the high ground reads through a veil while the hollows stay thick
        float a = dens * body * mix(1.0, 0.26, pow(layer / 6.0, 0.8));
        vec3 c = mix(shade, col, smoothstep(0.45, 0.72, n));
        gl_FragColor = vec4(c, clamp(a * 0.55, 0.0, 0.62));
      }`,
    transparent: true, depthWrite: false
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(FOG_EXT * 2, FOG_EXT * 2, 1, 1).rotateX(-Math.PI / 2), mat);
  plane.position.y = -0.26 + k * 0.45; plane.renderOrder = 5 + k; plane.frustumCulled = false;
  plane.visible = false; scene.add(plane); fogLayers.push(plane);
}
// mist: one continuous ground haze measured along each view ray (no stacked sheets to slice the hills),
// carried along the baked flow so it swirls with the land. Drawn at a third of the frame size to stay cheap.
const fogRT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const fogPassMat = new THREE.ShaderMaterial({
  uniforms: { tDepth: { value: rt.depthTexture }, fMask: fogUniforms.mask, fNoise: fogUniforms.noise, fFlow: fogUniforms.flow, fTime: fogUniforms.time, fExt: fogUniforms.ext, fCol: fogUniforms.col, fShade: fogUniforms.shade, invProj: { value: new THREE.Matrix4() }, invView: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    precision highp float; precision highp sampler2D;
    uniform sampler2D tDepth, fMask, fNoise, fFlow; uniform mat4 invProj, invView; uniform vec3 camPos, fCol, fShade; uniform float fTime, fExt;
    varying vec2 vUv;
    float fmist(vec2 p, vec2 f, float ph, float lay){
      vec2 q = p - f * ph * 0.35;
      vec2 w = texture2D(fNoise, q * 1.3 + vec2(fTime * 0.006, -fTime * 0.005)).rg - 0.5;
      return texture2D(fNoise, q + w * 0.85 + lay * 0.173).r;
    }
    // the pattern creeps along the land's flow over ~30s per cycle; two staggered phases are blended so that
    // the swirl keeps its contrast through the hand-over (no breathing or pulsing)
    float fbank(vec2 p, vec2 f, float lay){
      float t = fTime * 0.033, p0 = fract(t), p1 = fract(t + 0.5);
      float w1 = abs(p0 - 0.5) * 2.0, w0 = 1.0 - w1;
      float a = fmist(p, f, p0, lay) - 0.5, b = fmist(p + 0.37, f, p1, lay) - 0.5;
      return 0.5 + (a * w0 + b * w1) / sqrt(w0 * w0 + w1 * w1);
    }
    vec4 fogAt(vec2 uv, float raw){
      vec4 vp = invProj * vec4(uv * 2.0 - 1.0, raw * 2.0 - 1.0, 1.0); vp /= vp.w;
      vec3 C = camPos, P = (invView * vp).xyz;
      if (raw > 0.99999) P = C + normalize(P - C) * 80.0;
      vec3 dir = P - C; float L = length(dir);
      const float top = 2.4, bot = -0.35;
      float t0 = 0.0, t1 = 1.0;
      if (abs(dir.y) > 1e-4) { float ta = (top - C.y) / dir.y, tb = (bot - C.y) / dir.y; t0 = max(0.0, min(ta, tb)); t1 = min(1.0, max(ta, tb)); }
      if (t1 <= t0) return vec4(0.0);
      float T = 1.0, segL = L * (t1 - t0) / 7.0;
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 7; i++) {
        vec3 X = C + dir * mix(t0, t1, (float(i) + 0.5) / 7.0);
        vec2 muv = X.xz / (2.0 * fExt) + 0.5;
        float hidden = texture2D(fMask, muv).r;
        vec2 f = (texture2D(fFlow, muv).rg - 0.5) * 2.0;
        float n = fbank(X.xz * 0.06, f, (X.y - bot) * 0.5);
        // mist lies in banks: it fills the low ground up to a lumpy, billowing top and the ridges stand out of it.
        // Unseen ground gets a deep bank, seen ground only a thin skin in the hollows.
        float topL = bot + mix(0.25, 1.55, hidden) * (0.25 + 1.0 * n);
        float inBank = smoothstep(-0.15, 0.45, topL - X.y);
        float dens = inBank * mix(0.1, 1.0, hidden) * (0.3 + 0.7 * n) * smoothstep(fExt, fExt * 0.8, length(X.xz));
        float a = 1.0 - exp(-dens * min(segL, 1.0) * 0.4);
        // lit on top, grey underneath
        vec3 c = mix(fShade, fCol, clamp(0.3 + (X.y - bot) / max(0.3, topL - bot) * 0.75, 0.0, 1.0));
        acc += T * a * c; T *= 1.0 - a;
      }
      float A = min(0.94, (1.0 - T) * 2.0);
      return vec4(acc * (A / max(1e-4, 1.0 - T)), A);
    }
    void main(){ gl_FragColor = fogAt(vUv, texture2D(tDepth, vUv).x); }`,
  depthTest: false, depthWrite: false
});
const fogPassScene = new THREE.Scene(); fogPassScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fogPassMat));
Object.assign(postMat.uniforms, { tFog: { value: fogRT.texture }, fOn: { value: 1 }, zoomK: { value: 1 } });
// torchlight: every torch is a warm sphere of light. A screen pass rebuilds each pixel's world position from the depth buffer
// and adds up how far inside each sphere it sits, so whatever is in there is lit (the men, the ground uphill or down, trees,
// walls), plus a faint glow where the view passes through a sphere. Fixed cost at the mist's low resolution, instead of a
// scene light per torch in every material. Spheres are filled in by dayTick (torchSphere).
const TORCH_N = 48, torchU = { uT: { value: Array.from({ length: TORCH_N }, () => new THREE.Vector4()) }, uN: { value: 0 } };
const torchRT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const torchPassMat = new THREE.ShaderMaterial({
  uniforms: { tDepth: { value: rt.depthTexture }, invProj: fogPassMat.uniforms.invProj, invView: fogPassMat.uniforms.invView, camPos: fogPassMat.uniforms.camPos, uT: torchU.uT, uN: torchU.uN },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    precision highp float; precision highp sampler2D;
    uniform sampler2D tDepth; uniform mat4 invProj, invView; uniform vec3 camPos; uniform vec4 uT[${TORCH_N}]; uniform int uN;
    varying vec2 vUv;
    void main(){
      float raw = texture2D(tDepth, vUv).x;
      vec4 vp = invProj * vec4(vUv * 2.0 - 1.0, raw * 2.0 - 1.0, 1.0); vp /= vp.w;
      vec3 P = (invView * vp).xyz, rd = P - camPos; float len = length(rd); rd /= len;
      float bg = step(0.99999, raw), L = 0.0, G = 0.0;
      for (int i = 0; i < ${TORCH_N}; i++) {
        if (i >= uN) break;
        vec4 t = uT[i];
        // a broad, even pool that fills the hex and fades at the rim, not a hot spot at the centre
        float f = 1.0 - smoothstep(t.w * 0.3, t.w, distance(P, t.xyz)); L += f * (1.0 - bg);
        float s = clamp(dot(t.xyz - camPos, rd), 0.0, bg > 0.5 ? 1e4 : len), g = clamp(1.0 - distance(camPos + rd * s, t.xyz) / (t.w * 0.6), 0.0, 1.0);
        G += g * g * g;
      }
      gl_FragColor = vec4(min(1.0, L * 0.7), min(1.0, G), 0.0, 1.0);
    }`,
  depthTest: false, depthWrite: false
});
const torchPassScene = new THREE.Scene(); torchPassScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), torchPassMat));
Object.assign(postMat.uniforms, { tTorch: { value: torchRT.texture }, tOn: { value: 0 } });
sizeFogRT = () => { const r = postMat.uniforms.res.value, fd = SET.sharp ? 2 : 3; fogRT.setSize(Math.max(4, Math.round(r.x / fd)), Math.max(4, Math.round(r.y / fd))); torchRT.setSize(Math.max(4, Math.round(r.x / fd)), Math.max(4, Math.round(r.y / fd))); };
sizeFogRT();
let fogKey = '';
function setFog(vis) {
  if (window.RF_NOFOG) vis = null;
  const key = vis ? [...vis.cells].length + ':' + [...vis.cells].slice(0, 40).join(',') : 'none';
  if (key === fogKey) return; fogKey = key;
  const raw = new Float32Array(FOG_RES * FOG_RES);
  for (let j = 0; j < FOG_RES; j++) for (let i = 0; i < FOG_RES; i++) {
    const x = (i + 0.5) / FOG_RES * 2 * FOG_EXT - FOG_EXT, z = (j + 0.5) / FOG_RES * 2 * FOG_EXT - FOG_EXT;
    const [q, r] = toHex(x, z);
    raw[j * FOG_RES + i] = vis && E.inB(q, r) && !vis.cells.has(E.I(q, r)) ? 1 : vis && !E.inB(q, r) ? 0.7 : 0;
  }
  const tmp = new Float32Array(raw.length), RAD = 5;
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < FOG_RES; j++) for (let i = 0; i < FOG_RES; i++) { let s2 = 0, c = 0; for (let k = -RAD; k <= RAD; k++) { const ii = i + k; if (ii >= 0 && ii < FOG_RES) { s2 += raw[j * FOG_RES + ii]; c++; } } tmp[j * FOG_RES + i] = s2 / c; }
    for (let j = 0; j < FOG_RES; j++) for (let i = 0; i < FOG_RES; i++) { let s2 = 0, c = 0; for (let k = -RAD; k <= RAD; k++) { const jj = j + k; if (jj >= 0 && jj < FOG_RES) { s2 += tmp[jj * FOG_RES + i]; c++; } } raw[j * FOG_RES + i] = s2 / c; }
  }
  for (let k = 0; k < raw.length; k++) { const v = Math.round(Math.min(1, raw[k]) * 255); fogData[k * 4] = v; fogData[k * 4 + 1] = v; fogData[k * 4 + 2] = v; fogData[k * 4 + 3] = 255; }
  fogTex.needsUpdate = true;
}
const seatOfId = id => +(/^u(\d+)_/.exec(id) || [0, -1])[1];
function visFor(units) {
  if (!G || G.demo || G.me < 0 || mode === 'over') return null;
  const st = cur(), p = st.players[G.me]; if (!p) return null;
  return E.visibility(curMap, units, G.me, E.CAMPS[p.camp], st.obj, p.relics);
}
const seenNow = (vis, id) => !vis || vis.seen.has(id);
// where each hidden enemy was last seen, from the history of states
function lastSeenGhosts() {
  const st = cur(), out = [];
  if (!G || G.me < 0 || mode !== 'plan') return out;
  const vis = visFor(st.units);
  const hidden = st.units.filter(u => u.seat !== G.me && !vis.seen.has(u.id));
  if (!hidden.length) return out;
  const camp = E.CAMPS[st.players[G.me].camp], sts = G.res.states;
  for (const u of hidden) {
    for (let i = sts.length - 2; i >= Math.max(0, sts.length - 8); i--) {
      const v = sts[i].units.find(x => x.id === u.id); if (!v) break;
      if (E.visibility(curMap, sts[i].units, G.me, camp, sts[i].obj, sts[i].players[G.me].relics).seen.has(u.id)) { out.push({ id: u.id, seat: u.seat, type: u.type, x: v.x, y: v.y, ago: sts.length - 1 - i }); break; }
    }
  }
  return out;
}
function stateFrame(st) { return { units: st.units.map(u => ({ id: u.id, seat: u.seat, type: u.type, x: u.x, y: u.y, str: u.str, f: u.f, mor: u.mor == null ? E.morMax(cur(), u) : Math.round(u.mor), rout: !!u.rout, xp: u.xp || 0, k: 'hold' })), obj: st.obj }; }
function toVis(u, extra) { const [x, z] = hx(u.x, u.y); return Object.assign({ id: u.id, seat: u.seat, type: u.type, wx: x, wz: z, ang: dirAng(u.f), str: u.str, mor: u.mor, rout: u.rout, xp: u.xp || 0, scale: 1 }, extra || {}); }
let ghosts = [], scars = [];
function showStatic(fr) {
  const vis = visFor(fr.units);
  visList = fr.units.filter(u => seenNow(vis, u.id)).map(u => toVis(u));
  ghosts = lastSeenGhosts(); setFog(vis);
  dirty = true; syncLabels(); syncMarks();
}
// little ink marks for last-seen enemies and where battalions broke last turn
const marksEl = document.createElement('div'); marksEl.style.cssText = 'position:fixed;inset:0;pointer-events:none'; labelsEl.appendChild(marksEl);
function syncMarks() {
  if (mode !== 'plan') { marksEl.innerHTML = ''; return; }
  marksEl.innerHTML = ghosts.map(g => `<div class="mk ghost" data-q="${g.x}" data-r="${g.y}" style="--c:${esc(colorOf(g.seat))}">${svgI(g.type)}<span>seen ${g.ago} turn${g.ago > 1 ? 's' : ''} ago</span></div>`).join('')
    + scars.map(s => `<div class="mk scar" data-q="${s.x}" data-r="${s.y}" title="${esc(s.text)}">✕</div>`).join('');
}
function placeMarks() {
  const w = window.innerWidth, h = window.innerHeight;
  for (const el of marksEl.children) {
    const q = +el.dataset.q, r = +el.dataset.r, [x, z] = hx(q, r);
    pv.set(x, hexY(q, r) + 0.2, z).project(camera);
    el.style.transform = `translate(${((pv.x + 1) / 2 * w).toFixed(1)}px,${((1 - pv.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`;
  }
}

// ---------- playback: the turn is cut into readable beats ----------
let anim = null, speed = 1, dirty = true, aclock = 0, follow = store.get('rf_follow', true), camSave = null;
const STEPS = [['start', 'raven', 'Ravens'], ['move', 'march', 'March'], ['volley', 'volley', 'Volleys'], ['clash', 'clash', 'Clash'], ['score', 'flag', 'Tally']];
speed = store.get('rf_speed', 1);
const MODTXT = { attack: 'attacking +15%', charge: 'charge +50%', braced: 'charge broken on braced spears −50%', brace: 'braced against the charge +50%', flank: 'into the flank +50%', rear: 'into the rear +100%', routing: 'cutting down fleeing men +100%', gang: 'ganged up +25%', disengage: 'free hit as they pull back', arms: 'smithy arms +20%', antihorse: 'spears vs horse', spearwall: 'spear wall blunts horse', horsearch: 'horse vs archers ×2', pipes: 'war pipes +10%', veteran: 'veterans +20%', wavering: 'wavering −25%', terrain: 'good ground for the defender', hold: 'defender holding +20%', armour: 'smithy armour +20%' };
const KEYMODS = ['charge', 'braced', 'brace', 'flank', 'rear', 'routing', 'gang', 'antihorse', 'spearwall', 'horsearch', 'wavering', 'hold', 'terrain'];
const mineId = id => G && G.me >= 0 && seatOfId(id) === G.me;
function mergeFrame(A, B, ids, keepMorale) {
  const bm = new Map(B.units.map(u => [u.id, u]));
  const units = [];
  for (const u of A.units) {
    if (!ids.has(u.id)) { units.push(u); continue; }
    const b = bm.get(u.id); if (!b) continue;
    units.push(keepMorale ? Object.assign({}, b, { mor: u.mor, rout: u.rout }) : b);
  }
  return { units, obj: B.obj || A.obj };
}
function clusters(pairs) {
  const parent = {}; const f = x => parent[x] === x ? x : (parent[x] = f(parent[x]));
  pairs.forEach(([a, b]) => { parent[a] = parent[a] || a; parent[b] = parent[b] || b; parent[f(a)] = f(b); });
  const groups = {}; pairs.forEach((p, i) => { const k = f(p[0]); (groups[k] = groups[k] || []).push(i); });
  return Object.values(groups);
}
function buildSteps(res, prevState) {
  const F = [stateFrame(prevState), ...res.frames], steps = [];
  let cur2 = F[0];
  for (let i = 1; i < F.length; i++) {
    const B = F[i];
    if (B.kind === 'melee' || B.kind === 'break') {
      const items = B.kind === 'melee' ? B.strikes : B.brk;
      const pairs = B.kind === 'melee' ? items.map(s => [s.id, s.tgt]) : items.map(b => [b.id, b.hits[0] ? b.hits[0].by : b.id]);
      if (B.kind === 'break') items.forEach((b, k) => b.hits.forEach(h => pairs.push([b.id, h.by])));
      const groups = clusters(pairs.slice(0, items.length)).map(g => g.map(i2 => items[i2]));
      groups.sort((a, b) => (b.some(x => mineId(x.id) || mineId(x.tgt || '')) ? 1 : 0) - (a.some(x => mineId(x.id) || mineId(x.tgt || '')) ? 1 : 0));
      for (const g of groups) {
        const ids = new Set(); g.forEach(x => { ids.add(x.id); if (x.tgt) ids.add(x.tgt); (x.hits || []).forEach(h => ids.add(h.by)); });
        const nxt = mergeFrame(cur2, B, ids, true);
        steps.push({ kind: B.kind === 'melee' ? 'clash' : 'breakoff', A: cur2, B: nxt, items: g, ids });
        cur2 = nxt;
      }
      const ph = B.kind === 'melee' ? 'clash' : 'move';
      if (B.mor && B.mor.length) { steps.push({ kind: 'morale', A: cur2, B, mor: B.mor, dead: B.dead, phase: ph }); }
      else steps.push({ kind: 'settle', A: cur2, B, phase: ph });
      cur2 = B;
    } else if (B.kind === 'volley') {
      const nxt = mergeFrame(cur2, B, new Set(B.units.map(u => u.id).concat(cur2.units.map(u => u.id))), true);
      steps.push({ kind: 'volley', A: cur2, B: nxt, frame: B });
      if (B.mor && B.mor.length) steps.push({ kind: 'morale', A: nxt, B, mor: B.mor, dead: B.dead, phase: 'volley' }); else steps.push({ kind: 'settle', A: nxt, B, phase: 'volley' });
      cur2 = B;
    } else { steps.push({ kind: B.kind, A: cur2, B, frame: B }); cur2 = B; }
  }
  steps.forEach(x => { x.phase = x.phase || (x.kind === 'breakoff' ? 'move' : x.kind); });
  return steps;
}
function stepInfo(st) {
  // which units matter, where the camera should look, how long to dwell, and the caption
  const vis = visFor(st.B.units), visA = visFor(st.A.units);
  const seen = id => !vis || vis.seen.has(id) || (visA && visA.seen.has(id));
  const pos = id => { const u = st.B.units.find(x => x.id === id) || st.A.units.find(x => x.id === id); return u ? hx(u.x, u.y) : null; };
  const nm = id => { const u = st.B.units.find(x => x.id === id) || st.A.units.find(x => x.id === id); return u ? `<b>${esc(unitName(u))}</b>` : 'a battalion'; };
  let ids = [], cap = '', dur = 0.5, icon = 'eye';
  if (st.kind === 'start') { dur = 3.3; cap = 'Ravens carry your orders to every captain.'; icon = 'raven'; const ev = (st.B.ev || []); const fl = ev.filter(e => e.type === 'flee' && mineId(e.id)), ra = ev.filter(e => e.type === 'rally' && mineId(e.id)); if (fl.length) cap += ` ${fl.map(e => nm(e.id)).join(', ')} ${fl.length > 1 ? 'are' : 'is'} routing and flee${fl.length > 1 ? '' : 's'} toward camp. Routed battalions ignore orders.`; if (ra.length) cap += ` ${ra.map(e => nm(e.id)).join(', ')} rallied and will follow orders again.`; }
  else if (st.kind === 'move') { dur = 0.5; cap = 'The armies march.'; const zc = (st.B.ev || []).filter(e => e.type === 'zoc'); if (zc.length) { dur = 1.1; ids = zc.flatMap(e => [e.id, e.tgt]); } const l = (st.B.ev || []).find(e => (e.type === 'loose') && (mineId(e.id) || mineId(e.tgt || ''))); if (l) { cap = `${nm(l.id)} loose the moment ${nm(l.tgt)} come in range. The arrows fall where they stand now.`; dur = 0.8; } const ld = (st.B.ev || []).find(e => e.type === 'land' && (mineId(e.id) || e.hits.some(h => mineId(h.id)))); if (ld) { cap = ld.hits.length ? `Arrows from ${nm(ld.id)} come down: ${ld.hits.map(h => nm(h.id) + ' −' + h.dmg).join(', ')}.` : `Arrows from ${nm(ld.id)} hit empty ground. Their target marched out from under them.`; dur = 1.0; } }
  else if (st.kind === 'volley') { dur = 1.8; const f = st.frame; const mineSh = f.shots.filter(s => mineId(s.id) || s.hits.some(h => mineId(h.id))); ids = mineSh.map(s => s.id); cap = mineSh.length ? mineSh.slice(0, 2).map(s => s.miss ? `${nm(s.id)} hold their arrows (${s.miss === 'range' ? 'out of range' : s.miss === 'engaged' ? 'locked in melee' : 'target gone'}).` : `${nm(s.id)} ${s.jav ? 'cast javelins' : 'volley'}${s.hits.length ? ': ' + s.hits.map(h => nm(h.id) + ' −' + h.dmg).join(', ') : ' into empty ground'}.`).join(' ') : 'Volleys fly across the glen.'; if (!f.shots.some(s => seen(s.id))) dur = 0.4; icon = 'volley'; }
  else if (st.kind === 'clash' || st.kind === 'breakoff') {
    st.ids.forEach(id => ids.push(id));
    const anyMine = ids.some(mineId), anySeen = ids.some(seen);
    dur = !anySeen ? 0.15 : anyMine ? 2.8 : 1.3; icon = 'chase';
    if (st.kind === 'breakoff') {
      const b = st.items[0], tot = b.hits.reduce((a, h) => a + h.dmg, 0);
      cap = `${nm(b.id)} pull out of the melee. Every enemy beside them gets a free hit: <b>−${tot}</b>, and morale drops 15. Only one hex of movement this turn.`;
    } else {
      const main = st.items.slice().sort((a, b) => (mineId(b.id) || mineId(b.tgt) ? 1 : 0) - (mineId(a.id) || mineId(a.tgt) ? 1 : 0) || b.dmg - a.dmg)[0];
      const verb = main.mods.includes('charge') ? 'charge' : main.mods.includes('braced') ? 'charge into the braced spears of' : main.side === 'rear' ? 'hit the rear of' : main.side === 'flank' ? 'hit the flank of' : 'strike';
      const tu = st.B.units.find(x => x.id === main.tgt) || st.A.units.find(x => x.id === main.tgt);
      const why = main.mods.filter(k => KEYMODS.includes(k)).map(k => k === 'terrain' && tu ? (() => { const T = E.terrainAt(curMap, tu.x, tu.y); return `they stand in ${T.name.toLowerCase()} (${T.def < 0 ? '−' : '+'}${Math.abs(T.def)}% defence)`; })() : MODTXT[k]);
      cap = `${nm(main.id)} ${verb} ${nm(main.tgt)}${why.length ? ': ' + why.join(', ') : ''} → <b>−${main.dmg}</b>.`;
      const back = st.items.find(x => x.id === main.tgt && x.tgt === main.id);
      if (back) cap += ` They strike back${back.mods.includes('brace') ? ', braced' : ''}: <b>−${back.dmg}</b>.`;
      const others = st.items.length - 1 - (back ? 1 : 0); if (others > 0) cap += ` (${others} more blow${others > 1 ? 's' : ''} in this fight.)`;
    }
  }
  else if (st.kind === 'morale') {
    const evs = st.mor.filter(e => seen(e.id)), routs = evs.filter(e => e.rout), big = evs.filter(e => e.from - e.to >= 15 || e.up);
    ids = (routs.length ? routs : big).map(e => e.id);
    dur = routs.length ? (routs.some(e => mineId(e.id)) ? 2.6 : 1.8) : big.length ? 1.2 : 0.3; icon = 'info';
    const whyTxt = e => e.why.filter((w, i, a) => a.indexOf(w) === i).join(', ');
    if (routs.length) cap = routs.slice(0, 2).map(e => `${nm(e.id)} <b>break and run</b> (morale ${e.from} → 0: ${whyTxt(e)}). Friends within 2 hexes are shaken.`).join(' ');
    else if (big.length) cap = big.slice(0, 2).map(e => `${nm(e.id)} morale ${e.from} → ${e.to} (${whyTxt(e)})${e.to < E.WAVER ? ', now <b>wavering</b> (−25% damage)' : ''}.`).join(' ');
  }
  else if (st.kind === 'settle') dur = 0.05;
  else if (st.kind === 'score') {
    dur = 1.0; cap = 'Objectives are counted.'; icon = 'hold';
    const ch = st.B.obj.map((o, i) => o !== st.B.before[i] ? curMap.objs[i] : null).filter(Boolean);
    const mineHeld = (st.B.held || []).some(i => st.B.obj[i] === (G && G.me));
    if (ch.length) { dur = 2.8; return { dur, cap, focus: [ch.reduce((a, p) => a + hx(...p)[0], 0) / ch.length, ch.reduce((a, p) => a + hx(...p)[1], 0) / ch.length], icon, close: true }; }
    if (mineHeld) dur = 1.8;
  }
  const pts = ids.map(pos).filter(Boolean);
  const focus = pts.length ? [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length] : null;
  if (st.kind === 'clash' || st.kind === 'breakoff' || st.kind === 'morale' || st.kind === 'volley') dur *= 1.25;
  return { dur, cap, focus, icon, close: (st.kind === 'clash' || st.kind === 'breakoff' || st.kind === 'morale') && ids.some(mineId) };
}
function playTurn(res, prevState, onDone) {
  const steps = buildSteps(res, prevState).filter(s => s.kind !== 'settle' || true);
  anim = { res, steps, i: 0, t: 0, fired: false, onDone, prev: prevState, hold: 0, phase: null, railK: '' };
  scars = []; syncMarks(); clearTimeout(coachT); coachT = 0;
  arrows = []; ravens = [];
  camSave = { ...cam };
  setFlags(prevState.obj, prevState.ham);
  if (G && !G.demo) setMode('play');
  setupStep();
}
// the scales of battle: before blows land, each side's weight goes on a balance one factor at a time
// (men and arms first, then ground, slope, flank, charge...), and the beam leans to whoever has the edge
let scaleEl = null;
// an old brass balance, drawn in ink: stepped plinth, turned column, a beam with scrolled ends, pans hung on three chains
const BR = 'fill="#b58a3c" stroke="#2b2116" stroke-width="2.4" stroke-linejoin="round"';
const SCALE_POST = `<svg class="post" viewBox="-40 -22 80 112" aria-hidden="true">
  <path d="M-34 86h68v-6h-68zM-26 80h52v-6h-52z" ${BR}/>
  <path d="M-5 74c-1-10 3-14 0-22 4-16-3-28 1-46h8c4 18-3 30 1 46-3 8 1 12 0 22z" ${BR}/>
  <path d="M-9 52h18M-8 30h16M-7 12h14" stroke="#2b2116" stroke-width="2" fill="none"/>
  <path d="M2 70c1-6-2-10 0-16M2 46c2-10-2-20 1-34M-28 84h10M14 78h8" stroke="#5c4320" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <circle cx="0" cy="0" r="7" ${BR}/><path d="M0 -7v-6" stroke="#2b2116" stroke-width="2.2"/><circle cx="0" cy="-16" r="4.5" ${BR}/>
</svg>`;
const SCALE_BEAM = `<svg viewBox="-92 -10 184 20" aria-hidden="true">
  <path d="M-78 -2.5h156v5h-156z" ${BR}/>
  <path d="M-78 0c-6 0-9-5-6-8 3-3 7 0 5 3" fill="none" stroke="#2b2116" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M78 0c6 0 9-5 6-8-3-3-7 0-5 3" fill="none" stroke="#2b2116" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M-10 -5l10-4 10 4v10l-10 4-10-4z" ${BR}/>
</svg>`;
const SCALE_PAN = `<svg class="pansvg" viewBox="-44 -4 88 64" aria-hidden="true">
  <circle cx="0" cy="0" r="3.2" fill="none" stroke="#2b2116" stroke-width="2"/>
  <path d="M0 3L-34 44M0 3L0 42M0 3L34 44" stroke="#2b2116" stroke-width="1.6" stroke-dasharray="3 2" fill="none"/>
  <path d="M-40 43c4 14 18 16 40 16s36-2 40-16z" ${BR}/>
  <path d="M-40 43h80" stroke="#2b2116" stroke-width="2.2"/>
  <path d="M10 50c8 0 18-1 24-4M-30 49l4 3M-20 52l3 2M-10 53l2 2" stroke="#5c4320" stroke-width="1.5" fill="none" stroke-linecap="round"/>
</svg>`;
function scaleFor(st) {
  const main = st.items.slice().sort((a, b) => (mineId(b.id) || mineId(b.tgt) ? 1 : 0) - (mineId(a.id) || mineId(a.tgt) ? 1 : 0) || b.dmg - a.dmg)[0];
  if (!main) return null;
  const find = id => st.A.units.find(x => x.id === id) || st.B.units.find(x => x.id === id);
  const Au = find(main.id), Bu = find(main.tgt); if (!Au || !Bu) return null;
  const back = st.items.find(x => x.id === main.tgt && x.tgt === main.id);
  const UA = E.UNITS[Au.type], UB = E.UNITS[Bu.type], lg = x => Math.log2(Math.max(0.05, x));
  const base = lg((Au.str * UA.atk / UB.def) / (Math.max(1, Bu.str) * UB.atk / UA.def));
  // a slope is one fact: shown once, as downhill on the side above; uphill for the other side would only repeat it
  const acc = {}, put = (k, mag, side) => { if (k === 'uphill') { k = 'downhill'; side = 1 - side; } const id = k + side; if (!acc[id] || acc[id].mag < mag) acc[id] = { k, mag, side }; };
  factorsOf([main], Bu, true).forEach(f => put(f.k, f.mag, f.att ? 0 : 1));
  if (back) factorsOf([back], Au, true).forEach(f => put(f.k, f.mag, f.att ? 1 : 0));
  if (st.items.filter(x => x.tgt === Bu.id).length > 1) put('gang', 25 * (st.items.filter(x => x.tgt === Bu.id).length - 1), 0);
  if (st.items.filter(x => x.tgt === Au.id).length > 1) put('gang', 25 * (st.items.filter(x => x.tgt === Au.id).length - 1), 1);
  const fx = Object.values(acc).sort((a, b) => b.mag - a.mag).slice(0, 5);
  // the heavier pan is the side that loses fewer men in this fight; the factors are each side's weights,
  // and the men-and-arms weight placed first is whatever is left over, so the beam ends where the blows do
  const lossA = st.items.filter(x => x.tgt === Au.id).reduce((a, x) => a + x.dmg, 0), lossB = st.items.filter(x => x.tgt === Bu.id).reduce((a, x) => a + x.dmg, 0);
  const R = Math.max(-2.6, Math.min(2.6, lg((lossB + 0.5) / (lossA + 0.5))));
  const fsum = fx.reduce((a, f) => a + (f.side ? -1 : 1) * Math.log2(1 + f.mag / 100), 0);
  const T = 0.8 + fx.length * 0.6 + 0.9;
  return { A: Au, B: Bu, base: R - fsum, fx, R, T, placed: -2, mid: null };
}
function scaleTick(sc, k, tAll) {
  if (!scaleEl) { scaleEl = document.createElement('div'); scaleEl.className = 'scale'; document.body.appendChild(scaleEl); }
  const time = k * sc.T, n = sc.fx.length;
  const placed = time < 0.35 ? -1 : Math.min(n, Math.floor((time - 0.8) / 0.6) + 1);
  if (placed !== sc.placed) {
    sc.placed = placed;
    const pan = side => {
      const u = side ? sc.B : sc.A, col = colorOf(u.seat);
      const chips = sc.fx.slice(0, Math.max(0, placed)).filter(f => f.side === side).map(f => `<i class="fx g" data-fx="${f.k}" style="--t:${esc(col)}">${FXI[f.k]}</i>`).join('');
      return `<div class="pan ${side ? 'r' : 'l'}" style="--c:${esc(col)}">${SCALE_PAN}<div class="stack">${placed >= 0 ? `<b class="who">${svgI(u.type)}<span>${Math.round(u.str)}</span></b>` : ''}${chips}</div></div>`;
    };
    scaleEl.innerHTML = `${SCALE_POST}<div class="beam">${SCALE_BEAM}</div>${pan(0)}${pan(1)}`;
  }
  // lean: base weight once men are on, plus each factor as it lands, then settle on the true outcome
  let lean = 0;
  if (placed >= 0) { lean = sc.base; for (const f of sc.fx.slice(0, Math.max(0, placed))) lean += (f.side ? -1 : 1) * Math.log2(1 + f.mag / 100); }
  const settle = Math.max(0, Math.min(1, (time - (0.8 + n * 0.6)) / 0.6));
  lean = lean + (sc.R - lean) * settle;
  sc.lean = (sc.lean == null ? 0 : sc.lean) + (lean - (sc.lean || 0)) * 0.12;
  const rot = -Math.max(-1, Math.min(1, sc.lean / 2.2)) * 0.32, L = 78;
  const beam = scaleEl.querySelector('.beam'), pl = scaleEl.querySelector('.pan.l'), pr = scaleEl.querySelector('.pan.r');
  beam.style.transform = `translate(-50%,-50%) rotate(${rot}rad)`;
  pl.style.transform = `translate(${-L * Math.cos(rot)}px,${-L * Math.sin(rot)}px)`;
  pr.style.transform = `translate(${L * Math.cos(rot)}px,${L * Math.sin(rot)}px)`;
  // sit above the fight
  const [ax, az] = hx(sc.A.x, sc.A.y), [bx, bz] = hx(sc.B.x, sc.B.y), mx = (ax + bx) / 2, mz = (az + bz) / 2;
  pv.set(mx, unitH(mx, mz) + 1.0, mz).project(camera);
  const x = (pv.x + 1) / 2 * innerWidth, y = Math.max(150, (1 - pv.y) / 2 * innerHeight - 150);
  scaleEl.style.left = Math.max(110, Math.min(innerWidth - 110, x)) + 'px'; scaleEl.style.top = y + 'px';
  scaleEl.style.opacity = tAll > 0.88 ? String(Math.max(0, (1 - tAll) / 0.12)) : '1';
}
function dropScale() { if (scaleEl) { scaleEl.remove(); scaleEl = null; } }
function setupStep() {
  const a = anim, st = a.steps[a.i];
  st.info = st.info || stepInfo(st);
  if (G && G.demo) st.info.dur = Math.min(st.info.dur, st.kind === 'clash' ? 0.5 : st.info.dur);
  dropScale(); st.sc = null; st.sf = 0;
  // at 1x speed a seen clash first shows its scales; faster speeds skip straight to the blows
  if (st.kind === 'clash' && G && !G.demo && speed === 1 && st.info.dur > 0.5) {
    st.sc = scaleFor(st);
    if (st.sc) { if (!st.info.base) st.info.base = st.info.dur; st.info.dur = st.info.base + st.sc.T; st.sf = st.sc.T / st.info.dur; }
  }
  arrows = arrows.filter(x => aclock < x.t0 + x.dur + 0.4);
  const A = st.A, B = st.B;
  if (st.kind === 'clash' && !(G && G.demo)) {
    const visB = visFor(B.units), done = new Set(), at = id => { const u = B.units.find(x => x.id === id) || A.units.find(x => x.id === id); if (!u) return null; const [x, z] = hx(u.x, u.y); return new THREE.Vector3(x, unitH(x, z), z); };
    const t0 = aclock + (st.sf || 0) * st.info.dur, dur = Math.max(0.6, (1 - (st.sf || 0)) * st.info.dur + 0.35);
    for (const s of st.items) {
      const key = [s.id, s.tgt].sort().join('|'); if (done.has(key)) continue; done.add(key);
      if (!seenNow(visB, s.id) && !seenNow(visB, s.tgt)) continue;
      const a = at(s.id), b = at(s.tgt); if (!a || !b) continue;
      spawnBrawl(a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.12, 0)), b.clone().sub(a), t0, dur);
    }
  }
  if (st.kind === 'start') {
    for (const u of A.units) {
      if (!tentPos[u.seat] || (G && G.demo && E.hash(u.id) % 3)) continue;
      const [x, z] = hx(u.x, u.y);
      if (u.rout) continue;
      const to = new THREE.Vector3(x, unitH(x, z) + 0.75, z), away = new THREE.Vector3(x - tentPos[u.seat].x, 0, z - tentPos[u.seat].z).normalize();
      ravens.push({ from: tentPos[u.seat].clone(), to, away, arc: 1.6 + (E.hash(u.id) % 10) / 10, t0: aclock + (E.hash(u.id, 'r') % 50) / 100, dur: 2.1, ph: E.hash(u.id) % 7 });
    }
  }
  const spawnVolley = (s, tq, tr, delay, dur, tag) => {
    const [sx, sz] = hx(s.x, s.y), [tx0, tz0] = hx(tq, tr);
    for (let k = 0; k < 14; k++) {
      const r1 = E.hash(tag, k, 'a') % 1000 / 1000, r2 = E.hash(tag, k, 'b') % 1000 / 1000, spread = k < 8 ? 0.35 : 1.1;
      const tx = tx0 + (r1 - 0.5) * spread * 2, tz = tz0 + (r2 - 0.5) * spread * 2;
      arrows.push({ from: new THREE.Vector3(sx + (r2 - 0.5) * 0.5, unitH(sx, sz) + 0.3, sz + (r1 - 0.5) * 0.5), to: new THREE.Vector3(tx, unitH(tx, tz) + 0.05, tz), arc: 1.6 + r1, t0: aclock + delay + r2 * 0.15, dur });
    }
  };
  const vis = visFor(B.units);
  if (st.kind === 'move') for (const e of B.ev) if (e.type === 'loose') { const s = A.units.find(u => u.id === e.id) || B.units.find(u => u.id === e.id); if (s && seenNow(vis, e.id)) spawnVolley(s, e.tx, e.ty, 0.1, 0.5 * 1.05, e.id + a.i); }
  if (st.kind === 'volley') for (const sh of st.frame.shots) { const s = B.units.find(u => u.id === sh.id) || A.units.find(u => u.id === sh.id); if (s && !sh.miss && seenNow(vis, sh.id)) spawnVolley(s, sh.tx, sh.ty, 0.1, 0.55, sh.id); }
  setFog(vis);
  // the rail: which part of the turn this is. A new part gets a short pause so the change reads
  if (st.phase !== a.phase) { a.phase = st.phase; a.hold = G && G.demo ? 0 : 0.45; }
  const pi = STEPS.findIndex(x => x[0] === st.phase), shaken = st.kind === 'morale' && st.mor.some(e => !e.up && seenNow(vis, e.id));
  const rk = pi + '|' + shaken;
  if (rk !== a.railK) {
    a.railK = rk;
    $('#steps').innerHTML = STEPS.map(([k, ic, n], i) => `${i ? '<i class="sep"></i>' : ''}<span class="${i < pi ? 'done' : i === pi ? 'on' : ''}" aria-label="${n}"${i === pi ? ' aria-current="step"' : ''}>${svgI(ic)}${i === pi && shaken ? `<b class="mm">${FEAR}</b>` : ''}</span>`).join('');
  }
  if (!coachT) $('#coach').classList.add('hide');
}
function finishAnim() {
  if (!anim) return;
  const a = anim; anim = null; arrows = []; ravens = []; clearBrawls(); updateProjectiles(0, 0); dropScale();
  if (camSave && G && !G.demo) Object.assign(cam, { tx: camSave.tx, tz: camSave.tz, dist: camSave.dist });
  showStatic(stateFrame(a.res.state)); setFlags(a.res.state.obj, a.res.state.ham);
  if (a.onDone) a.onDone();
}
function fireStep(st) {
  const A = st.A, B = st.B, vis = visFor(B.units);
  const pos = id => { const u = B.units.find(x => x.id === id) || A.units.find(x => x.id === id); if (!u) return null; const [x, z] = hx(u.x, u.y); return new THREE.Vector3(x, unitH(x, z) + 0.6, z); };
  const seen = id => seenNow(vis, id);
  if (st.kind === 'volley') for (const sh of st.frame.shots) {
    if (!seen(sh.id) && !sh.hits.some(h => seen(h.id))) continue;
    if (sh.miss) { const p = pos(sh.id); if (p) floatText(sh.miss === 'engaged' ? 'Locked in melee' : sh.miss === 'range' ? 'Out of range' : 'Target gone', p); continue; }
    for (const h of sh.hits) { const p = pos(h.id), v = B.units.find(x => x.id === h.id); if (p && seen(h.id)) { const t = v ? E.tile(curMap, v.x, v.y) : -1, cov = t === E.FOREST ? 'woods' : t === E.WALL ? 'dyke' : t === E.HAMLET ? 'hamlet' : null; floatText('', p, 'dmg fxrow', `<b>−${h.dmg}</b>${cov ? fxChip(cov, true) : ''}`, cov ? 2.4 : 1.6); burst(p, '#5a4630', 6, 1.2); } }
    if (!sh.hits.length) { const [x, z] = hx(sh.tx, sh.ty); floatText('miss', new THREE.Vector3(x, unitH(x, z) + 0.3, z)); }
  }
  if (st.kind === 'clash') {
    const on = {};
    for (const s of st.items) {
      (on[s.tgt] = on[s.tgt] || []).push(s); const a = pos(s.id), b = pos(s.tgt);
    }
    for (const id in on) {
      const p = pos(id), v = B.units.find(x => x.id === id) || A.units.find(x => x.id === id); if (!p || !v || !seen(id)) continue;
      const tot = on[id].reduce((x, s) => x + s.dmg, 0), fx = factorsOf(on[id], v);
      floatText('', p, 'dmg fxrow', `<b>−${tot}</b>${fx.map(f => fxChip(f.k, !f.att)).join('')}`, 2.8);
    }
  }
  if (st.kind === 'breakoff') for (const b of st.items) { const p = pos(b.id); if (p && seen(b.id)) { floatText('BREAK OFF', p.clone().add(new THREE.Vector3(0, 0.55, 0)), 'tag'); floatText('−' + b.hits.reduce((a2, h) => a2 + h.dmg, 0), p, 'dmg'); } }
  if (st.kind === 'morale') for (const e of st.mor) { const p = pos(e.id) || (st.dead || []).map(d => d.id === e.id ? (() => { const [x, z] = hx(d.x, d.y); return new THREE.Vector3(x, unitH(x, z) + 0.6, z); })() : null).find(Boolean); if (!p || !seen(e.id)) continue; if (e.rout) { floatText('ROUTED', p.clone().add(new THREE.Vector3(0, 0.45, 0)), 'tag rout'); ripple(p.x, p.z); } else if (e.up) floatText('', p.clone().add(new THREE.Vector3(0, 0.5, 0)), 'cheer', CHEER); else if (e.why.includes('friend broke')) floatText('', p.clone().add(new THREE.Vector3(0, 0.5, 0)), 'fear', FEAR); }
  if (st.kind === 'score') { setFlags(B.obj, B.ham); if (anim) anim.scoreShown = true;
    const sites = [...curMap.objs, ...curMap.hamlets];
    for (const u of B.units) if (u.rout && seen(u.id) && sites.some(([q, r]) => E.hd(q, r, u.x, u.y) <= 1)) { const p = pos(u.id); if (p) floatText('', p.clone().add(new THREE.Vector3(0, 0.5, 0)), 'cheer', NOFLAG, 2.2); } for (const i of B.paid || []) { const [x, z] = hx(...curMap.hamlets[i]); if (B.ham[i] === G.me || !G || G.me < 0) floatText('+' + E.HAM_GOLD, new THREE.Vector3(x, unitH(x, z) + 1.1, z), 'silver'); } 
    B.obj.forEach((o, i) => {
      if (o === B.before[i]) return;
      const [x, z] = hx(...curMap.objs[i]); stdFlags[i].userData.pop = 1; showZone(...curMap.objs[i], 'obj', 2.6); ripple(x, z, o >= 0 ? colorOf(o) : '#2b2116', 1.6);
      captureBanner(curMap.objNames[i], o, B.before[i]);
    });
    for (const i of B.held || []) { const [x, z] = hx(...curMap.objs[i]), p = new THREE.Vector3(x, hexY(...curMap.objs[i]) + 1.55, z); if (G && B.obj[i] === G.me) flyStar(p); else floatText('+1★', p, 'gold'); } }
  if (st.kind === 'score') for (const id of B.deployed || []) { const p = pos(id); if (p && seen(id)) floatText('MUSTERED', p, 'tag good'); }
  if (st.kind === 'score') for (const pr of B.promoted || []) { const p = pos(pr.id); if (p && seen(pr.id)) floatText(pr.lvl === 2 ? 'HARDENED' : 'VETERANS', p, 'tag good'); }
  if (st.kind === 'start') { for (const id of B.deployed || []) { const p = pos(id); if (p && seen(id)) floatText('MUSTERED', p, 'tag good'); } for (const e of B.ev || []) { const p = pos(e.id); if (p && seen(e.id)) floatText(e.type === 'rally' ? 'RALLIED' : 'FLEEING', p.clone().add(new THREE.Vector3(0, 0.45, 0)), e.type === 'rally' ? 'tag good' : 'tag rout'); } }
  if (st.kind === 'move') for (const e of B.ev) {
    if (e.type === 'zoc' && (seen(e.id) || seen(e.tgt))) { const p = pos(e.tgt); if (p) { floatText('HALT', p.clone().add(new THREE.Vector3(0, 0.55, 0)), 'tag'); floatText('−' + e.dmg, p, 'dmg'); burst(p, '#5a4630', 8, 1.3); } }
    if (e.type === 'loose' && seen(e.id)) { const p = pos(e.id); if (p) floatText('LOOSE', p.clone().add(new THREE.Vector3(0, 0.45, 0)), 'tag good'); }
    if (e.type === 'land') { for (const h of e.hits) { const p = pos(h.id); if (p && seen(h.id)) { floatText('−' + h.dmg, p, 'dmg'); burst(p, '#5a4630', 6, 1.2); } } if (!e.hits.length && seen(e.id)) { const [x, z] = hx(e.tx, e.ty); floatText('miss', new THREE.Vector3(x, unitH(x, z) + 0.3, z)); } }
  }
}
function animStep(dt, now) {
  const a = anim;
  let st = a.steps[a.i];
  if (a.hold > 0) a.hold -= dt * speed; else a.t += dt * speed / Math.max(0.05, st.info.dur);
  aclock += dt * speed;
  while (a.t >= 1) {
    a.i++; a.t = 0; a.fired = false;
    if (a.i >= a.steps.length) { finishAnim(); return; }
    setupStep(); st = a.steps[a.i];
  }
  const A = st.A, B = st.B, kind = st.kind, ts = st.sc ? st.sf : 0, t = ts ? Math.max(0, (a.t - ts) / (1 - ts)) : a.t;
  if (ts) scaleTick(st.sc, Math.min(1, a.t / ts), a.t);
  const fireAt = kind === 'volley' ? 0.68 : kind === 'start' ? 0.55 : kind === 'move' ? 0.35 : kind === 'morale' ? 0.2 : 0.45;
  if (!a.fired && t > fireAt) { a.fired = true; fireStep(st); if (kind === 'score' || kind === 'clash' || kind === 'morale') renderHud(); }
  // camera eases toward the fight being shown
  if (follow && G && !G.demo && st.info.focus) {
    const k = Math.min(1, dt * 2.6);
    cam.tx += (st.info.focus[0] - cam.tx) * k; cam.tz += (st.info.focus[1] - cam.tz) * k;
    if (st.info.close) cam.dist += (Math.min(camSave.dist, 10.5) - cam.dist) * k;
  }
  const vis = visFor(B.units), visA = visFor(A.units);
  const seen = id => seenNow(vis, id) || seenNow(visA, id);
  const bm = new Map(B.units.map(u => [u.id, u])), am = new Map(A.units.map(u => [u.id, u]));
  const lunge = new Map();
  if (kind === 'clash') for (const s of st.items) lunge.set(s.id, s.tgt);
  if (kind === 'breakoff') for (const b of st.items) b.hits.forEach(h => lunge.set(h.by, b.id));
  if (kind === 'move') for (const e of B.ev) if (e.type === 'bump' || e.type === 'zoc') lunge.set(e.id, e.tgt);
  const fear = new Set(); if (kind === 'morale' && t > fireAt) st.mor.forEach(e => { if (!e.up && (e.rout || e.why.includes('friend broke') || e.why.includes('terror'))) fear.add(e.id); });
  const list = [];
  for (const u of A.units) {
    if (!seen(u.id)) continue;
    const b = bm.get(u.id), v = toVis(u);
    if (b) {
      if (kind === 'move' || kind === 'start') { const e = ease(t), [ax, az] = hx(u.x, u.y), [bx, bz] = hx(b.x, b.y); v.wx = ax + (bx - ax) * e; v.wz = az + (bz - az) * e; v.walk = u.x !== b.x || u.y !== b.y; }
      v.ang = angLerp(dirAng(u.f), dirAng(b.f), Math.min(1, t * 3));
      const lt = lunge.get(u.id);
      if (lt) { const o = am.get(lt) || bm.get(lt); if (o) { const [ax, az] = hx(u.x, u.y), [ox, oz] = hx(o.x, o.y), dx = ox - ax, dz = oz - az, l = Math.hypot(dx, dz) || 1, amp = kind === 'move' ? 0.16 : 0.34; v.lx = dx / l * amp * Math.sin(Math.PI * t); v.lz = dz / l * amp * Math.sin(Math.PI * t); v.walk = true; } }
      if (t > fireAt) { v.str = b.str; v.mor = b.mor; v.rout = b.rout; }
      if (fear.has(u.id)) { v.lx = Math.sin(now / 28 + u.x) * 0.05; v.lz = Math.cos(now / 33 + u.y) * 0.04; v.walk = true; }
    } else { if (t > fireAt) { v.scale = Math.max(0.01, 1 - (t - fireAt) / (1 - fireAt)); } }
    list.push(v);
  }
  for (const b of B.units) if (!am.has(b.id) && seen(b.id)) list.push(toVis(b, { scale: Math.max(0.01, Math.min(1, (t - 0.5) * 2.5)) }));
  visList = list; syncLabels(); dirty = true;
  updateProjectiles(aclock, now);
}

// ---------- main loop ----------
let last = performance.now();
const tv = new THREE.Vector3();
// dev frame-time readout: mean frame time and the slowest 5% over the last two seconds
let fpsBox = null, fpsAcc = [], fpsShown = 0;
function fpsTick(now, raw) {
  fpsAcc.push(raw); if (fpsAcc.length > 120) fpsAcc.shift();
  if (now - fpsShown < 500 || fpsAcc.length < 10) return; fpsShown = now;
  const mean = fpsAcc.reduce((a, b) => a + b, 0) / fpsAcc.length, sorted = fpsAcc.slice().sort((a, b) => b - a), p95 = sorted[Math.floor(sorted.length * 0.05)];
  fpsBox.textContent = `${mean.toFixed(1)} ms · ${Math.round(1000 / mean)} fps · slow ${p95.toFixed(0)} ms · strokes ${STROKE.on.value ? 'on' : 'off'}`;
}
function loop(now) {
  if (fpsBox) fpsTick(now, now - last);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (anim) animStep(dt, now);
  if (cam.spin) cam.az += dt * 0.05;
  setCam();
  if (dirty || anim) { const boarding = drawArmies(visList, now); dirty = !!anim || boarding; }
  if ((cam.dist > 22) !== lastMini) { lastMini = cam.dist > 22; syncLabels(); }
  placeLabels(); placeSites(); tickZone(now); if (marksEl.children.length) placeMarks();
  stdFlags.forEach((f, i) => { f.rotation.y = Math.sin(now / 700 + i) * 0.25; const pp = f.userData.pop || 0; if (pp > 0) { f.userData.pop = Math.max(0, pp - dt * 0.8); const k = 1 - f.userData.pop; f.scale.setScalar(1 + Math.sin(k * Math.PI) * 1.4); } }); hamFlags.forEach((f, i) => { f.rotation.y = Math.sin(now / 650 + i * 2) * 0.3; });
  smokeTick(now);
  const ringPulse = 0.75 + Math.sin(now / 260) * 0.2; OV.ring.material.opacity = ringPulse;
  if (selGroup.visible) { const ar = selGroup.getObjectByName('arrow'); ar.position.y = 1.25 + Math.abs(Math.sin(now / 280)) * 0.25; ar.rotation.y = now / 900; }
  if (brawls.length) updateBrawls();
  for (let k = sparks.length - 1; k >= 0; k--) { const s = sparks[k]; s.life -= dt; s.v.y -= 6 * dt; s.m.position.addScaledVector(s.v, dt); if (s.life <= 0) { uiScene.remove(s.m); sparks.splice(k, 1); } }
  const w = window.innerWidth, h = window.innerHeight;
  for (let k = fts.length - 1; k >= 0; k--) {
    const f = fts[k], age = (now - f.t0) / 1000;
    if (age > f.life) { f.d.remove(); fts.splice(k, 1); continue; }
    tv.copy(f.p); tv.y += Math.min(age, 1.2) * f.rise; tv.project(camera);
    f.d.style.transform = `translate(${(tv.x + 1) / 2 * w}px,${(1 - tv.y) / 2 * h}px) translate(-50%,-50%)`;
    f.d.style.opacity = age > f.life - 0.4 ? String(Math.max(0, (f.life - age) / 0.4)) : '1';
  }
  for (let k = ripples.length - 1; k >= 0; k--) { const rp = ripples[k]; rp.t += dt * speed; const f = Math.min(1, rp.t / 1.1), rad = 0.3 + f * S * SQ3 * rp.reach; rp.m.scale.set(rad, 1, rad); rp.m.material.opacity = 0.85 * (1 - f); if (f >= 1) { uiScene.remove(rp.m); rp.m.material.dispose(); ripples.splice(k, 1); } }
  fogUniforms.time.value = now / 1000; waterU.time.value = now / 1000; grassU.time.value = now / 1000; inkTick(now); dayTick(now, dt);
  if (intro) { if (intro.phase === 'grow' || intro.phase === 'paint') introGrowTick(now, dt); else introTick(now, dt); }
  if (painted) {
    postMat.uniforms.time.value = now / 1000; postMat.uniforms.zoomK.value = Math.min(5, Math.max(1, cam.dist / 12));
    skyDome.position.copy(camera.position); { const cy = camera.position.y, R = EXT + Math.hypot(camera.position.x, camera.position.z); skyU.landE.value = -cy / Math.hypot(cy, R) - 0.02; } camera.updateMatrixWorld(); fogPassMat.uniforms.invProj.value.copy(camera.projectionMatrixInverse); fogPassMat.uniforms.invView.value.copy(camera.matrixWorld); fogPassMat.uniforms.camPos.value.setFromMatrixPosition(camera.matrixWorld);
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    if (postMat.uniforms.fOn.value > 0.001) { renderer.setRenderTarget(fogRT); renderer.render(fogPassScene, postCam); }
    if (postMat.uniforms.tOn.value > 0 && torchU.uN.value > 0) { renderer.setRenderTarget(torchRT); renderer.render(torchPassScene, postCam); } else postMat.uniforms.tOn.value = 0;
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  } else renderer.render(scene, camera);
  renderer.autoClear = false; renderer.clearDepth(); if (scenic) camera.layers.set(1); renderer.render(uiScene, camera); camera.layers.set(0); renderer.autoClear = true;
  requestAnimationFrame(loop);
}

// ================= flow =================
function saveSolo() { if (G && G.kind === 'solo') store.set('rf4_solo', { seed: G.seed, n: G.n, seats: G.seats, subs: G.subs, watched: G.watched, level: G.level }); }
const GLENS = [['glen', 'Glen'], ['loch', 'Loch'], ['pass', 'Pass'], ['two', 'Two glens'], ['moss', 'Moss']];
function seedFor(arch) { let seed = (Math.random() * 1e9) | 0; const want = GLENS.findIndex(g => g[0] === arch); if (want < 0) return seed; while (E.hash(seed, 'arch') % 5 !== want) seed = (seed + 1) % 1e9; return seed; }
function pickGlen(cb) { dialog(`<h2>Which field?</h2><div class="row"><button class="plaque" data-dlg="random" style="flex:1">Random</button></div><div class="row" style="flex-wrap:wrap;margin-top:8px">${GLENS.map(([k, n]) => `<button class="plaque alt" data-dlg="${k}" style="flex:1 1 28%;white-space:nowrap">${n}</button>`).join('')}</div>`, k => cb(k === 'random' ? null : k)); }
const FOES = [['easy', 'Easy'], ['regular', 'Regular'], ['hard', 'Hard']];
function pickFoe(cb) { dialog(`<h2>Select difficulty</h2><div class="row" style="margin-top:8px">${FOES.map(([k, n]) => `<button class="plaque${k === 'regular' ? '' : ' alt'}" data-dlg="${k}" style="flex:1;white-space:nowrap">${n}</button>`).join('')}</div>`, k => cb(k === 'regular' ? undefined : k)); }
function newSolo(nOpp, arch, level) {
  // solo: you are always blue; the bots are dealt the other colours at random
  const n = nOpp + 1, seed = window.RF_SEED || seedFor(arch), cols = ['#3c6ea8', ...teamColors(seed, 6).filter(c => c !== '#3c6ea8')];
  const seats = []; for (let i = 0; i < n; i++) seats.push(i === 0 ? { bot: false, name: 'You', color: cols[0] } : { bot: true, name: BOT_NAMES[i - 1], color: cols[i] });
  return { kind: 'solo', seed, n, me: 0, seats, subs: {}, watched: 0, level };
}
function clearFx() { arrows = []; ravens = []; updateProjectiles(0, 0); }
// ---- the field forming. The engine makes the map in stages (genMapG) and each stage is shown as it is made:
// the hexes rise from the centre out, melt into smooth ground, cloud rolls in and the rain carves the valleys,
// the hollows fill with water, then the real field is built and its plants and trees grow in. Tap to skip.
let intro = null;
const introG = new THREE.Group(); scene.add(introG);
function hexAtXZ(x, z) { const r = z / (S * 1.5), q = x / (S * SQ3) - r / 2; let rq = Math.round(q), rr = Math.round(r); const rs = Math.round(-q - r), dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r); if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; return [rq, rr]; }
const INTRO_COL = { ground: [new THREE.Color('#7e6a48'), new THREE.Color('#75603c'), new THREE.Color('#615845'), new THREE.Color('#6f6a5c')], forest: new THREE.Color('#3f4d2a'), marsh: new THREE.Color('#5d6440') };
function startGame(g) {
  if (window.RF_NOINTRO) return startGame0(g);
  const it = E.genMapG(g.seed, g.n), first = it.next();
  if (first.done) return startGame0(g); // already made: straight in
  introStart(g, it, first.value);
}
function introStart(g, it, snap) {
  anim = null; clearFx(); G = g; G.remote = G.remote || {}; G.report = null;
  mode = 'intro';
  // the whole sequence is full-screen: no controls, and the view framed for no controls from the first frame to the last
  document.body.classList.add('scenic', 'introing');
  ['#home', '#lobby', '#hud', '#camCtl', '#campBtn', '#tray', '#playbar', '#nextIdle', '#clearBtn', '#campSheet'].forEach(id => { const el = $(id); if (el) el.classList.add('hide'); });
  $('#labels').style.visibility = 'hidden'; visList = []; drawArmies([], performance.now()); dirty = true;
  scene.remove(world); world = new THREE.Group(); scene.add(world); stdFlags = [];
  scene.remove(campGroup); campGroup = new THREE.Group(); scene.add(campGroup);
  postMat.uniforms.fOn.value = 0;
  const cells = E.CELLS, n = cells.length, e = snap.e, tt = snap.t;
  const top = new Float32Array(E.W * E.W); cells.forEach(([q, r]) => { const k = E.I(q, r); top[k] = 0.02 + e[k] * HSC + (E.hash(q, r, g.seed) % 9) / 120; });
  const pr = new THREE.InstancedMesh(new THREE.CylinderGeometry(S * 0.985, S * 0.985, 1, 6), new THREE.MeshPhongMaterial({ flatShading: true, shininess: 0, specular: 0x000000, fog: false }), n);
  const col = new THREE.Color();
  cells.forEach(([q, r], i) => { const t = tt[E.I(q, r)]; col.copy(t === E.FOREST ? INTRO_COL.forest : t === E.MARSH ? INTRO_COL.marsh : t === E.HILL ? INTRO_COL.ground[2] : INTRO_COL.ground[0]); col.offsetHSL(0, 0, ((E.hash(q, r, 5) % 9) - 4) / 120); pr.setColorAt(i, col); });
  pr.instanceMatrix.setUsage(THREE.DynamicDrawUsage); introG.add(pr);
  const dayHeld = globalThis.RF_DAYT, T = Object.keys(g.subs || {}).length;
  globalThis.RF_DAYT = dayHeld != null ? dayHeld : Math.min(19, 0.75 + T * 17.75 / Math.max(1, E.MAXTURNS - 2));
  intro = { dayHeld, g, it, phase: 'hexes', time: 0, pr, top, tt, cover: 0, coverT: 0, rain: 0, rainT: 0, k: 0, dur: 1, cur: null, from: null, to: null, mesh: null, water: null };
  // the camera stands low at the foot of the main valley and looks up it, so the river forms coming toward you
  hgrid = new Float32Array(GN * GN);
  const L = (snap.lines || []).filter(l => l && l.length > 1).sort((a, b) => b.length - a.length)[0];
  let az = 0.6, tx = 0, tz = 0;
  if (L) { let A = L[0], B = L[L.length - 1]; if (e[E.I(A[0], A[1])] > e[E.I(B[0], B[1])]) [A, B] = [B, A];
    const [ax, azz] = hx(A[0], A[1]), [bx, bz] = hx(B[0], B[1]), M = L[L.length >> 1], [mx, mz] = hx(M[0], M[1]);
    az = Math.atan2(ax - bx, azz - bz); tx = mx * 0.5; tz = mz * 0.5; }
  cam.spin = false; cam.tx = tx; cam.tz = tz; cam.az = az; cam.el = 0.24; cam.dist = 15; layout();
  intro.az0 = az;
  introPrisms(0);
}
const IM = new THREE.Matrix4(), IQ = new THREE.Quaternion(), IV = new THREE.Vector3(), IS = new THREE.Vector3();
function introPrisms(time) {
  const I = intro; let done = true;
  E.CELLS.forEach(([q, r], i) => {
    const [x, z] = hx(q, r), d = E.hd(q, r, 0, 0) / E.R, f = Math.min(1, Math.max(0, (time - d * 1.1) / 0.45)), ef = 1 - Math.pow(1 - f, 3);
    if (f < 1) done = false;
    const h = I.top[E.I(q, r)] * ef, base = -0.4;
    IM.compose(IV.set(x, (h + base) / 2, z), IQ.identity(), IS.set(1, Math.max(0.001, h - base) * (f > 0 ? 1 : 0.001), 1)); I.pr.setMatrixAt(i, IM);
  });
  I.pr.instanceMatrix.needsUpdate = true; return done;
}
// the preview ground: the fine grid itself, its heights eased from one stage to the next
function introMesh(s) {
  const I = intro, N = GN * GN, P = new Float32Array(N * 3), C = new Float32Array(N * 3), idx = new Uint32Array((GN - 1) * (GN - 1) * 6);
  for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) { const k = iz * GN + ix; P[k * 3] = AX[ix]; P[k * 3 + 2] = AX[iz]; }
  const near = new Uint8Array(N).fill(1);
  let j = 0; for (let iz = 0; iz < GN - 1; iz++) for (let ix = 0; ix < GN - 1; ix++) { const a = iz * GN + ix; if (!(near[a] && near[a + 1] && near[a + GN] && near[a + GN + 1])) continue; idx[j++] = a; idx[j++] = a + GN; idx[j++] = a + 1; idx[j++] = a + 1; idx[j++] = a + GN; idx[j++] = a + GN + 1; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(new THREE.BufferAttribute(idx.subarray(0, j), 1));
  const mesh = new THREE.Mesh(geo, introPaintMat()); mesh.frustumCulled = false; introG.add(mesh);
  // which hex each point lies in, for the stepped start and the forest and bog tints
  const hk = new Int32Array(N).fill(-1);
  for (let k = 0; k < N; k++) { const [q, r] = hexAtXZ(AX[k % GN], AX[(k / GN) | 0]); if (E.inB(q, r)) hk[k] = E.I(q, r); }
  const stepped = new Float32Array(N); for (let k = 0; k < N; k++) stepped[k] = hk[k] >= 0 ? I.top[hk[k]] : 0;
  for (let k = 0; k < N; k++) P[k * 3 + 1] = stepped[k];
  geo.computeVertexNormals();
  I.mesh = mesh; I.hk = hk; I.near = near; I.cur = stepped.slice(); I.hg = new Float32Array(N); hgrid = I.hg; introHg();
  return stepped;
}
// what the camera and the rain see as ground: the field, with the hills beyond flattened away (the camera would otherwise climb over them)
function introHg() { const I = intro; I.hg.set(I.cur); }
// the preview ground's material: plain earth colours, and a front that, once the real field is built, washes the paint across it:
// behind the front the preview is gone and the painted field shows, with a darker wet edge where the wash has just run
const introFront = { value: -99 };
function introPaintMat() {
  // drawn just in front of the built field's ground, so it covers it until the wash has passed
  return introWashify(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
}
function introWashify(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uFront = introFront;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFront; varying vec3 vWp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nz = sin(vWp.x * 1.3 + 0.7) * sin(vWp.z * 1.1) * 0.8 + sin(vWp.x * 0.37 + vWp.z * 0.52) * 1.6 + sin(vWp.x * 3.1 - vWp.z * 2.7) * 0.25;
        float dd = length(vWp.xz) + nz - uFront;
        if (dd < 0.0) discard;
        diffuseColor.rgb *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 1.4, dd));`);
  };
  return m;
}
function introColour(h) {
  const I = intro, C = I.mesh.geometry.attributes.color.array, G4 = INTRO_COL.ground, c = new THREE.Color();
  for (let k = 0; k < GN * GN; k++) {
    const v = h[k], f = Math.min(2.999, Math.max(0, (v - 0.05) / 0.45)), i = Math.floor(f); c.copy(G4[i]).lerp(G4[i + 1], f - i);
    const hk = I.hk[k]; if (hk >= 0) { const t = I.tt[hk]; if (t === E.FOREST) c.lerp(INTRO_COL.forest, 0.6); else if (t === E.MARSH) c.lerp(INTRO_COL.marsh, 0.45); }
    C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
  }
  I.mesh.geometry.attributes.color.needsUpdate = true;
}
function introWater(s) {
  const I = intro, N = GN * GN, P = new Float32Array(N * 3), idx = I.mesh.geometry.index;
  for (let k = 0; k < N; k++) { P[k * 3] = AX[k % GN]; P[k * 3 + 2] = AX[(k / GN) | 0]; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx);
  const w = new THREE.Mesh(geo, introWashify(new THREE.MeshPhongMaterial({ color: '#2f3a3c', flatShading: true, shininess: 40, specular: 0x556066, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))); w.frustumCulled = false; introG.add(w);
  I.water = w; I.lake = Int32Array.from(s.lake); I.lv = Float32Array.from(s.lv);
}
// pull the next stage from the generator (this is where the work happens) and set up how it is shown
function introAdvance() {
  const I = intro, r = I.it.next();
  if (r.done) { recompute(); I.bw = buildWorldG(G.res.map); I.phase = 'build'; return; }
  const s = r.value;
  if (s.stage === 'tick') return; // part of a long step: carry on next frame, the view stays as it is
  I.from = I.cur ? I.cur.slice() : null; I.k = 0;
  if (s.stage === 'ground') { I.from = introMesh(s); I.to = Float32Array.from(s.h); I.dur = 1.1; I.pr.visible = false; }
  else if (s.stage === 'valleys') { I.to = Float32Array.from(s.h); I.dur = 0.2; I.coverT = 1; I.rainT = 0.8; }
  else if (s.stage === 'erosion') { I.to = Float32Array.from(s.h); I.dur = 0.017; I.rainT = 1; }
  else if (s.stage === 'silt') { I.to = Float32Array.from(s.h); I.dur = 0.1; I.rainT = 0.7; }
  else if (s.stage === 'lakes') { I.to = Float32Array.from(s.h); I.dur = 1.4; introWater(s); I.rainT = 0.2; }
  else { I.to = I.from; I.dur = 0.01; }
  introColour(I.to); I.phase = 'morph';
}
function introWaterTick(dt) {
  const I = intro; if (!I.water || (I.water.userData.f || 0) >= 1 && I.water.userData.done) return;
  const N = GN * GN, W = I.water.geometry.attributes.position.array, wf = I.water.userData.f = Math.min(1, (I.water.userData.f || 0) + dt / 1.4);
  for (let k = 0; k < N; k++) W[k * 3 + 1] = I.lake[k] >= 0 ? I.cur[k] + (I.lv[k] - I.cur[k]) * wf : I.cur[k] - 0.3;
  I.water.geometry.attributes.position.needsUpdate = true; if (wf >= 1) I.water.userData.done = true;
}
function introTick(now, dt) {
  const I = intro; I.time += dt;
  cam.az = I.az0 + Math.sin(I.time * 0.12) * 0.18;
  I.cover += (I.coverT - I.cover) * Math.min(1, dt * 2.7); I.rain += (I.rainT - I.rain) * Math.min(1, dt * 4.5);
  skyU.cover.value = I.cover; rainTick(now, I.rain * 1.8); waterU.wet.value = I.rain;
  if (I.phase === 'hexes') { if (introPrisms(I.time) && I.time > 0.4) introAdvance(); return; }
  if (I.phase === 'build') {
    // the real field is put together a few milliseconds at a time, out of sight under the preview, while the water keeps rising
    const t0 = performance.now(); let r;
    do { r = I.bw.next(); world.visible = false; } while (!r.done && performance.now() - t0 < 9);
    introWaterTick(dt);
    if (r.done) { world.visible = true; introFinish(); }
    return;
  }
  if (I.phase !== 'morph') return;
  I.k = Math.min(1, I.k + dt / I.dur); const f = I.k * I.k * (3 - 2 * I.k), P = I.mesh.geometry.attributes.position.array, N = GN * GN;
  for (let k = 0; k < N; k++) { const v = I.from[k] + (I.to[k] - I.from[k]) * f; I.cur[k] = v; P[k * 3 + 1] = v; }
  I.mesh.geometry.attributes.position.needsUpdate = true;
  if ((I.nf = (I.nf || 0) + 1) % 3 === 0 || I.k >= 1) { I.mesh.geometry.computeVertexNormals(); introHg(); }
  introWaterTick(dt);
  if (I.k >= 1) introAdvance();
}
// the field is made: build the real one in place of the preview, then let it grow in as the weather clears
function introFinish() {
  const I = intro;
  introG.remove(I.pr); I.pr.geometry.dispose(); I.pr.material.dispose();
  $('#labels').style.visibility = ''; mode = 'home';
  const c0 = { tx: cam.tx, tz: cam.tz, az: cam.az, el: cam.el, dist: cam.dist };
  startGame0(I.g);
  const c1 = { tx: cam.tx, tz: cam.tz, az: cam.az, el: cam.el, dist: cam.dist }; Object.assign(cam, c0); cam.spin = false;
  // the battalions wait too: they muster at the very end, once the field has grown in
  const units = visList.slice(); units.forEach(u => { u.scale = 0.001; }); dirty = true;
  Object.values(OV).forEach(o => { if (o && o.isObject3D) o.visible = false; });
  const [fx, fz] = [c1.tx, c1.tz]; units.sort((a, b) => Math.hypot(a.wx - fx, a.wz - fz) - Math.hypot(b.wx - fx, b.wz - fz));
  let da = Math.atan2(Math.sin(c1.az - c0.az), Math.cos(c1.az - c0.az)); if (Math.abs(da) < 1.2) da += (da < 0 ? -1 : 1) * 1.2;
  // the built field waits under the preview with only its ground and water showing; everything standing on it comes in after the paint
  const hidden = []; world.children.forEach(o => { if (o !== terrain && !(lastC && o.geometry === lastC.wgeo) && o.visible) { o.visible = false; hidden.push(o); } });
  if (campGroup.visible) { campGroup.visible = false; hidden.push(campGroup); }
  if (I.mesh) I.mesh.position.y = 0.04;
  introFront.value = -3; waterU.wash.value = -3;
  intro = { phase: 'paint', time: 0, mesh: I.mesh, water: I.water, dayHeld: I.dayHeld, hidden, units, cover: I.cover, coverT: 0.6, rain: I.rain, rainT: 0, c0, c1, da, az0: cam.az };
}
function introStartGrow() {
  const I = intro;
  [I.mesh, I.water].forEach(o => { if (o) { introG.remove(o); o.geometry.dispose(); o.material.dispose(); } });
  I.hidden.forEach(o => { o.visible = true; });
  // grow: every instanced plant, tree and rock scales up from nothing, the centre first
  const grow = [];
  world.traverse(o => { if (o.isInstancedMesh && o.count) { const list = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, IM); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); IM.decompose(p, q, s); list.push([p, q, s, Math.hypot(p.x, p.z)]); } grow.push([o, list]); } });
  Object.assign(I, { phase: 'grow', time: 0, grow, coverT: 0 });
  introGrow(0);
}
function introGrow(time) {
  let done = true;
  for (const [o, list] of intro.grow) {
    list.forEach(([p, q, s, d], i) => { const f = Math.min(1, Math.max(0, (time - d / 14 * 1.2) / 0.6)), ef = f < 1 ? 1 - Math.pow(1 - f, 3) * (1 + 1.6 * f) : 1; if (f < 1) done = false; IM.compose(p, q, IS.copy(s).multiplyScalar(Math.max(0.001, ef))); o.setMatrixAt(i, IM); });
    o.instanceMatrix.needsUpdate = true;
  }
  return done;
}
function introGrowTick(now, dt) {
  const I = intro; I.time += dt;
  I.cover += (I.coverT - I.cover) * Math.min(1, dt * 0.7); I.rain += (I.rainT - I.rain) * Math.min(1, dt * 1.2);
  skyU.cover.value = I.cover; if (I.rain > 0.02) rainTick(now, I.rain);
  if (I.phase === 'paint') {
    cam.az = I.az0 + Math.sin(I.time * 0.12) * 0.05;
    introFront.value = -3 + I.time * 17; waterU.wash.value = introFront.value;
    if (introFront.value > 28) { waterU.wash.value = 999; I.c0.az = cam.az; introStartGrow(); }
    return;
  }
  // no cut: the camera orbits round and comes down onto your camp while the field grows in
  { const f = Math.min(1, I.time / 4), s = f * f * (3 - 2 * f), z = 1 - Math.pow(1 - f, 2.2);
    cam.tx = I.c0.tx + (I.c1.tx - I.c0.tx) * s; cam.tz = I.c0.tz + (I.c1.tz - I.c0.tz) * s; cam.az = I.c0.az + I.da * s; cam.el = I.c0.el + (I.c1.el - I.c0.el) * s; cam.dist = I.c0.dist + (I.c1.dist - I.c0.dist) * z; }
  // as the camera comes down, each battalion springs up out of the ground in a puff of dust, nearest your camp first
  const T0 = 2.8, STEP = 0.14; let all = true;
  I.units.forEach((u, i) => { const f = Math.min(1, Math.max(0, (I.time - T0 - i * STEP) / 0.5)); if (f < 1) all = false;
    if (f > 0 && !u._up) { u._up = 1; burst(new THREE.Vector3(u.wx, unitH(u.wx, u.wz) + 0.08, u.wz), '#cdb98e', 12, 1.1); }
    const c = 1.7, b = f - 1; u.scale = Math.max(0.001, f >= 1 ? 1 : 1 + (c + 1) * b * b * b + c * b * b); });
  dirty = true;
  postMat.uniforms.fOn.value = Math.min(1, Math.max(0, (I.time - 2) / 2));
  if (introGrow(I.time) && I.time > 4 && all) introDone();
}
// a tap skips to the end
function introSkip() {
  if (!intro) return;
  if (intro.phase !== 'paint' && intro.phase !== 'grow') { if (intro.phase !== 'build') { let r; do { r = intro.it.next(); } while (!r.done); recompute(); intro.bw = buildWorldG(G.res.map); } let r; do { r = intro.bw.next(); } while (!r.done); world.visible = true; introFinish(); }
  if (intro.phase === 'paint') introStartGrow();
  introGrow(99); introDone();
}
function introDone() { waterU.wash.value = 999; postMat.uniforms.fOn.value = 1; if (intro.dayHeld == null) delete globalThis.RF_DAYT; else globalThis.RF_DAYT = intro.dayHeld; skyU.cover.value = 0; Object.assign(cam, intro.c1); (intro.units || []).forEach(u => { u.scale = 1; }); dirty = true; Object.values(OV).forEach(o => { if (o && o.isObject3D) o.visible = true; }); intro = null; document.body.classList.remove('scenic', 'introing'); layout(); }
{ const st = document.createElement('style'); st.textContent = 'body.introing #campSheet,body.introing #dialog,body.introing #scenicExit{display:none!important}'; document.head.appendChild(st); }
addEventListener('pointerdown', () => { if (intro) introSkip(); }, true);
function startGame0(g) {

  anim = null; clearFx(); G = g; G.remote = G.remote || {}; G.report = null;
  recompute(); buildWorld(G.res.map); setupCamps(cur()); setFlags(cur().obj, cur().ham);
  cam.spin = false; cam.el = 1.0; layout(); focusCamp(Math.max(0, G.me));
  catchUp();
}
function catchUp() {
  const ts = G.res.turns;
  if (ts.length > G.watched) {
    const i = ts.length - 1; G.watched = ts.length; saveWatched();
    setupCamps(G.res.states[i + 1]);
    playTurn(ts[i], G.res.states[i], () => afterTurn(ts[i], G.res.states[i]));
  } else { setupCamps(cur()); showStatic(stateFrame(cur())); setFlags(cur().obj, cur().ham); nextPhase(); }
}
function saveWatched() { if (G.kind === 'solo') saveSolo(); else store.set('rf3_w_' + G.code, G.watched); }
function afterTurn(res, prev) {
  G.report = null; let headline = '';
  const me = G.me;
  if (me >= 0) {
    const now = res.state, losses = {};
    prev.units.filter(u => u.seat === me).forEach(u => { const n = now.units.find(x => x.id === u.id); if (n && u.str - n.str > 0) losses[u.id] = u.str - n.str; });
    G.losses = losses;
    const vis = E.visibility(curMap, now.units, me, E.CAMPS[now.players[me].camp], now.obj, now.players[me].relics);
    const near = (x, y) => vis.cells.has(E.I(x, y));
    scars = []; const myBroke = [], myFell = []; let foeBroke = 0, foeFell = 0;
    res.frames.forEach(f => {
      (f.mor || []).forEach(e => { if (!e.rout) return; const u = f.units.find(x => x.id === e.id); if (!u) return; if (u.seat === me) { myBroke.push(captainOf(u.id)); scars.push({ x: u.x, y: u.y, text: captainOf(u.id) + ' broke' }); } else { foeBroke++; if (near(u.x, u.y)) scars.push({ x: u.x, y: u.y, text: 'enemy broke' }); } });
      (f.dead || []).forEach(d => { if (d.seat === me) { myFell.push(captainOf(d.id)); scars.push({ x: d.x, y: d.y, text: captainOf(d.id) + ' fell' }); } else { foeFell++; if (near(d.x, d.y)) scars.push({ x: d.x, y: d.y, text: 'enemy destroyed' }); } });
    });
    const parts = [];
    now.obj.forEach((o, i) => { if (o !== prev.obj[i] && o === me) parts.push(`took the ${curMap.objNames[i]}`); if (o !== prev.obj[i] && prev.obj[i] === me) parts.push(`lost the ${curMap.objNames[i]}`); });
    if (foeBroke) parts.push(`${foeBroke} enemy battalion${foeBroke > 1 ? 's' : ''} broke`);
    if (foeFell) parts.push(`${foeFell} destroyed`);
    if (myBroke.length) parts.push(`${myBroke.join(', ')} broke`);
    if (myFell.length) parts.push(`${myFell.join(', ')} fell`);
    const r = res.report[me]; parts.push(`+${r.gold} silver${r.vp ? `, +${r.vp} glory` : ''}`);
    headline = `<b>Turn ${now.turn}:</b> ` + parts.join(' · ') + '.';
  }
  nextPhase(); syncMarks();
  if (headline) coachFlash(headline, 'ok', 6500);
}
function nextPhase() {
  const st = cur();
  if (st.winner >= 0) { setMode('over'); return; }
  if (G.me < 0 || st.players[G.me].out) { setMode('wait'); return; }
  freshPlan();
  if (G.kind === 'online' && getSub(st.turn + 1, G.me)) setMode('wait'); else setMode('plan');
}
function buildSub() {
  const sub = { clan: G.plan.clan || null, forks: (G.plan.forks || []).slice(), buys: G.plan.buys.slice(), relics: (G.plan.relics || []).slice(), refill: (G.plan.refill || []).slice(), orders: {} };
  if (G.plan.musterAt >= 0 && (cur().ham || [])[G.plan.musterAt] === G.me) sub.musterAt = G.plan.musterAt;
  for (const id in G.plan.orders) { const o = G.plan.orders[id]; if (hasOrder(o)) sub.orders[id] = o.k === 'walk' ? { k: 'walk', p: o.p } : o.k === 'attack' ? (o.p && o.p.length ? { k: 'attack', c: o.c, p: o.p } : { k: 'attack', c: o.c }) : Object.assign(o.f != null ? { k: 'hold', f: o.f } : { k: 'hold' }, o.w ? { w: o.w } : {}); }
  return sub;
}
// the Send button's raven, carrying the orders rolled up in its feet
const RAVEN = '<svg class="rv" viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M23 11.7L20.3 9.8 18.7 9.1 16.9 9.8 14.7 9.8 12.4 6.1 10.4 2.2 9.7 3.6 9 1.6 8.4 3.9 7.3 2.4 7.2 4.6 5.9 3.8 6.7 6 8.9 10.2 6.4 10.8 2.4 10 1 11.8 2.4 13.6 6.4 13.2 10 14.3 14.8 14 17.8 13 19.6 12.3 21 12.1z"/><path class="s" d="M11.6 14.2l.3 2.4M14.2 14l.1 2.5"/><rect class="f" x="8.2" y="16.4" width="9.4" height="3.6" rx="1.8"/></svg>';
const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/></svg>';
function incomeOf(pp) { const st = cur(); return E.INCOME + (st.ham || []).filter(o => o === G.me).length * E.HAM_GOLD; }
const INC_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-3-6.2M20 4v4h-4"/></svg>';
const purse = (gold, inc) => `${COIN}<b>${gold}</b><span class="inc${inc < 0 ? ' neg' : ''}">${INC_I}${inc < 0 ? '−' + -inc : '+' + inc}</span>`;
function campOptions() {
  const st = cur(), pp = plannedPlayer(), mine = st.units.filter(u => u.seat === G.me);
  const cap = E.armyCap(st, G.me), left = E.recruitsPer(pp) - G.plan.buys.length, room = cap - mine.length - G.plan.buys.length;
  const recruit = left > 0 && room > 0 ? [...E.LKEYS, 'clan'].flatMap(l => E.recruitsOf(pp, l)).filter(ty => pp.gold >= E.UNITS[ty].cost) : [];
  const build = E.TYPES.filter(ty => (E.canFork(pp, ty) || E.canElite(pp, ty)) && pp.gold >= E.unlockCost(ty));
  const refill = st.units.filter(u => u.seat === G.me && !(G.plan.refill || []).includes(u.id) && E.canRefill(curMap, st, u) && pp.gold >= E.refillCost(u));
  return { clan: !pp.clan, gold: pp.gold, recruit, build, refill, queued: (G.plan.forks || []).length + G.plan.buys.length + (G.plan.refill || []).length + (G.plan.relics || []).length, full: room <= 0 };
}
const campWaiting = () => { const c = campOptions(); return !G.plan.campSeen && (c.clan || c.recruit.length || c.build.length || c.refill.length); };
function idleUnits() { return cur().units.filter(u => u.seat === G.me && !u.rout && !hasOrder(G.plan.orders[u.id])); }
function trySubmit() {
  const idle = idleUnits();
  if (idle.length) {
    dialog(`<h2>${idle.length} battalion${idle.length > 1 ? 's have' : ' has'} no orders</h2>
      <p>${idle.map(u => esc(unitName(u))).join(', ')} will hold where ${idle.length > 1 ? 'they stand' : 'it stands'}.</p>
      <div class="row"><button class="plaque alt" data-dlg="review">Give orders</button><button class="plaque" data-dlg="send">Send anyway</button></div>`,
      k => { if (k === 'send') submit(); else if (k === 'review') selectUnit(idle[0].id, true); });
    return;
  }
  if (campWaiting()) {
    const c = campOptions();
    dialog(`<h2>${c.clan ? 'No clan chosen' : c.gold + ' silver unspent'}</h2>
      <p>${c.clan ? 'You have not chosen your clan yet.' : c.recruit.length ? 'You can recruit ' + c.recruit.map(ty => E.UNITS[ty].name).join(', ') + '.' : 'You can fork into ' + c.build.map(k => E.UNITS[k].name).join(', ') + '.'}</p>
      <div class="row"><button class="plaque alt" data-dlg="camp">Go to camp</button><button class="plaque" data-dlg="send">Send anyway</button></div>`,
      k => { if (k === 'send') submit(); else if (k === 'camp') openCamp(); });
    return;
  }
  submit();
}
async function submit() {
  const t = cur().turn + 1, sub = buildSub();
  forecast = null;
  if (G.kind === 'solo') { G.subs[t + ':' + G.me] = sub; recompute(); saveSolo(); catchUp(); return; }
  const g = G, Lb = online.lobby, btn = $('#goBtn'); if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
  const slow = setTimeout(() => toast('Still sending. Keep the game open.'), 9000);
  try {
    const raw = JSON.stringify(sub), again = (online.sent[online.uid] | 0) >= t;
    const alive = g.seats.filter((s, i) => !s.bot && !cur().players[i].out).map(s => s.uid);
    if (again) { if (await online.net.rewrite(g.code, online.uid, t, raw, alive)) keepOrders(g, t, { [online.uid]: raw }); else toast('Too late. Everyone has sent.'); }
    else { await online.net.send(g.code, online.uid, [[t, raw]]); keepOrders(g, t, { [online.uid]: raw }); online.sent[online.uid] = Math.max(online.sent[online.uid] | 0, t); }
    if (G !== g) return;
    recompute();
    if (G.res.turns.length > G.watched) catchUp(); else { setMode('wait'); if (Lb && Lb.poke) Lb.poke(); }
  } catch (e) { if (G === g) { coachFlash('Could not send. Try again.', 'warn'); if (btn) { btn.disabled = false; btn.textContent = 'Send'; } } }
  finally { clearTimeout(slow); }
}
function buildReport(res, prev) {
  const me = G.me; if (me < 0) return null;
  const r = res.report[me], lines = [];
  const all = new Map(); prev.units.forEach(u => all.set(u.id, u)); res.frames.forEach(f => f.units.forEach(u => all.set(u.id, u)));
  const nm = id => { const u = all.get(id); return u ? unitName(u) : 'a battalion'; };
  const list = hs => hs.map(h => nm(h.id) + ' (−' + h.dmg + ')').join(', ');
  for (const f of res.frames) {
    if (f.kind === 'move') for (const e of f.ev) {
      if (e.type === 'zoc') { const h = all.get(e.id), v = all.get(e.tgt); if (h && v && h.seat === me) lines.push(['hold', `${nm(e.id)} stopped ${nm(e.tgt)} (−${e.dmg}).`]); else if (h && v && v.seat === me) lines.push(['hold', `${nm(e.tgt)} were stopped by ${nm(e.id)} (−${e.dmg}).`]); continue; }
      if (e.type !== 'land') continue;
      const a = all.get(e.id); if (!a) continue;
      const foes = e.hits.filter(h => all.get(h.id) && all.get(h.id).seat !== a.seat), onMe = e.hits.filter(h => all.get(h.id) && all.get(h.id).seat === me);
      if (a.seat === me) lines.push(['volley', foes.length ? `${nm(e.id)} loosed as their target came in range and hit ${list(foes)}.` : `${nm(e.id)} loosed as their target came in range, but it had moved on.`]);
      else if (onMe.length) lines.push(['volley', `${nm(e.id)} caught ${list(onMe)} on the march.`]);
    }
    if (f.kind === 'volley') for (const sh of f.shots) {
      const a = all.get(sh.id); if (!a) continue;
      const foes = sh.hits.filter(h => all.get(h.id) && all.get(h.id).seat !== a.seat), onMe = sh.hits.filter(h => all.get(h.id) && all.get(h.id).seat === me);
      if (a.seat === me) lines.push(['volley', sh.miss ? (sh.miss === 'range' ? `${nm(sh.id)} closed in, but their target is still out of bow range.` : `${nm(sh.id)} held their arrows (${sh.miss === 'engaged' ? 'locked in melee' : 'target gone'}).`) : foes.length ? `${nm(sh.id)} shot ${list(foes)}.` : `${nm(sh.id)} loosed into empty ground.`]);
      else if (onMe.length) lines.push(['volley', `${nm(sh.id)} rained arrows on ${list(onMe)}.`]);
    }
    if (f.kind === 'melee') for (const s of f.strikes) { const a = all.get(s.id), b = all.get(s.tgt); if (a && b && (a.seat === me || b.seat === me)) lines.push(['chase', `${nm(s.id)} ${s.charge ? 'charged' : 'struck'} ${nm(s.tgt)}: −${s.dmg}.`]); }
    if (f.dead) for (const d of f.dead) lines.push([d.seat === me ? 'clear' : 'check', `${nm(d.id)} were routed.`]);
    if (f.kind === 'score') (f.ham || []).forEach((o, i) => { if (o !== f.hamBefore[i] && (o === me || f.hamBefore[i] === me)) lines.push(['hold', o === me ? `You took ${curMap.hamNames[i]}.` : `${curMap.hamNames[i]} fell to ${nameOf(o)}.`]); });
    if (f.kind === 'score') f.obj.forEach((o, i) => { if (o !== f.before[i] && (o === me || f.before[i] === me)) lines.push(['hold', o === me ? `You took the ${curMap.objNames[i]}.` : `You lost the ${curMap.objNames[i]} to ${nameOf(o)}.`]); });
  }
  return { turn: res.state.turn, r, lines: lines.slice(0, 12) };
}

// ================= UI =================
let toastT = 0, coachT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), 2600); }
function setCoach(text, icon, cls) {
  const c = $('#coach'); c.className = 'paper' + (cls ? ' ' + cls : '');
  $('#coachIcon').innerHTML = icon ? svgI(icon) : ''; $('#coachText').innerHTML = text; $('#coachAct').classList.add('hide');
}
function coachFlash(text, kind, ms) { clearTimeout(coachT); setCoach(text, kind === 'warn' ? 'info' : 'check', kind || 'ok'); $('#coach').classList.remove('hide'); coachT = setTimeout(() => { coachT = 0; renderCoach(); }, ms || 2600); }
function renderCoach() {
  if (coachT) return;
  const c = $('#coach');
  c.classList.add('hide');
}
function refresh() { renderTray(); updateOverlays(); syncLabels(); renderCoach(); const clb = $('#clearBtn'); if (clb) clb.classList.toggle('hide', !(mode === 'plan' && G && G.me >= 0 && G.sel != null)); }
function setMode(m) {
  mode = m;
  $('#home').classList.toggle('hide', m !== 'home');
  $('#lobby').classList.toggle('hide', m !== 'lobby');
  const inGame = ['plan', 'play', 'wait', 'over'].includes(m);
  $('#hud').classList.toggle('hide', !inGame);
  $('#camCtl').classList.toggle('hide', !inGame);
  $('#campBtn').classList.toggle('hide', !(m === 'plan' && G && G.me >= 0));
  { const clb = $('#clearBtn'); if (clb && m !== 'plan') clb.classList.add('hide'); }
  if (m !== 'plan') $('#nextIdle').classList.add('hide');
  $('#tray').classList.toggle('hide', !['plan', 'wait', 'over'].includes(m));
  $('#playbar').classList.toggle('hide', m !== 'play');
  if (m !== 'plan') $('#campSheet').classList.add('hide');
  if (gridLines) gridLines.material.opacity = m === 'plan' ? 0.3 : 0.14;
  if (['plan', 'wait', 'over'].includes(m)) renderTray();
  if (inGame) renderHud();
  renderCoach(); updateOverlays(); syncLabels(); syncMarks(); layout();
}
function renderHud() {
  if (!G || G.demo) return;
  const st = cur(), playing = mode === 'play' && anim, shown = playing ? anim.res.state : st;
  { const t = playing ? anim.res.state.turn : st.turn + (st.winner >= 0 ? 0 : 1), tb = $('#turnBadge'); if (tb._t !== t) { tb._t = t; tb.innerHTML = clockFace(t, E.MAXTURNS); tb.setAttribute('aria-label', `Turn ${t} of ${E.MAXTURNS}`); } }
  const objNow = playing ? ((anim.steps[anim.i] && anim.steps[anim.i].A.obj) || anim.prev.obj) : st.obj;
  $('#objs').innerHTML = curMap.objNames.map((n, i) => `<div class="obj paper" style="--c:${objNow[i] >= 0 ? esc(colorOf(objNow[i])) : '#f3ead2'}" title="${n}: ${objNow[i] >= 0 ? esc(nameOf(objNow[i])) : 'unclaimed'}"><i></i><em>${svgI(curMap.objPerk[i] === 'tower' ? 'eye' : 'march')}</em><span>${n.replace('Old ', '')}</span></div>`).join('');
  const me = G.me >= 0 ? shown.players[G.me] : null;
  if (!(playing && anim.scoreShown)) $('#standBtn').innerHTML = me ? `★ ${playing && anim.prev.players[G.me] ? anim.prev.players[G.me].vp : me.vp}/${E.WIN_VP}` : 'Standings';
  const cb = $('#campHud'); cb.classList.toggle('hide', !(mode === 'plan' && G.me >= 0));
  if (G.me >= 0 && mode === 'plan') {
    const pp = plannedPlayer(), inc = incomeOf(pp);
    // camp lives here: tent + purse; the gold ! (like an idle unit's) until you've looked in this turn, else what's queued
    cb.innerHTML = purse(pp.gold, inc);
    cb.setAttribute('aria-label', `${pp.gold} silver now, ${inc} more next turn. Open camp`);
    // the camp button, bottom left: gold with the idle ! until you've looked in this turn, else the count of what's queued
    const co = campOptions(), cw = campWaiting(), kb = $('#campBtn');
    kb.innerHTML = `${svgI('tent')}${cw ? '<span class="og idle">!</span>' : co.queued ? `<span class="og">${co.queued}</span>` : ''}`;
    kb.classList.toggle('wait', !!cw);
    kb.setAttribute('aria-label', `Base camp${cw ? ', not visited this turn' : ''}`);
  }
}
function unitById(id) { return cur().units.find(u => u.id === id); }
const DIRNAME = ['east', 'north-east', 'north-west', 'west', 'south-west', 'south-east'];
function moraleWord(u) { const m = u.mor == null ? E.morMax(cur(), u) : Math.round(u.mor); return u.rout ? 'Routing' : m < E.WAVER ? 'Wavering' : m < E.morMax(cur(), u) * 0.6 ? 'Shaken' : 'Steady'; }
function engagedWith(u) { return cur().units.filter(v => v.seat !== u.seat && !v.rout && E.hd(u.x, u.y, v.x, v.y) === 1); }
function previewStrike(u, T) {
  const st = cur(), pp = plannedPlayer(), o = G && G.plan && G.plan.orders[u.id];
  // a drawn attack route is what the battalion will march, so the odds (flank, charge run-up) come from its end
  const pre = o && o.k === 'attack' && o.c === T.id && o.p && o.p.length && E.hd(o.p[o.p.length - 1][0], o.p[o.p.length - 1][1], T.x, T.y) === 1 ? o.p : chasePreview(u, T);
  const from = pre.length ? pre[pre.length - 1] : [u.x, u.y];
  const side = E.sideOf(T, from[0], from[1]), charge = !!E.UNITS[u.type].charge && pre.length >= 2;
  const braced = E.UNITS[T.type].pike && E.braceSide(T, side) ? E.UNITS[T.type].pike : 0;
  const mineR = E.meleeCalc(curMap, Object.assign({}, u, { x: from[0], y: from[1] }), T, { attack: true, charge, braced: charge && braced, side, pa: pp, pb: st.players[T.seat] });
  const back = E.meleeCalc(curMap, T, Object.assign({}, u, { x: from[0], y: from[1] }), { side: 'front', brace: braced && charge, pa: st.players[T.seat], pb: pp });
  return { side, charge, braced: braced && charge, mine: mineR, back, from };
}
// what standing at a hex will win: the star or coin of every site within 1 hex
function siteTags(at) {
  if (!at) return [];
  const out = [];
  curMap.objs.forEach(([q, r], i) => { if (E.hd(q, r, at[0], at[1]) <= 1) out.push(`<span class="pill good sitep">★ ${esc(curMap.objNames[i])}</span>`); });
  (curMap.hamlets || []).forEach(([q, r], i) => { if (E.hd(q, r, at[0], at[1]) <= 1) out.push(`<span class="pill good sitep">${COIN} ${esc(curMap.hamNames[i])}</span>`); });
  return out;
}
function renderTray() {
  $('#tray').classList.remove('bare');
  const d = $('#tray'), st = cur();
  if (mode === 'plan') {
    const mine = st.units.filter(u => u.seat === G.me), u = G.sel && unitById(G.sel), myCol = colorOf(G.me);
    const nOrd = mine.filter(x => x.rout || hasOrder(G.plan.orders[x.id])).length;
    let card = '';
    if (G.report) {
      const rp = G.report, r = rp.r;
      const head = [r.gold ? `${r.gold > 0 ? '+' : '−'}${Math.abs(r.gold)} silver` : '', r.vp ? `+${r.vp} glory` : '', r.kills ? `${r.kills} enemy routed` : '', r.musterHam ? `${r.musterHam} mustered at a hamlet` : '', r.musterBlocked ? `${r.musterBlocked} sent to camp (hamlet threatened)` : '', r.vets ? `${r.vets} earned veteran marks` : '', r.lost ? `${r.lost} of yours lost` : '', r.recruited ? `${r.recruited} mustered` : '', r.refilled ? `${r.refilled} men reinforced` : '', r.built.length ? `Gained ${r.built.map(k => E.UNITS[k] ? E.UNITS[k].name : E.RELICS[k].name).join(', ')}` : ''].filter(Boolean);
      card = `<div class="cmd"><div class="chead"><h3 style="flex:1">Dispatches · turn ${rp.turn}</h3><button class="nx" id="replayBtn">Watch again</button><button class="plaque" id="ordersBtn">Continue</button></div>
        <div class="pv">${head.map(h => `<span class="pill">${h}</span>`).join('')}</div>
        <div class="rep">${rp.lines.length ? rp.lines.map(([i, t]) => `<div><i>${svgI(i, ' style="width:16px;height:16px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round"')}</i><span>${esc(t)}</span></div>`).join('') : '<div><i></i><span>A quiet turn. No blows were struck near your men.</span></div>'}</div></div>`;
    } else if (G.campCard) {
      const c = campOptions(), idle = idleUnits().length;
      const can = [...c.recruit.map(ty => `<span class="pill good">${svgI(ty, ' class="pi"')}${E.UNITS[ty].name} · ${E.UNITS[ty].cost}s</span>`), ...(c.build.length ? [`<span class="pill">${svgI('fork', ' class="pi"')}Specialise a line</span>`] : [])];
      const q = [...(G.plan.forks || []).map(f => '→ ' + E.UNITS[f].name), ...G.plan.buys.map(ty => E.UNITS[ty].name)];
      card = `<div class="cmd camp"><div class="chead"><span class="tentI">${svgI('tent')}</span><div class="ct"><h3>Base camp</h3><div class="meta"><b class="silver">${COIN}${c.gold} silver</b>${q.length ? ' · ' + esc(q.join(', ')) : ''}</div></div>${idle ? `<button class="nx" id="nextBtn">${idle} idle ›</button>` : ''}<button class="x" id="deselBtn" aria-label="Close">×</button></div>
        <div class="pv">${can.length ? can.join('') : `<span class="pill note">${c.full ? `Army full (${E.armyCap(cur(), G.me)}).` : 'Nothing affordable.'} Silver carries over.</span>`}</div>
        <div class="cmds"><button class="plaque${can.length ? '' : ' alt'} grow" id="campOpen" style="flex:1">${svgI('tent')}Open camp</button></div></div>`;
    }
    const chips = mine.map(x => {
      const o = G.plan.orders[x.id], has = hasOrder(o), loss = (G.losses || {})[x.id], mx = E.morMax(cur(), x), mor = x.mor == null ? mx : x.mor;
      const mc = x.rout ? '#8a7a62' : mor < E.WAVER ? '#a8432c' : mor < mx * 0.6 ? '#c79a3a' : '#4f7a3a';
      const og = x.rout ? `<span class="og flag">${rallyRing(x)}</span>` : has ? `<span class="og">${svgI(ORDER_ICON[o.k])}</span>` : '<span class="og idle">!</span>';
      return `<button class="chip2${x.rout ? ' rout' : ''}" data-sel="${x.id}" aria-pressed="${G.sel === x.id}" aria-label="${esc(unitName(x))}" style="--m:${Math.round(mor / mx * 100)}%;--mc:${mc}">${svgI(x.type)}<b>${x.str}</b>${loss && !has ? `<span class="loss">−${loss}</span>` : ''}${og}</button>`;
    }).join('');
    { const ni = $('#nextIdle'), idl = idleUnits().filter(x => x.id !== G.sel).length; ni.classList.toggle('hide', !idl); ni.classList.toggle('go', !!(u && (hasOrder(G.plan.orders[u.id]) || u.rout))); ni.querySelector('b').textContent = idl; }
    d.innerHTML = `${card}<div class="bar${SET.chips ? '' : ' nochips'}">${SET.chips ? `<div class="chips" role="list">${chips}</div>` : ''}<button class="plaque" id="goBtn">${RAVEN}<span class="gt">Send<small>${nOrd}/${mine.length}</small></span></button></div>`;
    // with nothing else in the tray, drop the paper strip and let Send stand on its own over the map
    d.classList.toggle('bare', !SET.chips && !card);
  } else if (mode === 'wait') {
    const t = st.turn + 1;
    d.innerHTML = `<div class="cmd"><h3 style="margin-bottom:6px">${G.me < 0 ? 'Spectating' : st.players[G.me].out ? 'Eliminated' : 'Orders sent · turn ' + t}</h3><div class="list">${G.seats.map((s, i) => `<div class="mrow"><div class="who grow"><i style="background:${esc(colorOf(i))}"></i>${esc(nameOf(i))}</div><span class="badge${s.bot || hasSent(i, t) ? ' go' : ''}">${st.players[i].out ? 'Fallen' : s.bot ? 'Ready' : hasSent(i, t) ? 'Sent' : 'Planning'}</span></div>`).join('')}</div>
      <div class="foot">${G.me >= 0 && !st.players[G.me].out ? '<button class="plaque alt" id="editBtn">Rewrite orders</button>' : ''}<button class="plaque alt" id="replayBtn" ${G.res.turns.length ? '' : 'disabled'}>Replay last</button><button class="plaque grow" id="homeBtn">Home</button></div></div>`;
  } else if (mode === 'over') {
    const order = st.players.map((p, i) => i).sort((a, b) => (b === st.winner) - (a === st.winner) || st.players[b].vp - st.players[a].vp || E.men(st, b) - E.men(st, a) || a - b);
    const tie = order.length > 1 && st.players[order[0]].vp === st.players[order[1]].vp;
    const SCALES = '<svg class="tb" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M7 21h10M4 7h16M7 7l-3 7h6zM17 7l-3 7h6z"/></svg>';
    d.innerHTML = `<div class="cmd"><h2 style="font-size:26px">${st.winner === G.me ? 'Victory' : esc(nameOf(st.winner)) + ' wins'}</h2><p class="note" style="margin:4px 0 8px">After ${st.turn} turns.</p>
      <div class="list">${order.map(i => `<div class="mrow"><div class="who grow"><i style="background:${esc(colorOf(i))}"></i>${esc(nameOf(i))}</div><b>★${st.players[i].vp}</b><span class="note${tie && i === st.winner ? ' tbw' : ''}"${tie && i === st.winner ? ' aria-label="Tie broken by most men"' : ''}>${tie && i === st.winner ? SCALES : ''}${E.men(st, i)} men</span></div>`).join('')}</div>
      <div class="foot"><button class="plaque alt" id="replayBtn">Replay last</button><button class="plaque grow" id="homeBtn">Home</button></div></div>`;
  }
  renderHud(); layout();
}
function computeForecast() {
  const st = cur(), subs = st.players.map((p, i) => i === G.me ? buildSub() : {});
  const res = E.runTurn(st, subs, curMap), me = G.me;
  let dealt = 0, taken = 0, routed = 0, lost = 0;
  const all = new Map(st.units.map(u => [u.id, u]));
  const tally = (aid, hits) => { const a = all.get(aid); for (const h of hits) { const v = all.get(h.id); if (!a || !v) continue; if (a.seat === me && v.seat !== me) dealt += h.dmg; if (v.seat === me && a.seat !== me) taken += h.dmg; } };
  for (const f of res.frames) {
    if (f.kind === 'move') for (const e of f.ev) { if (e.type === 'land') tally(e.id, e.hits); if (e.type === 'zoc') tally(e.id, [{ id: e.tgt, dmg: e.dmg }]); }
    if (f.kind === 'break') for (const b of f.brk) b.hits.forEach(h => tally(h.by, [{ id: b.id, dmg: h.dmg }]));
    if (f.kind === 'volley') for (const sh of f.shots) tally(sh.id, sh.hits);
    if (f.kind === 'melee') for (const s of f.strikes) tally(s.id, [{ id: s.tgt, dmg: s.dmg }]);
    if (f.dead) for (const d2 of f.dead) { if (d2.seat === me) lost++; else routed++; }
  }
  const caps = res.state.obj.map((o, i) => o === me ? curMap.objNames[i] : null).filter(Boolean);
  return { state: res.state, dealt, taken, routed, lost, caps };
}
function selectUnit(id, focus) {
  // the first tap after picking a unit is its order, even if it already had one (G.fresh)
  G.campCard = false; G.sel = id; G.fresh = id; G.mode = 'walk'; G.armed = false; G.report = null; forecast = null;
  refresh(); const u = unitById(id); if (u && focus) focusUnit(u);
}
function deselect() { G.sel = null; G.campCard = false; G.mode = 'walk'; refresh(); }
function toCamp() { G.sel = null; G.mode = 'walk'; G.report = null; openCamp(); } // camp opens straight from #campBtn (bottom left) or the purse
function nextUnit() {
  const mine = cur().units.filter(u => u.seat === G.me), idle = idleUnits();
  const i = mine.findIndex(u => u.id === G.sel);
  const order = mine.slice(i + 1).concat(mine.slice(0, i + 1));
  const nxt = order.find(u => idle.includes(u) && u.id !== G.sel);
  if (nxt) selectUnit(nxt.id, true);
  else deselect();
}
function tapUnit(id) {
  if (!G || G.demo) return;
  if (mode === 'plan') { const u = unitById(id); if (u) tapHex(u.x, u.y, u); return; }
  const v = visList.find(x => x.id === id); if (v) toast(`${unitName(v)}, ${Math.round(v.str)} men`);
}
function inspectEnemy(u) {
  const U = E.UNITS[u.type], p = cur().players[u.seat];
  dialog(`<div class="uhead"><img src="${portrait(u.type, colorOf(u.seat))}" alt=""><div><h3>${esc(unitName(u))}</h3><div class="meta">${u.str}/${U.men} men · march ${U.move} · attack ${U.atk} · defence ${U.def}${U.range ? ` · range ${U.range}` : ''}</div></div></div>
    <p>${U.note}</p><p><b>How to beat them:</b> ${COUNTERS[u.type]}</p>
    <div class="row"><button class="plaque" data-dlg="ok">Close</button></div>`);
}
// long-press a hex with a bow picked: it holds and watches that hex, loosing at the first enemy to step in (long-press it again to stop watching)
function longPress(sx, sy) {
  if (mode !== 'plan' || !G || G.me < 0) return false;
  const u = G.sel && unitById(G.sel); if (!u || u.seat !== G.me || u.rout || !E.isBow(u)) return false;
  const h = hexAtScreen(sx, sy); if (!h) return false;
  const d = E.hd(u.x, u.y, h[0], h[1]); if (d < 1) return false;
  if (d > E.rangeOf(curMap, u, u.x, u.y, plannedPlayer())) { coachFlash('Out of range', 'warn', 1400); return true; }
  const o = G.plan.orders[u.id], same = o && o.k === 'hold' && o.w && o.w[0] === h[0] && o.w[1] === h[1];
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  G.fresh = null;
  setOrder(same ? { k: 'hold', f: o.f } : { k: 'hold', f: E.dirToward(u.x, u.y, h[0], h[1]), w: [h[0], h[1]] });
  return true;
}
function setOrder(o, msg) { G.plan.orders[G.sel] = o; repathFriends(); G.mode = 'walk'; G.armed = false; forecast = null; if (msg) coachFlash(msg, 'warn', 1800); refresh(); }
function tapHex(q, r, unitHit) {
  if (mode !== 'plan' || !G || G.me < 0) {
    const u = G && cur().units.find(v => v.x === q && v.y === r);
    if (u) toast(`${unitName(u)}, ${u.str} men`); else if (curMap) toast(E.terrainAt(curMap, q, r).name);
    return;
  }
  if (G.report) { G.report = null; }
  const st = cur(), vis = visFor(st.units);
  let there = unitHit || st.units.find(u => u.x === q && u.y === r);
  if (there && there.seat !== G.me && !seenNow(vis, there.id)) there = null;
  const sel = G.sel && unitById(G.sel);
  if (!sel) {
    if (there && there.seat === G.me) { selectUnit(there.id, false); return; }
    if (there) { inspectEnemy(there); return; }
    siteCoach(q, r);
    refresh(); return;
  }
  const name = esc(captainOf(sel.id));
  if (sel.rout && !(there && there.seat === G.me && there.id !== sel.id)) { coachFlash('Routing: no orders until they rally', 'warn'); return; }
  const ho = G.plan.orders[sel.id], fresh = G.fresh === sel.id && !sel.rout; G.fresh = null;
  // facing: once they hold (after the first tap), a tap beside them turns them to face it, whoever stands there.
  // A second tap on the hex they already face walks there if it's empty, attacks the enemy there, and does nothing for a friend.
  if (!fresh && ho && ho.k === 'hold' && E.hd(sel.x, sel.y, q, r) === 1) {
    const f = E.dirToward(sel.x, sel.y, q, r);
    if (f !== (ho.f != null ? ho.f : sel.f)) { G.plan.orders[sel.id] = { k: 'hold', f }; refresh(); return; }
    if (there && there.seat === G.me) return;
  }
  // the first tap after picking a unit is its order: a tap on a friend moves there (they march in once the friend steps off).
  // After that, a tap on a friend's ground with no order yet still moves there; a tap on the friend picks them.
  let friend = null;
  if (there && there.seat === G.me && there.id !== sel.id && G.mode !== 'attack' && (fresh || (!unitHit && (G.armed || !hasOrder(ho))))) { friend = there; there = null; }
  if (there && there.seat === G.me) {
    if (there.id === sel.id) { if (ho && ho.k === 'hold' && !fresh) deselect(); else setOrder({ k: 'hold', f: ho && ho.k === 'hold' && ho.f != null ? ho.f : sel.f }); return; }
    selectUnit(there.id, false); return;
  }
  if (there) { setOrder({ k: 'attack', c: there.id }); return; }
  if (G.mode === 'attack') { coachFlash('Tap an enemy', 'warn'); return; }
  const p = walkPath(sel, q, r);
  if (!p) { coachFlash('No way across from here. Find the bridge or a ford.', 'warn'); return; }
  const tr = E.trimPath(E.mFor(curMap, sel), p, E.moveOf(curMap, cur(), sel));
  if (!tr.length) { coachFlash('Too far for one turn.', 'warn'); return; }
  setOrder(friend ? { k: 'walk', p: tr, g: [q, r] } : { k: 'walk', p: tr }, tr.length < p.length ? `${tr.length} of ${p.length} hexes this turn` : null);
}
$('#tray').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return;
  if (t.dataset.sel) { if (G.sel === t.dataset.sel) deselect(); else selectUnit(t.dataset.sel, true); return; }
  if (t.dataset.cmd && G.sel) {
    const k = t.dataset.cmd, name = esc(captainOf(G.sel));
    if (k === 'hold') { const u0 = unitById(G.sel); setOrder({ k: 'hold', f: u0.f }); }
    else { G.mode = k; G.armed = true; const o = G.plan.orders[G.sel]; if (o && o.k !== k) delete G.plan.orders[G.sel]; refresh(); }
    return;
  }
  if (t.id === 'deselBtn') deselect();
  else if (t.id === 'nextBtn') nextUnit();
  else if (t.id === 'campOpen') openCamp();
  else if (t.id === 'goBtn') trySubmit();
  else if (t.id === 'ordersBtn') { G.report = null; refresh(); }
  else if (t.id === 'editBtn') { freshPlan(); setMode('plan'); }
  else if (t.id === 'homeBtn') goHome();
  else if (t.id === 'replayBtn') { const ts = G.res.turns, i = ts.length - 1, pm = mode, rep = G.report; playTurn(ts[i], G.res.states[i], () => { G.report = rep; setMode(pm); }); }
});
$('#campHud').addEventListener('click', () => { if (G && mode === 'plan') toCamp(); });
$('#campBtn').addEventListener('click', () => { if (G && mode === 'plan') toCamp(); });
{
  const st = document.createElement('style');
  st.textContent = '#clearBtn{position:fixed;left:8px;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;z-index:5}#clearBtn svg{width:24px;height:24px;stroke:var(--ink);stroke-width:2.6;fill:none;stroke-linecap:round}body.scenic #clearBtn{display:none!important}';
  document.head.appendChild(st);
  const b = document.createElement('button'); b.id = 'clearBtn'; b.className = 'paper hide'; b.setAttribute('aria-label', 'Deselect'); b.innerHTML = svgI('clear');
  document.body.appendChild(b); b.addEventListener('click', () => { if (G && mode === 'plan') deselect(); }); layout();
}
$('#nextIdle').addEventListener('click', () => { if (G && mode === 'plan') nextUnit(); });
// camp
function openCamp() { if (!cur().players[G.me].clan && !G.plan.clan) { openClanPick(); return; } G.picking = false; G.sel = null; G.plan.campSeen = true; G.campCard = false; forecast = null; renderCamp(); renderHud(); $('#campSheet').classList.remove('hide'); }
// what each fork trades, as short tags: [text, good?]
const FORK_TAGS = {
  highland: [['faster', 1], ['hits harder', 1], ['weak vs horse', 0]],
  maa: [['shrugs off arrows', 1], ['slower', 0], ['weak vs horse', 0]],
  longbow: [['shoots further', 1], ['slower', 0], ['fewer men', 0]],
  hunter: [['holds up close', 1], ['tougher', 1], ['short range', 0]],
  knight: [['armoured', 1], ['hits harder', 1], ['slower', 0]],
  pikemen: [["horse can't flank them", 1], ['tougher', 1], ['slower', 0]],
  swords: [['faster', 1], ['fewer men', 0], ['weak vs horse', 0]],
  hobelar: [['tougher', 1], ['shrugs off spears', 1], ['no charge', 0]],
  schiltron: [["horse can't break them", 1], ['tougher', 1]],
  household: [['armoured', 1], ['more men', 1]],
  sergeant: [['armoured', 1], ['hits harder', 1]],
  pricker: [['faster', 1], ['slips past lines', 1], ['no charge', 0]],
  gallow: [['hits much harder', 1], ['tougher', 1]],
  retinue: [['shrugs off arrows', 1], ['tougher', 1]],
  yeoman: [['shoots furthest', 1], ['arrows pierce armour', 1]],
  woodsman: [['moves well in forest', 1], ['more men', 1], ['hits harder', 1]],
  barded: [['heaviest charge', 1], ['tougher', 1]],
  reiver: [['raids pay double', 1], ['sees further', 1]]
};
// what each clan's unit does on the field, said as what happens rather than the rule behind it
const CLAN_TAGS = {
  skirm: [['shoots on the move', 1], ['fast', 1], ['few men', 0]],
  forestr: [['moves well in forest', 1], ['ambushes from the trees', 1]],
  boatmen: [['rides rivers', 1], ['strikes from the water', 1]],
  scout: [['fast, sees far', 1], ['weak in a fight', 0]],
  shieldwall: [['holds high ground', 1], ['shrugs off arrows on hills', 1]],
  berserk: [['strikes twice', 1], ['takes blows twice', 0], ['lightly armed', 0]],
  terror: [["breaks the enemy's nerve", 1], ['few men', 0]],
  javelin: [['throws before contact', 1], ['strong up close', 1], ['few men', 0]]
};
const clanName = k => (E.CLANS[k] || '?') + ' clan';
// turn one opens on the clans: pick one, then on to camp
// the turn clock: one tick per turn, the hand sweeps round from noon and is back at noon on the last turn
function clockFace(t, n) {
  const A = f => f * Math.PI * 2 - Math.PI / 2, P = (r, f) => `${(r * Math.cos(A(f))).toFixed(2)} ${(r * Math.sin(A(f))).toFixed(2)}`, f = Math.max(0, Math.min(1, t / n));
  let ticks = ''; for (let i = 0; i < n; i++) ticks += `<path d="M${P(i ? 13.6 : 11.2, i / n)}L${P(16, i / n)}" stroke-width="${i ? 1.6 : 2.6}"/>`;
  const wash = f >= 1 ? '<circle r="12.6" fill="#c79a3a" fill-opacity=".55" stroke="none"/>' : f > 0 ? `<path d="M0 0L${P(12.6, 0)}A12.6 12.6 0 ${f > 0.5 ? 1 : 0} 1 ${P(12.6, f)}Z" fill="#c79a3a" fill-opacity=".55" stroke="none"/>` : '';
  return `<svg class="clock" viewBox="-20 -20 40 40" aria-hidden="true"><circle r="17.5" fill="#efe4cb" stroke-width="2"/>${wash}<g stroke-linecap="round">${ticks}<path d="M0 0L${P(11, f)}" stroke-width="2.6"/></g><circle r="1.8" fill="#2b2116" stroke="none"/></svg>`;
}
function renderClanPick() {
  const pick = G.clanPick, info = G.clanInfo = G.clanInfo || new Set();
  // each clan is its portrait and name; the i opens its stats and tags over the portrait
  const card = k => { const U = E.UNITS[k], open = info.has(k); return `<div class="clanc"><button class="tc cpick" data-pick="${k}" aria-pressed="${pick === k}"><img src="${portrait(k, colorOf(G.me), 3)}" alt=""><b>${clanName(k)}</b></button>`
    + `<button class="cinfo" data-info="${k}" aria-label="${clanName(k)} details" aria-expanded="${open}">${svgI('info')}</button>`
    + (open ? `<div class="cdet"><small>${U.name} · ${U.men} men · march ${U.move}${U.range ? ' · range ' + U.range : ''}</small><span class="tags">${CLAN_TAGS[k].map(([t, g]) => `<span class="ftag ${g ? 'good' : 'bad'}">${t}</span>`).join('')}</span></div>` : '') + '</div>'; };
  // the confirm sits in the header like camp's Done, and only once a clan is picked
  $('#campWrap').innerHTML = `<div class="box paper"><div class="camphead"><h2>Your clan</h2>${pick ? '<button class="plaque" id="clanGo">Take</button>' : ''}</div>
    <div class="clans">${E.CLAN_KEYS.map(card).join('')}</div></div>`;
}
function openClanPick() { G.sel = null; G.clanPick = G.plan.clan || null; G.picking = true; renderClanPick(); $('#campSheet').classList.remove('hide'); }
function renderCamp() {
  const st = cur(), myP = st.players[G.me], pp = plannedPlayer(), mine = st.units.filter(u => u.seat === G.me);
  const recruitsLeft = E.recruitsPer(pp) - G.plan.buys.length, room = E.armyCap(st, G.me) - mine.length - G.plan.buys.length;
  const tagHtml = ty => FORK_TAGS[ty].map(([t, g]) => `<span class="ftag ${g ? 'good' : 'bad'}">${t}</span>`).join('');
  const unlockCard = (f, on, dis) => `<button class="tc fk${on ? ' q' : ''}${E.UNITS[f].tier === 2 ? ' el' : ''}" data-fork="${f}" ${dis && !on ? 'disabled' : ''} aria-pressed="${on}"><span class="fh"><img src="${portrait(f, colorOf(G.me))}" alt=""><b>${E.UNITS[f].name}</b></span><span class="tags">${tagHtml(f)}</span><span class="pc">${on ? svgI('check') : `${COIN}${E.unlockCost(f)}`}</span></button>`;
  const recCard = ty => {
    const U = E.UNITS[ty], nBuy = G.plan.buys.filter(b => b === ty).length;
    const why = room <= 0 ? 'army full' : recruitsLeft <= 0 ? `${E.recruitsPer(pp)} a turn` : pp.gold < U.cost ? `need ${U.cost - pp.gold} more` : '';
    return `<button class="tc rec${U.tier === 2 ? ' el' : ''}" data-buy="${ty}" ${why ? 'disabled' : ''}><img src="${portrait(ty, colorOf(G.me))}" alt=""><span class="rn"><b>${U.name}</b><small>${U.men} men · march ${U.move}${U.range ? ' · range ' + U.range : ''}</small></span><span class="pc">${why ? `<small>${why}</small>` : `${COIN}${U.cost}`}${nBuy ? `<i class="qn">+${nBuy}</i>` : ''}</span></button>`;
  };
  const clanCard = k => { const on = G.plan.clan === k; return `<button class="tc fk${on ? ' q' : ''}" data-clan="${k}" aria-pressed="${on}"><span class="fh"><img src="${portrait(k, colorOf(G.me))}" alt=""><b>${clanName(k)}</b></span><small>${E.UNITS[k].name}</small><span class="tags">${CLAN_TAGS[k].map(([t, g]) => `<span class="ftag ${g ? 'good' : 'bad'}">${t}</span>`).join('')}</span></button>`; };
  const ck = myP.clan || G.plan.clan;
  const clanRow = ck
    ? `<div class="line"><h3>${esc(clanName(ck))}</h3>${recCard(ck)}</div>`
    : `<div class="line"><button class="plaque" id="clanOpen">Choose your clan</button></div>`;
  // each line is a tree: the base, its two forks side by side, and under a fork you hold or have bought, its elite
  const rows = E.LKEYS.map(line => {
    const L = E.LINES[line], mine2 = f => (G.plan.forks || []).includes(f);
    // bought this turn: one gold recruit card, with an ✕ to take the upgrade back
    const node = ty => E.hasUnit(myP, ty) ? recCard(ty) : mine2(ty) ? `<div class="bought">${recCard(ty).replace('class="tc rec', 'class="tc rec q')}<button class="unq" data-fork="${ty}" aria-label="Undo ${E.UNITS[ty].name}">${svgI('clear')}</button></div>` : unlockCard(ty, false, pp.gold < E.unlockCost(ty));
    const branch = f => { const el = E.ELITE[f], showEl = el && E.hasUnit(pp, f) && (E.hasUnit(pp, el) || E.canElite(pp, el)); return `<div class="branch">${node(f)}${showEl ? `<i class="twig"></i>${node(el)}` : ''}</div>`; };
    return `<div class="line"><h3>${L.name}</h3>${recCard(L.base)}<div class="tree">${L.forks.map(branch).join('')}</div></div>`;
  }).join('');
  // reinforcements: battered battalions near camp or a held hamlet can be brought back to full strength
  const hurt = st.units.filter(u => u.seat === G.me && u.str < E.UNITS[u.type].men && !u.rout);
  const refillRows = hurt.map(u => {
    const U = E.UNITS[u.type], on = (G.plan.refill || []).includes(u.id), ok = E.canRefill(curMap, st, u), c = E.refillCost(u);
    const why = !ok ? 'too far' : !on && pp.gold < c ? `need ${c - pp.gold} more` : '';
    // too far: say how far, and from which place (camp within REFILL_CAMP hexes, a held hamlet within REFILL_HAM)
    let far = '';
    if (!ok) {
      const [cq, cr] = E.CAMPS[st.players[G.me].camp];
      let best = { d: E.hd(u.x, u.y, cq, cr) - E.REFILL_CAMP, n: 'camp' };
      (curMap.hamlets || []).forEach(([hq, hr], i) => { if ((st.ham || [])[i] !== G.me) return; const d = E.hd(u.x, u.y, hq, hr) - E.REFILL_HAM; if (d < best.d) best = { d, n: curMap.hamNames[i] }; });
      far = `${best.d} ${best.d === 1 ? 'hex' : 'hexes'} too far from ${esc(best.n)}`;
    }
    return `<button class="tc rec rf${on ? ' q' : ''}" data-refill="${u.id}" ${why ? 'disabled' : ''} aria-pressed="${on}"><img src="${portrait(u.type, colorOf(G.me))}" alt=""><span class="rn"><b>${esc(captainOf(u.id))}'s ${U.short}</b><small>${u.str}/${U.men} men${on ? ` → ${U.men}` : ''}${far ? ` · ${far}` : ''}</small></span><span class="pc">${why ? `<small>${why}</small>` : on ? svgI('check') : `+${U.men - u.str} · ${COIN}${c}`}</span></button>`;
  }).join('');
  const myRel = myP.relics || {};
  const relicRows = Object.entries(E.RELICS).map(([k, R2]) => {
    const own = myRel[k], on = (G.plan.relics || []).includes(k), dis = own || (!on && pp.gold < R2.cost);
    return `<button class="tc relic${on ? ' q' : ''}${own ? ' own' : ''}" data-relic="${k}" ${dis ? 'disabled' : ''} aria-pressed="${on}"><span class="ri">${RELIC_SVG[k]}</span><span class="rn"><b>${R2.name}</b><small>${R2.note}</small></span><span class="pc">${own ? 'held' : on ? svgI('check') : `${COIN}${R2.cost}`}</span></button>`;
  }).join('');
  const spent = myP.gold - pp.gold;
  // where this turn's recruits muster: camp, or a hamlet you hold (not one with a seen enemy on or beside it)
  const vis = visFor(st.units), threat = i => st.units.some(u => u.seat !== G.me && !u.rout && seenNow(vis, u.id) && E.hd(u.x, u.y, ...curMap.hamlets[i]) <= 1);
  const held = (st.ham || []).map((o, i) => o === G.me ? i : -1).filter(i => i >= 0);
  if (G.plan.musterAt >= 0 && !held.includes(G.plan.musterAt)) G.plan.musterAt = -1;
  // an enemy beside the hamlet blocks it this turn only: the choice is kept, and Camp shows as where they gather
  const musterNow = G.plan.musterAt >= 0 && !threat(G.plan.musterAt) ? G.plan.musterAt : -1;
  // reinforcements sit at the top of camp, folded shut by default; a ! shows when a battalion under half strength can be filled now
  const urgent = hurt.some(u => u.str * 2 < E.UNITS[u.type].men && E.canRefill(curMap, st, u) && ((G.plan.refill || []).includes(u.id) || pp.gold >= E.refillCost(u)));
  const nQ = hurt.filter(u => (G.plan.refill || []).includes(u.id)).length, rOpen = !!G.plan.reinfOpen;
  const reinf = hurt.length ? `<div class="line reinf"><button class="rfhead" id="reinfTog" aria-expanded="${rOpen}"><h3>Reinforce</h3><span class="rfn">${hurt.length} under strength${nQ ? ` · ${nQ} queued` : ''}</span>${urgent ? '<span class="og idle" aria-label="A battalion under half strength can be reinforced">!</span>' : ''}<svg class="rfchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${rOpen ? `<div class="rfbody">${refillRows}</div>` : ''}</div>` : '';
  const musterRow = held.length ? `<div class="line"><h3>Muster Point for New Troops</h3><button class="mustog" id="musTog" aria-expanded="${!!G.plan.musOpen}">${musterNow < 0 ? svgI('tent') + 'Camp' : COIN + esc(curMap.hamNames[musterNow].replace(/^Hamlet /, ''))}<span class="chev">${G.plan.musOpen ? '▲' : '▼ map'}</span></button>${G.plan.musOpen ? sketchMap(held, musterNow, threat) : ''}</div>` : '';
  $('#campWrap').innerHTML = `<div class="box paper"><div class="camphead"><h2>Camp</h2><span class="purse${spent ? ' spent' : ''}" aria-label="${pp.gold} silver left, ${incomeOf(pp)} more next turn">${purse(pp.gold, incomeOf(pp))}</span><button class="plaque" id="campDone">Done</button></div>
    ${G.plan.buys.length ? `<div class="queue">${G.plan.buys.map((ty, i) => `<button data-unbuy="${i}">${svgI(ty, ' class="pi"')}${E.UNITS[ty].name} ✕</button>`).join('')}</div>` : ''}
    ${reinf}
    ${musterRow}
    ${clanRow}
    ${rows}
    <div class="line"><h3>Relics</h3>${relicRows}</div></div>`;
}
// ---- the muster map: a hand-sketched map of the field, turned the way the camera faces, with the places
// this turn's recruits can gather as pins to tap. Water as a grey wash with an inked edge, burns and rivers as
// inked lines, hills as little peaks, forest as a few drawn trees, bog as tufts, towers, bridges and the rivals' camps.
function sketchMap(held, musterNow, threat) {
  const m = curMap, f = m.fine, st = cur(), ca = Math.cos(cam.az), sa = Math.sin(cam.az);
  const ext = S * SQ3 * (E.R + 0.9), sc = 48 / ext, P = (x, z) => [(x * ca - z * sa) * sc, (x * sa + z * ca) * sc];
  const fx = v => v.toFixed(2), rot = `matrix(${fx(ca)} ${fx(sa)} ${fx(-sa)} ${fx(ca)} 0 0)`;
  const inField = (x, z) => { const [q, r] = hexAtXZ(x, z); return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= E.R; };
  // lochs and pools
  let wash = '';
  if (f) { const GNf = f.GN, A = f.AX, step = 2;
    for (let iz = 0; iz + step < GNf; iz += step) for (let ix = 0; ix + step < GNf; ix += step) { const k = iz * GNf + ix; if (f.lake[k] < 0 || !inField(A[ix], A[iz])) continue;
      wash += `<rect x="${fx(A[ix] * sc)}" y="${fx(A[iz] * sc)}" width="${fx((A[ix + step] - A[ix]) * sc + 0.25)}" height="${fx((A[iz + step] - A[iz]) * sc + 0.25)}"/>`; } }
  // running water: each channel point inked to the next one downstream, thicker for more water
  const lines = ['', '', ''];
  if (f) for (let k = 0; k < f.N; k++) { if (f.lake[k] >= 0 || f.q[k] < 22 || f.rec[k] < 0) continue; const ix = k % f.GN, iz = (k / f.GN) | 0, r2 = f.rec[k], jx = r2 % f.GN, jz = (r2 / f.GN) | 0;
    if (!inField(f.AX[ix], f.AX[iz])) continue; const c = f.q[k] > 160 ? 2 : f.q[k] > 60 ? 1 : 0;
    lines[c] += `M${fx(f.AX[ix] * sc)} ${fx(f.AX[iz] * sc)}L${fx(f.AX[jx] * sc)} ${fx(f.AX[jz] * sc)}`; }
  // the drawn things sit upright whichever way the map is turned
  let g = '';
  const hs = S * SQ3 * sc;
  E.CELLS.forEach(([q, r]) => {
    const k = E.I(q, r), t = m.t[k], [wx, wz] = hx(q, r), [x, y] = P(wx, wz), h = E.hash(q, r, 77);
    if (t === E.HILL) { const w = hs * 0.42, ht = hs * (0.32 + (m.e[k] || 0) * 0.25); g += `<path class="ink" d="M${fx(x - w)} ${fx(y + ht * 0.45)}L${fx(x - w * 0.1)} ${fx(y - ht * 0.55)}L${fx(x + w * 0.6)} ${fx(y + ht * 0.45)}M${fx(x + w * 0.15)} ${fx(y + ht * 0.45)}L${fx(x + w * 0.55)} ${fx(y - ht * 0.15)}L${fx(x + w)} ${fx(y + ht * 0.45)}"/>`; }
    else if (t === E.FOREST) { for (let i = 0; i < 2; i++) { const ox = ((h >> (i * 4)) % 9 - 4) / 9 * hs * 0.5 + (i ? hs * 0.22 : -hs * 0.22), oy = ((h >> (i * 4 + 2)) % 7 - 3) / 7 * hs * 0.3, tx = x + ox, ty = y + oy, s2 = hs * 0.2;
      g += (h >> i) & 1 ? `<path class="tree" d="M${fx(tx)} ${fx(ty + s2 * 1.2)}V${fx(ty + s2 * 0.4)}M${fx(tx - s2 * 0.7)} ${fx(ty + s2 * 0.5)}L${fx(tx)} ${fx(ty - s2 * 1.1)}L${fx(tx + s2 * 0.7)} ${fx(ty + s2 * 0.5)}Z"/>` : `<path class="ink" d="M${fx(tx)} ${fx(ty + s2 * 1.2)}V${fx(ty + s2 * 0.2)}"/><circle class="tree" cx="${fx(tx)}" cy="${fx(ty - s2 * 0.25)}" r="${fx(s2 * 0.62)}"/>`; } }
    else if (t === E.MARSH) { const w = hs * 0.14; g += `<path class="ink thin" d="M${fx(x - w * 2)} ${fx(y)}h${fx(w)}M${fx(x + w * 0.3)} ${fx(y + w * 0.9)}h${fx(w * 1.3)}M${fx(x - w * 0.6)} ${fx(y - w)}h${fx(w)}"/>`; }
    else if (t === E.BRIDGE) { const w = hs * 0.22; g += `<path class="ink" d="M${fx(x - w)} ${fx(y - w * 0.5)}h${fx(w * 2)}M${fx(x - w)} ${fx(y + w * 0.5)}h${fx(w * 2)}"/>`; }
  });
  (m.objs || []).forEach(([q, r]) => { const [x, y] = P(...hx(q, r)), w = hs * 0.16; g += `<path class="tower" d="M${fx(x - w)} ${fx(y + w * 1.6)}V${fx(y - w)}h${fx(w * 0.6)}v${fx(-w * 0.5)}h${fx(w * 0.8)}v${fx(w * 0.5)}h${fx(w * 0.6)}V${fx(y + w * 1.6)}Z"/>`; });
  st.players.forEach((p, seat) => { if (seat === G.me) return; const [cq, cr] = E.CAMPS[p.camp], [x, y] = P(...hx(cq, cr)), w = hs * 0.2;
    g += `<path class="ink" d="M${fx(x)} ${fx(y + w * 1.2)}V${fx(y - w * 1.2)}"/><path d="M${fx(x)} ${fx(y - w * 1.2)}h${fx(w * 1.2)}l${fx(-w * 0.3)} ${fx(w * 0.45)}l${fx(w * 0.3)} ${fx(w * 0.45)}H${fx(x)}Z" fill="${colorOf(seat)}" stroke="#2b2116" stroke-width="0.35"/>`; });
  // the field's edge, roughly
  const edge = [...Array(7)].map((_, i) => { const a = Math.PI / 3 * i + Math.PI / 6, rr = ext * 0.98, [x, y] = P(Math.cos(a) * rr, Math.sin(a) * rr); return `${i ? 'L' : 'M'}${fx(x)} ${fx(y)}`; }).join('');
  // pins: your camp and each hamlet you hold
  const [cq, cr] = E.CAMPS[st.players[G.me].camp], pin = (q, r, i, label, icon, dis) => { const [x, y] = P(...hx(q, r)); return `<button class="mpin" data-muster="${i}" aria-pressed="${musterNow === i}" ${dis ? 'disabled' : ''} style="left:${fx(50 + x * 100 / 104)}%;top:${fx(50 + y * 100 / 104)}%">${icon}<span>${label}</span></button>`; };
  const pins = pin(cq, cr, -1, 'Camp', svgI('tent'), false) + held.map(i => pin(...m.hamlets[i], i, esc(m.hamNames[i].replace(/^Hamlet /, '')), COIN, threat(i))).join('');
  return `<div class="smap"><svg viewBox="-52 -52 104 104" aria-hidden="true">
    <defs><filter id="skw" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.1"/></filter>
    <filter id="skrim"><feMorphology operator="dilate" radius="0.55"/></filter></defs>
    <g filter="url(#skw)">
      <path class="edge" d="${edge}"/>
      <g transform="${rot}"><g class="washrim" filter="url(#skrim)">${wash}</g><g class="wash">${wash}</g>
        <path class="riv r0" d="${lines[0]}"/><path class="riv r1" d="${lines[1]}"/><path class="riv r2" d="${lines[2]}"/></g>
      ${g}
    </g></svg>${pins}</div>`;
}
{ const st = document.createElement('style');
  st.textContent = `.smap{position:relative;width:100%;max-width:440px;aspect-ratio:1;margin:4px auto 2px}.smap svg{position:absolute;inset:0;width:100%;height:100%}
  .smap .edge{fill:none;stroke:#2b2116;stroke-width:.5;stroke-dasharray:2.2 1.4;opacity:.55}.smap .wash rect{fill:#a9b7b2}.smap .washrim rect{fill:#3e4f52}
  .smap .riv{fill:none;stroke:#3e4f52;stroke-linecap:round}.smap .r0{stroke-width:.45}.smap .r1{stroke-width:.8}.smap .r2{stroke-width:1.3}
  .smap .ink{fill:none;stroke:#2b2116;stroke-width:.5;stroke-linecap:round;stroke-linejoin:round}.smap .thin{stroke-width:.35}.smap .tree{fill:#6d7a45;stroke:#2b2116;stroke-width:.4;stroke-linejoin:round}
  .smap .tower{fill:#cfc4ab;stroke:#2b2116;stroke-width:.4;stroke-linejoin:round}
  .mpin{position:absolute;transform:translate(-50%,-15px);display:flex!important;flex-direction:column!important;align-items:center;gap:2px;z-index:2;background:none;border:0;padding:0;font:700 12.5px/1.1 Alegreya,serif;color:#2b2116;cursor:pointer}
  .mpin svg{order:0;flex:none;position:static;width:30px;height:30px;padding:5px;box-sizing:border-box;border-radius:50%;background:var(--paper,#efe6d2);border:2px solid #2b2116;stroke:#2b2116;fill:none;stroke-width:2}
  .mpin span{order:1;position:relative;z-index:1;background:rgba(239,230,210,.9);padding:0 4px;border-radius:5px;white-space:nowrap}
  .mpin[aria-pressed=true] svg{background:#f0d38a;border-width:3px;transform:scale(1.18)}.mpin[aria-pressed=true] span{background:#f0d38a}.mpin:disabled{opacity:.4}
  .mustog{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 12px;border-radius:16px;border:1.5px solid #2b2116;background:#f0d38a;font:800 15px Alegreya,serif;color:#2b2116}
  .mustog svg{width:18px;height:18px;stroke:#2b2116;fill:none;stroke-width:2}.mustog .chev{font-size:13px;opacity:.7}
  #campSheet:not(.hide) ~ #clearBtn{display:none!important}`;
  document.head.appendChild(st); }

$('#campSheet').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return;
  if (G.picking) {
    if (t.dataset.pick) { G.clanPick = t.dataset.pick; renderClanPick(); }
    else if (t.dataset.info) { const S = G.clanInfo, k = t.dataset.info; if (S.has(k)) S.delete(k); else S.add(k); renderClanPick(); }
    else if (t.id === 'clanGo' && G.clanPick) { G.plan.clan = G.clanPick; G.picking = false; trimBuys(); openCamp(); }
    return;
  }
  if (t.id === 'clanOpen') { openClanPick(); return; }
  if (t.id === 'reinfTog') { G.plan.reinfOpen = !G.plan.reinfOpen; renderCamp(); return; }
  if (t.id === 'campDone') { $('#campSheet').classList.add('hide'); refresh(); return; }
  if (t.dataset.clan) { G.plan.clan = G.plan.clan === t.dataset.clan ? null : t.dataset.clan; trimBuys(); }
  else if (t.dataset.fork) { const L2 = G.plan.forks = G.plan.forks || [], f = t.dataset.fork, i = L2.indexOf(f); if (i >= 0) { L2.splice(i, 1); const el = E.ELITE[f]; if (el && L2.includes(el)) L2.splice(L2.indexOf(el), 1); } else L2.push(f); trimBuys(); }
  else if (t.dataset.buy) G.plan.buys.push(t.dataset.buy);
  else if (t.dataset.refill) { const L2 = G.plan.refill = G.plan.refill || [], i = L2.indexOf(t.dataset.refill); if (i >= 0) L2.splice(i, 1); else L2.push(t.dataset.refill); trimBuys(); }
  else if (t.dataset.relic) { const L2 = G.plan.relics = G.plan.relics || [], i = L2.indexOf(t.dataset.relic); if (i >= 0) L2.splice(i, 1); else L2.push(t.dataset.relic); trimBuys(); }
  else if (t.dataset.unbuy != null) G.plan.buys.splice(+t.dataset.unbuy, 1);
  else if (t.id === 'musTog') G.plan.musOpen = !G.plan.musOpen;
  else if (t.dataset.muster != null) { G.plan.musterAt = +t.dataset.muster; G.plan.musOpen = false; }
  renderCamp();
});
// keep queued recruits valid after a fork changes: swap them to the line's current type, then drop what can't be paid for
function trimBuys() {
  let pp = plannedPlayer();
  G.plan.forks = (G.plan.forks || []).filter(f => E.hasUnit(pp, f));
  pp = plannedPlayer();
  G.plan.buys = G.plan.buys.filter(ty => E.canRecruit(pp, ty));
  pp = plannedPlayer();
  while (G.plan.buys.length && (pp.gold < 0 || G.plan.buys.length > E.recruitsPer(pp))) { G.plan.buys.pop(); pp = plannedPlayer(); }
}
function recolor() { setupCamps(cur()); setFlags(cur().obj, cur().ham); dirty = true; labelMap.forEach(el => { el._k = ''; }); syncLabels(); updateOverlays(); renderHud(); if (mode === 'plan') renderTray(); }
// dialog
let dlgCb = null;
// the paper card stays still and the inner layer scrolls, so long dialogs keep their backing and the Close row stays in reach
function dialog(html, cb) { $('#dialogBox').innerHTML = `<div class="dscroll">${html}</div>`; $('#dialog').classList.remove('hide'); dlgCb = cb || null; }
$('#dialog').addEventListener('click', e => {
  if (e.target.id === 'dialog') { $('#dialog').classList.add('hide'); return; }
  const t = e.target.closest('button'); if (!t || !t.dataset.dlg) return;
  $('#dialog').classList.add('hide'); const cb = dlgCb; dlgCb = null; if (cb) cb(t.dataset.dlg);
});
function showRules() {
  dialog(`<h2>Rules of battle</h2><ul class="rules">
    <li><b>Spears</b> beat horse · <b>Horse</b> beat bows · <b>Bows</b> beat spears.</li>
    <li><b>Specialise</b> at camp, one a turn: fork a line, then raise its elite. Each adds a recruit; the base stays.</li>
    <li><b>Flank</b> +50% · <b>Rear</b> +100%. The wedge is their front.</li>
    <li><b>Uphill</b> −${E.SLOPE}% · <b>Downhill</b> +${E.SLOPE}%. Contour lines mark each step of ground.</li>
    <li><b>Charge</b> +50% after running 2+ hexes. <b>Braced</b> spears on Hold stop it.</li>
    <li><b>Hold</b> stops any enemy that steps beside you, with a free hit.</li>
    <li><b>Archers</b> loose on Hold or Attack. Walking, their bows stay quiet. Woods halve arrows.</li>
    <li><b>Morale</b> falls with losses, flanking and friends fleeing. Killing their men wins some back; breaking an enemy lifts it. Low: wavering. Zero: routed.</li>
    <li><b>Routed</b>: they flee to camp, ignore orders, don't fight back, take double damage and hold nothing. They rally at ${E.RALLY} morale.</li>
    <li>Each turn: <b>ravens</b>, <b>march</b>, <b>volleys</b>, <b>clash</b>, <b>tally</b>. Clashes all land at once.</li>
    <li><b>Locked in melee</b>: leaving costs the move and gives free hits.</li>
    <li><b>Fog</b>: you see 3 hexes around your men. Woods hide.</li>
    <li><b>Hamlets</b> pay +${E.HAM_GOLD} silver a turn and raise your army cap by ${E.ARMY_HAM} (base ${E.ARMY}). Lose one and the extra battalions stay, but can't be replaced.</li>
    <li><b>Veterans.</b> Help break ${E.VET[0]} enemy battalions and a battalion earns a gold chevron: +15 morale. At ${E.VET[1]} it earns a second: it also hits 20% harder.</li>
    <li><b>Reinforce</b> battered battalions near your camp or a hamlet you hold. <b>Relics</b> strengthen the whole army.</li>
    <li><b>Towers</b> see ${E.TOWER} hexes for whoever holds them. <b>The bridge</b> gives +1 march.</li>
    <li><b>Glory</b>: +1 a turn for each objective you hold. ${E.WIN_VP} wins.</li></ul>
    <h3 style="margin:10px 0 4px">Signs in a fight</h3><div class="signs">${Object.keys(FXI).map(k => `<span>${fxChip(k, true)}${FXNAME[k]}</span>`).join('')}<span><i class="fx">${rallyRing({ mor: 20 })}</i>Routed</span></div>
    <p class="note" style="margin:6px 0 0">Red ring: it hurt them. Green ring: it saved them. ▲▼ before an attack: who has the edge.</p>
    <div class="row"><button class="plaque" data-dlg="ok">Close</button></div>`);
}
// what the signs on the scale mean, in the words of the fight
const FXSAY = [
  ['flank', 'Struck from the side. The blow lands much harder.'],
  ['rear', 'Struck from behind, or while running. The blow lands twice as hard.'],
  ['downhill', 'Fighting down a slope. That side hits harder.'],
  ['charge', 'Horse charging home. A crushing first blow, worst for archers.'],
  ['spears', 'Spears against horse. Spearmen hit riders harder and blunt their charge.'],
  ['woods', 'Fighting from the trees. Cover softens blows and arrows. Forest riders strike out of it.'],
  ['hamlet', 'Fighting from cottages. Harder to hurt.'],
  ['dyke', 'Behind a stone dyke. Much harder to hurt, above all by arrows.'],
  ['wet', 'Stuck in bog or wading. Easier to hurt.'],
  ['river', 'Boatmen striking from the water.'],
  ['gang', 'Outnumbered. Each extra battalion on one target adds weight.']
];
function setScenic(on) {
  scenic = on; document.body.classList.toggle('scenic', on); $('#scenicExit').classList.toggle('hide', !on);
  if (on) { G && (G.sel = null); if (typeof refresh === 'function' && G) refresh(); }
}
function showSettings() {
  const row = (k, name, on, off) => `<div class="setr"><span>${name}</span><button class="plaque ${SET[k] ? '' : 'alt'}" data-dlg="set:${k}">${SET[k] ? on : off}</button></div>`;
  dialog(`<h2>Settings</h2><div class="sets">
    ${row('grass', 'Moor grass', 'On', 'Off')}
    ${row('clouds', 'Fight clouds', 'On', 'Off')}
    ${row('sharp', 'Detail', 'Sharp', 'Light')}
    ${row('chips', 'Unit bar', 'On', 'Off')}
    </div>${G && G.kind === 'solo' && !G.demo ? `<h3>Dev</h3><div class="setr"><span>Jump to turn</span></div><div class="jumps">${Array.from({ length: E.MAXTURNS }, (_, i) => i + 1).map(n => `<button class="plaque ${n === cur().turn + 1 ? '' : 'alt'}" data-dlg="jump:${n}" ${n <= cur().turn + 1 ? 'disabled' : ''}>${n}</button>`).join('')}</div><div class="row"><button class="plaque ${fpsBox ? '' : 'alt'}" data-dlg="dev:fps">Frame time</button><button class="plaque ${STROKE.on.value ? '' : 'alt'}" data-dlg="dev:stroke">Strokes</button></div>` : ''}<div class="row"><button class="plaque alt" data-dlg="scenic">Scenic view</button><button class="plaque" data-dlg="ok">Close</button></div>`, k => {
    if (k === 'scenic') return setScenic(true);
    if (k.startsWith('jump:')) return devJump(+k.slice(5));
    if (k === 'dev:fps') { if (fpsBox) { fpsBox.remove(); fpsBox = null; } else { fpsBox = document.createElement('div'); fpsBox.className = 'fpsbox'; document.body.appendChild(fpsBox); fpsAcc = []; } return showSettings(); }
    if (k === 'dev:stroke') { STROKE.on.value = STROKE.on.value ? 0 : 1; fpsAcc = []; return showSettings(); }

    if (!k.startsWith('set:')) return;
    const key = k.slice(4); SET[key] = !SET[key]; store.set('rf_set', SET);
    if (key === 'grass' && tuftMesh) tuftMesh.visible = SET.grass;
    if (key === 'clouds' && !SET.clouds) clearBrawls();
    if (key === 'sharp') { resizeRT(); sizeFogRT(); }
    if (key === 'chips' && G && mode === 'plan') renderTray();
    showSettings();
  });
}
// dev: play the turns up to n at once with every army holding (so nobody wins on the way), then pick up from turn n
function devJump(n) {
  if (!G || G.kind !== 'solo' || G.demo) return;
  if (anim) finishAnim();
  for (let guard = 0; cur().turn + 1 < n && cur().winner < 0 && guard < E.MAXTURNS; guard++) {
    const t = cur().turn + 1;
    for (let i = 0; i < G.n; i++) if (!G.subs[t + ':' + i]) G.subs[t + ':' + i] = i === G.me ? { orders: {}, clan: (G.plan && G.plan.clan) || null } : { orders: {} };
    const before = G.res.turns.length; recompute(); if (G.res.turns.length === before) break;
  }
  G.watched = G.res.turns.length; saveSolo(); freshPlan(); catchUp();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && scenic) setScenic(false); });
$('#scenicExit').addEventListener('click', () => setScenic(false));
function showGuide() {
  dialog(`<h2>Field guide</h2><p class="note">In a clash the scale tips toward the side that loses fewer men. Each sign below is a weight added to one pan.</p>
    <div class="guide">${FXSAY.map(([k, t]) => `<div class="gi">${fxChip(k, true)}<span><b>${FXNAME[k]}</b>${t}</span></div>`).join('')}</div>
    <div class="row"><button class="plaque" data-dlg="ok">Close</button></div>`);
}
function showStandings() {
  const st = cur();
  dialog(`<h2>Standings</h2><p class="note">First to ${E.WIN_VP} glory wins. Turn ${st.turn + 1} of at most ${E.MAXTURNS}.</p><div class="list">${st.players.map((p, i) => i).sort((a, b) => st.players[b].vp - st.players[a].vp).map(i => `<div class="mrow"><div class="who grow"><i style="background:${esc(colorOf(i))}"></i>${esc(nameOf(i))}</div><b>★${st.players[i].vp}</b><span class="note">${E.men(st, i)} men · ${st.units.filter(u => u.seat === i).length} bn</span></div>`).join('')}</div>
    <p class="note">Objectives: ${curMap.objNames.map((n, i) => `${n} ${st.obj[i] >= 0 ? '(' + esc(nameOf(st.obj[i])) + ')' : '(unclaimed)'}`).join(' · ')}</p><div class="row"><button class="plaque" data-dlg="ok">Close</button></div>`);
}
$('#standBtn').addEventListener('click', () => { if (G && !G.demo) showStandings(); });
$('#menuBtn').addEventListener('click', () => dialog(`<h2>Menu</h2><div class="list">${mode === 'plan' ? `<button class="plaque alt" data-dlg="fc">${forecast ? 'Hide preview' : 'Preview this turn'}</button>` : ''}${G && G.res && G.res.turns.length && mode !== 'play' ? '<button class="plaque alt" data-dlg="replay">Replay last turn</button>' : ''}<button class="plaque alt" data-dlg="scenic">Scenic view</button><button class="plaque alt" data-dlg="settings">Settings</button><button class="plaque alt" data-dlg="guide">Field guide</button><button class="plaque alt" data-dlg="rules">Rules of battle</button><button class="plaque alt" data-dlg="stand">Standings</button><button class="plaque alt" data-dlg="help">How to command</button><button class="plaque red" data-dlg="home">Leave to home</button><button class="plaque" data-dlg="ok">Back to the field</button></div>`, k => {
  if (k === 'fc') {
    if (forecast) { forecast = null; refresh(); return; }
    forecast = computeForecast(); G.sel = null; refresh();
    const f = forecast;
    dialog(`<h2>Preview of this turn</h2><p>If every enemy stood still, you would deal <b>${f.dealt}</b> and take <b>${f.taken}</b>${f.routed ? `, routing ${f.routed} battalion${f.routed > 1 ? 's' : ''}` : ''}${f.lost ? `, losing ${f.lost}` : ''}.${f.caps.length ? ` You would hold ${f.caps.join(' and ')}.` : ''}</p><p class="note">Shaded hexes show where your men end up. Enemies will move too, so treat it as a guide.</p><div class="row"><button class="plaque" data-dlg="ok">Close</button></div>`);
  }
  else if (k === 'replay') { const ts = G.res.turns, i = ts.length - 1, pm = mode; playTurn(ts[i], G.res.states[i], () => setMode(pm)); }
  else if (k === 'rules') showRules();
  else if (k === 'guide') showGuide();
  else if (k === 'settings') showSettings();
  else if (k === 'scenic') setScenic(true);
  else if (k === 'stand') showStandings(); else if (k === 'home') goHome();
  else if (k === 'help') dialog(`<h2>How to command</h2><ul>${[...document.querySelectorAll('#home details li')].map(li => `<li>${li.innerHTML}</li>`).join('')}</ul><div class="row"><button class="plaque" data-dlg="ok">Got it</button></div>`);
}));
$('#speedBtn').textContent = speed + 'x';
$('#speedBtn').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; store.set('rf_speed', speed); $('#speedBtn').textContent = speed + 'x'; });
$('#skipBtn').addEventListener('click', () => finishAnim());
$('#followBtn').addEventListener('click', () => { follow = !follow; store.set('rf_follow', follow); $('#followBtn').setAttribute('aria-pressed', String(follow)); });
$('#followBtn').setAttribute('aria-pressed', String(follow));

// ================= home + demo =================
let oppCount = store.get('rf_opp', 3);
function renderHome() {
  $('#oppSeg').innerHTML = [1, 2, 3, 4, 5].map(k => `<button aria-pressed="${k === oppCount}" data-opp="${k}">${k}</button>`).join('');
  const saved = store.get('rf4_solo', null); let savedTurn = 0;
  if (saved && saved.seats) { try { const sts = replayFor(Object.assign({ kind: 'solo', me: 0, remote: {} }, saved)).states, st = sts[sts.length - 1]; savedTurn = st.winner >= 0 ? 0 : st.turn + 1; } catch (e) { savedTurn = 0; } }
  $('#soloRow').innerHTML = (savedTurn ? `<button class="plaque alt" id="contBtn">Continue · turn ${savedTurn}</button>` : '') + `<button class="plaque" id="soloBtn">${savedTurn ? 'New battle' : 'Start'}</button>`;
  startDemo(); renderOnline();
}
$('#home').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.opp) { oppCount = +t.dataset.opp; store.set('rf_opp', oppCount); $('#oppSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.opp === oppCount))); }
  else if (t.id === 'soloBtn') pickGlen(arch => pickFoe(level => { const g = newSolo(oppCount, arch, level); G = g; saveSolo(); startGame(g); }));
  else if (t.id === 'contBtn') { const s = store.get('rf4_solo', null); if (s) startGame(Object.assign({ kind: 'solo', me: 0 }, s)); }
  else if (t.id === 'installBtn') installApp();
  else if (t.dataset.open) openMatch(t.dataset.open);
  else homeOnline(t);
});
$('#home').addEventListener('keydown', e => { if (e.target.id === 'nameIn' && e.key === 'Enter') $('#nameBtn').click(); });
let demo = null;
function startDemo() {
  const n = 4, seed = (Math.random() * 1e9) | 0;
  G = { demo: true, kind: 'solo', n, seed, me: -1, seats: COLORS.slice(0, n).map((c, i) => ({ bot: true, name: BOT_NAMES[i], color: c })), subs: {}, remote: {} };
  const st = E.newState(seed, n); demo = { state: st, seed, map: E.genMap(seed, n) };
  G.res = { states: [st], turns: [], map: demo.map };
  buildWorld(demo.map); setupCamps(st); setFlags(st.obj, st.ham); showStatic(stateFrame(st));
  cam.spin = true; cam.el = 1.0; layout(); overview();
  demoTurn();
}
function demoTurn() {
  if (!G || !G.demo || mode !== 'home') return;
  if (demo.state.winner >= 0 || demo.state.turn >= 12) { startDemo(); return; }
  const st = demo.state, res = E.runTurn(st, st.players.map((_, i) => E.aiSub(st, demo.map, i, demo.seed)), demo.map);
  demo.state = res.state; G.res.states.push(res.state);
  const g = G;
  playTurn(res, st, () => { if (G === g) { setupCamps(res.state); setTimeout(demoTurn, 600); } });
}
function goHome() { if (window.RF_OLDENG) { location.replace(location.pathname); return; } online.lobby = null; online.unsubs.forEach(u => { try { u(); } catch (e) {} }); online.unsubs = []; anim = null; clearFx(); forecast = null; setMode('home'); renderHome(); }

// ================= online =================
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let netP = null;
function loadNet() {
  if (window.RFNet) return Promise.resolve(window.RFNet);
  return netP || (netP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'net.js'; s.onload = () => ok(window.RFNet); s.onerror = () => { netP = null; s.remove(); no(new Error('net')); }; document.head.appendChild(s); }));
}
async function goOnline() { if (online.uid) return; online.net = await loadNet(); online.uid = await online.net.signIn(); store.set('rf5_on', 1); }
const myName = () => store.get('rf5_name', ''), nameKey = n => n.trim().toLowerCase().replace(/\s+/g, ' ');
const NAME_OK = /^[\p{L}\p{N}][\p{L}\p{N} '_-]{0,15}$/u, ID_OK = /^[A-Z0-9]{5,12}$/;
const why = e => e && e.code ? ` (${String(e.code).replace('firestore/', '')})` : '';
const social = { on: false, games: null, friends: [], older: [], join: '', add: '', err: '' };
// ---- battle names
const FIELD_ADJ = 'Ashen Barren Bitter Black Bleak Blighted Bloody Boggy Bracken Broken Burning Craggy Crimson Cruel Cursed Defiant Desolate Doomed Drowned Fallen Fearless Fierce Forsaken Frozen Ghostly Grim Haunted Heathered Hollow Howling Iron Lonely Merciless Misty Mossy Peaty Raging Relentless Restless Rugged Ruthless Savage Scarred Shattered Silent Stony Stormy Sundered Thundering Unyielding Vengeful Weeping Wild Windswept Wintry'.split(' ');
const FIELD_PLACE = 'Bealach Ben Bog Brae Broch Burn Cairn Corrie Crag Firth Ford Glen Heath Knoll Loch Moor Pass Pinewood Ridge Skerry Strath Tor'.split(' ');
const FIELD_THE = 'Banner Battlements Braes Claymore Feud Glens Highlands Isles Lochs Lowlands Marches Moors Muster Raid Reckoning Schiltron Shieldwall Siege Targe Vanguard Warband Warhorn'.split(' ');
function battleName(seed, taken) {
  const r = E.rng((seed | 0) ^ 0x2f6e2b1);
  for (let k = 0; ; k++) {
    const i = r() % (FIELD_PLACE.length + FIELD_THE.length), a = FIELD_ADJ[r() % FIELD_ADJ.length];
    const n = i < FIELD_PLACE.length ? (r() % 4 === 0 ? 'The ' : '') + a + ' ' + FIELD_PLACE[i] : 'The ' + a + ' ' + FIELD_THE[i - FIELD_PLACE.length];
    if (k > 40 || !taken || !taken.includes(n)) return n;
  }
}
const gameName = md => (md && md.name) || battleName(Number(md && md.seed) | 0);
function initOnline() {
  const q = new URLSearchParams(location.search), m = (q.get('m') || '').toUpperCase();
  if (ID_OK.test(m)) social.join = m; if (q.get('f')) social.add = q.get('f').slice(0, 16);
  if ((social.join || social.add) && !window.RF_OLDENG) history.replaceState(null, '', location.pathname);
  renderOnline(); if (myName()) startSocial();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'home') { if (myName() && !social.on) startSocial(); else renderOnline(); } });
// sign in, hold the name, then keep games and friends live for as long as the page is open
let socialP = null;
function startSocial() { return socialP || (socialP = startSocial0().finally(() => { socialP = null; })); }
async function startSocial0() {
  if (social.on) return true;
  social.err = '';
  try {
    const name = myName(), key = nameKey(name);
    await goOnline();
    if (store.get('rf5_held', '') !== key) {
      if (!(await online.net.claimName(online.uid, name, key, store.get('rf5_held', '')))) { social.err = 'That name is taken.'; renderOnline(); return false; }
      store.set('rf5_held', key);
    }
  } catch (e) { social.err = 'Could not connect.' + why(e); renderOnline(); return false; }
  social.on = true;
  const lost = e => { social.on = false; social.err = 'Connection lost.' + why(e); renderOnline(); };
  online.net.watchGames(online.uid, (gs, cached) => { if (cached && !gs.length) return; social.games = gs; gs.forEach(g => maybeStart(g.id, g)); renderOnline(); }, lost);
  online.net.watchFriends(online.uid, fs => { social.friends = fs; renderOnline(); renderFriendList(); }, lost);
  // games from before invites, known only to this device
  Promise.all(store.get('rf5_codes', []).slice(-12).map(c => online.net.match(c).then(m => m && !m.open ? Object.assign({ id: c }, m) : null).catch(() => null))).then(l => { social.older = l.filter(Boolean); renderOnline(); });
  if (social.add) { const f = social.add; social.add = ''; addFriend(f).then(m => toast(m)); }
  if (social.join) { const j = social.join; social.join = ''; joinMatch(j); }
  return true;
}
async function saveMyName(raw) {
  const name = raw.trim().replace(/\s+/g, ' '), key = nameKey(name), old = store.get('rf5_held', '');
  if (!NAME_OK.test(name)) return name ? 'Use letters and numbers, up to 16.' : 'Enter your name.';
  try {
    await goOnline(); if (!(await online.net.claimName(online.uid, name, key, old))) return 'That name is taken.';
    store.set('rf5_name', name); store.set('rf5_held', key); social.err = '';
    social.friends.forEach(f => online.net.renameFriend(f.id, online.uid, name).catch(() => {}));
    return '';
  } catch (e) { return 'Could not save.' + why(e); }
}
const isIn = g => !g.in || g.in.includes(online.uid);
const answered = g => (g.in || []).filter(u => (g.open || []).includes(u)).length;
function renderOnline() {
  const el = $('#onlineBody'); if (!el || mode !== 'home') return;
  if (!myName() || social.err === 'That name is taken.') {
    if ($('#nameIn') && document.activeElement === $('#nameIn')) { onlineErr(social.err); return; }
    el.innerHTML = `<div class="row"><input class="code" id="nameIn" maxlength="16" placeholder="Your name" autocomplete="nickname" aria-label="Your name" style="text-transform:none;letter-spacing:0" value="${esc(myName())}"><button class="plaque" id="nameBtn" style="flex:none">Go</button></div><p class="err" id="onlineErr">${esc(social.err)}</p>`;
    return;
  }
  const asks = social.friends.filter(f => !f.ok && f.from !== online.uid).length;
  const games = (social.games || []).concat(social.older).sort((a, b) => (isIn(a) - isIn(b)) || (b.created || 0) - (a.created || 0));
  el.innerHTML = `<div class="list" id="myList">${games.map(g => {
    const id = esc(g.id), host = g.names && g.names[g.host];
    if (!isIn(g)) return `<div class="mrow" data-code="${id}"><div class="grow"><b>${esc(gameName(g))}</b><small>${esc(host || 'A friend')} invites you</small></div><button class="plaque" data-join="${id}">Join</button><button class="plaque alt x" data-leave="${id}" aria-label="Decline">✕</button></div>`;
    return `<div class="mrow" data-code="${id}"><div class="grow"><b>${esc(gameName(g))}</b><small>${g.started ? 'Loading…' : g.open ? `Waiting for players · ${answered(g)}/${g.open.length}` : 'In lobby'}</small></div><button class="plaque alt" data-open="${id}">Open</button></div>`;
  }).join('')}</div><div class="row"><button class="plaque" id="createBtn">New game</button><button class="plaque alt" id="friendsBtn">Friends${asks ? ' <span class="og idle">!</span>' : ''}</button></div><p class="err" id="onlineErr">${esc(social.err)}</p>${canInstall() ? '<div class="row"><button class="plaque alt" id="installBtn">Add to home screen</button></div>' : ''}`;
  if (online.uid) games.filter(g => g.started).forEach(g => matchStatus(g.id, g).then(s => {
    const row = el.querySelector(`[data-code="${g.id}"]`); if (!row) return;
    row.querySelector('small').textContent = s.text; const b = row.querySelector('button'); if (s.go) b.classList.remove('alt');
    if (s.over && !row.querySelector('.x')) row.insertAdjacentHTML('beforeend', `<button class="plaque alt x" data-leave="${esc(g.id)}" aria-label="Remove">✕</button>`);
  }));
}
// ---- friends
const friendOf = f => { const u = f.users.find(x => x !== online.uid); return { uid: u, name: (f.names && f.names[u]) || 'Commander' }; };
const myFriends = () => social.friends.filter(f => f.ok).map(friendOf).sort((a, b) => a.name.localeCompare(b.name));
async function addFriend(raw) {
  const key = nameKey(raw); if (!key) return 'Enter a name.'; if (key === nameKey(myName())) return "That's you.";
  try {
    const p = NAME_OK.test(raw.trim()) ? await online.net.findName(key) : null; if (!p) return 'Nobody by that name.';
    const f = social.friends.find(x => x.users.includes(p.uid));
    if (f && f.ok) return `${p.name} is already a friend.`;
    if (f && f.from !== online.uid) { await online.net.okFriend(f.id); return `${p.name} is now a friend.`; }
    if (!f) await online.net.askFriend(online.uid, myName(), p.uid, p.name);
    return `Asked ${p.name}.`;
  } catch (e) { return 'Could not add.' + why(e); }
}
function renderFriendList() {
  const el = $('#frList'); if (!el) return;
  const asks = social.friends.filter(f => !f.ok && f.from !== online.uid), sent = social.friends.filter(f => !f.ok && f.from === online.uid), ok = social.friends.filter(f => f.ok);
  const row = (f, small, btns) => `<div class="mrow"><div class="grow"><b>${esc(friendOf(f).name)}</b>${small ? `<small>${small}</small>` : ''}</div>${btns}</div>`;
  const x = (f, l) => `<button class="plaque alt x" data-fdrop="${esc(f.id)}" aria-label="${l}">✕</button>`;
  el.innerHTML = asks.map(f => row(f, 'Wants to be friends', `<button class="plaque" data-fok="${esc(f.id)}">Accept</button>${x(f, 'Decline')}`)).join('') + ok.map(f => row(f, '', x(f, 'Remove'))).join('') + sent.map(f => row(f, 'Asked', x(f, 'Cancel'))).join('');
}
function showFriends() {
  dialog(`<h2>Friends</h2><div class="row"><input class="code" id="frIn" maxlength="16" placeholder="Friend's name" autocomplete="off" aria-label="Friend's name" style="text-transform:none;letter-spacing:0"><button class="plaque" id="frAdd" style="flex:none">Add</button></div><p class="note" id="frMsg"></p><div class="list" id="frList"></div>
    <h3>Your name</h3><div class="row"><input class="code" id="meIn" maxlength="16" autocomplete="nickname" aria-label="Your name" style="text-transform:none;letter-spacing:0" value="${esc(myName())}"><button class="plaque alt" id="meSave" style="flex:none">Save</button></div><p class="note" id="meMsg"></p>
    <div class="row"><button class="plaque alt" id="frLink">Share my link</button><button class="plaque" data-dlg="ok">Close</button></div>`);
  renderFriendList();
}
// ---- choosing who to bring: friends to tick and a bot count. taken = seats already used
let picks = null;
function pickCrew(title, taken, skip, withBots, cb) {
  picks = { on: new Set(), bots: 0, room: 6 - taken };
  const fs = myFriends().filter(f => !skip.includes(f.uid));
  dialog(`<h2>${title}</h2><div class="list">${fs.map(f => `<button class="mrow pick" data-pick="${esc(f.uid)}" aria-pressed="false"><b class="grow">${esc(f.name)}</b><i class="tick"></i></button>`).join('') || '<p class="note">No friends to invite yet.</p>'}</div>${withBots ? '<div class="setr"><span>Bots</span><div class="row"><button class="plaque alt x" data-bots="-1" aria-label="Fewer bots">−</button><b id="botN">0</b><button class="plaque alt x" data-bots="1" aria-label="More bots">+</button></div></div>' : ''}<div class="row">${fs.length ? '' : '<button class="plaque alt" id="crewFriends">Add friends</button>'}<button class="plaque" data-dlg="next">${withBots ? 'Next' : 'Invite'}</button></div>`,
    () => { const names = {}; fs.forEach(f => { if (picks.on.has(f.uid)) names[f.uid] = f.name; }); cb(names, picks.bots); });
}
$('#dialog').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || t.dataset.dlg) return; const d = t.dataset, say = (id, m) => { const el = $(id); if (el) el.textContent = m; };
  if (d.pick) { if (picks.on.has(d.pick)) picks.on.delete(d.pick); else if (picks.on.size + picks.bots < picks.room) picks.on.add(d.pick); else toast('Six at most.'); t.setAttribute('aria-pressed', String(picks.on.has(d.pick))); }
  else if (d.bots) { picks.bots = Math.max(0, Math.min(picks.room - picks.on.size, picks.bots + (+d.bots))); say('#botN', picks.bots); }
  else if (t.id === 'crewFriends') showFriends();
  else if (t.id === 'frAdd') { t.disabled = true; const m = await addFriend($('#frIn').value); t.disabled = false; say('#frMsg', m); if (/^Asked|now a friend/.test(m) && $('#frIn')) $('#frIn').value = ''; }
  else if (t.id === 'meSave') { t.disabled = true; const m = await saveMyName($('#meIn').value); t.disabled = false; say('#meMsg', m || 'Saved.'); }
  else if (t.id === 'frLink') share('?f=' + encodeURIComponent(myName()), 'Ravenfield');
  else if (d.fok || d.fdrop) { t.disabled = true; try { await (d.fok ? online.net.okFriend(d.fok) : online.net.dropFriend(d.fdrop)); } catch (err) { t.disabled = false; say('#frMsg', 'Could not change that.' + why(err)); } }
});
async function homeOnline(t) {
  const d = t.dataset;
  if (t.id === 'nameBtn') { t.disabled = true; const m = await saveMyName($('#nameIn').value); if (m) { onlineErr(m); t.disabled = false; return; } t.blur(); renderOnline(); startSocial(); }
  else if (t.id === 'friendsBtn') { if (await startSocial()) showFriends(); }
  else if (t.id === 'createBtn') { if (await startSocial()) pickCrew('Invite', 1, [], true, (names, bots) => pickGlen(arch => bots ? pickFoe(level => createMatch(arch, level, names, bots)) : createMatch(arch, undefined, names, 0))); }
  else if (d.join) joinMatch(d.join);
  else if (d.leave) { t.disabled = true; leaveGame(d.leave); }
}
async function leaveGame(code) {
  const g = (social.games || []).find(x => x.id === code);
  store.set('rf5_codes', store.get('rf5_codes', []).filter(x => x !== code)); social.older = social.older.filter(x => x.id !== code);
  if (!g) { renderOnline(); return; }
  try { await online.net.leave(code, online.uid, !!g.started); } catch (e) { toast('Could not do that.' + why(e)); renderOnline(); }
}
// everyone who was asked has answered: whoever sees it first starts the game
const starting = new Set();
function seatPlan(m, yes) {
  const seats = yes.slice(0, 6).map(uid => ({ uid })); for (let k = 0; k < (m.bots | 0) && seats.length < 6; k++) seats.push({ bot: true });
  const r = E.rng(Number(m.seed) | 0); for (let i = seats.length - 1; i > 0; i--) { const j = r() % (i + 1); [seats[i], seats[j]] = [seats[j], seats[i]]; }
  return seats;
}
function maybeStart(code, md) {
  if (!md || md.started || !md.auto || !md.in || md.in.length < 2 || !md.in.includes(online.uid) || !md.open.every(u => md.in.includes(u)) || starting.has(code)) return;
  starting.add(code); online.net.start(code, false, seatPlan).catch(() => {}).finally(() => starting.delete(code));
}
// the state this device last worked out for the match, plus who has sent since: no need to load or replay it
async function matchStatus(code, md) {
  const k = store.get('rf5_st_' + code, null); if (k && k.over) return { text: `Over after ${k.t} turns`, over: true };
  try {
    const ps = await online.net.players(code), sent = {}; ps.forEach(p => { sent[p.id] = p.sent | 0; });
    const t = (k ? k.t : 0) + 1, alive = k ? k.alive : (md.seats || []).filter(s => s && s.uid).map(s => s.uid);
    if (alive.every(u => (sent[u] | 0) >= t)) return { text: `Turn ${t} is in`, go: true };
    const mine = alive.includes(online.uid) && (sent[online.uid] | 0) < t;
    return { text: mine ? `Your orders · turn ${t}` : `Waiting · turn ${t}`, go: mine };
  } catch (e) { return { text: 'Could not load' }; }
}
// orders of settled turns never change, so each is fetched once and kept on the device
function keepOrders(g, t, got) {
  const all = store.get('rf5_o_' + g.code, {}); all[t] = Object.assign({}, all[t], got); store.set('rf5_o_' + g.code, all);
  for (const u in got) { const r = g.remote[u] || (g.remote[u] = { subs: {} }); r.subs['r' + t] = got[u]; }
}
function buildOnlineGame(code, md) {
  const raw = (Array.isArray(md.seats) ? md.seats : []).slice(0, 6), cols = teamColors(Number(md.seed) | 0, raw.length);
  const seats = raw.map((s, i) => s && s.bot ? { bot: true, name: BOT_NAMES[i % 6], color: cols[i] } : { bot: false, uid: String(s && s.uid), color: cols[i] });
  const remote = {}, all = store.get('rf5_o_' + code, {});
  for (const t in all) for (const u in all[t]) (remote[u] || (remote[u] = { subs: {} })).subs['r' + t] = all[t][u];
  return { kind: 'online', code, seed: Number(md.seed) | 0, n: seats.length, seats, me: seats.findIndex(s => s.uid === online.uid), remote, watched: store.get('rf3_w_' + code, 0), level: md.level || undefined };
}
// bring in every turn that all living players have sent
async function syncOrders(g) {
  for (let k = 0; k < 14; k++) {
    const sts = replayFor(g).states, st = sts[sts.length - 1], t = st.turn + 1, me = online.uid;
    const alive = g.seats.filter((s, i) => !s.bot && !st.players[i].out).map(s => s.uid);
    store.set('rf5_st_' + g.code, { t: st.turn, over: st.winner >= 0, alive });
    if (st.winner >= 0 || g.me < 0 || !alive.length) return;
    const all = Math.min(...alive.map(u => online.sent[u] | 0)), mine = online.sent[me] | 0;
    if (all < t) {
      // orders sent from this seat but not on this device
      if (mine >= t && !getSubFor(g, t, g.me)) { const o = await online.net.orders(g.code, t); if (typeof o[me] === 'string') keepOrders(g, t, { [me]: o[me] }); }
      return;
    }
    // the fallen send blanks, which lets them see the turn
    if (mine < all) { const blanks = []; for (let x = mine + 1; x <= all; x++) blanks.push([x, '{}']); await online.net.send(g.code, me, blanks); online.sent[me] = all; }
    for (let x = t; x <= all; x++) {
      const o = await online.net.orders(g.code, x); if (!alive.every(u => typeof o[u] === 'string')) throw new Error('orders missing');
      keepOrders(g, x, o);
    }
  }
}
function onlineErr(msg) { const e = $('#onlineErr'); if (e) e.textContent = msg; else toast(msg); }
async function createMatch(arch, level, names, bots) {
  const btn = $('#createBtn'); if (btn) btn.disabled = true;
  try {
    const code = Array.from({ length: 10 }, () => CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0]).join(''), seed = seedFor(arch), me = online.uid, asked = Object.keys(names);
    await online.net.create(code, { host: me, name: battleName(seed, (social.games || []).map(gameName)), seed, level: level || null, created: Date.now(), started: false, bots, open: [me, ...asked], in: [me], names: Object.assign({ [me]: myName() }, names), auto: asked.length > 0, game: 'ravenfield-hex', v: 5, eng: window.RF_ENG });
    await online.net.join(code, me, myName());
    openMatch(code);
  } catch (e) { onlineErr('Could not create a game.' + why(e)); if (btn) btn.disabled = false; }
}
async function joinMatch(code) {
  try {
    const md = await online.net.match(code); if (!md) { onlineErr('That game no longer exists.'); return; }
    if (!rightEngine(code, md)) return;
    const r = md.open || !md.started ? await online.net.accept(code, online.uid, myName()) : 'ok';
    if (r !== 'ok') { onlineErr({ gone: 'That game no longer exists.', started: 'That game has already started.', full: 'That game is full.' }[r]); return; }
    openMatch(code);
  } catch (e) { onlineErr('Could not join.' + why(e)); }
}
// a match plays on the engine it started on; reload the page with that one if it isn't this one
function rightEngine(code, md) {
  if (md.eng === window.RF_ENG) return true;
  if (window.RF_ENGINES.includes(md.eng)) location.replace(location.pathname + '?eng=' + md.eng + '&m=' + code);
  else { const m = 'This game needs a newer version. Reload the page.'; if (mode === 'home') onlineErr(m); else toast(m); }
  return false;
}
async function openMatch(code) {
  online.unsubs.forEach(u => { try { u(); } catch (e) {} }); online.unsubs = []; anim = null;
  const Lb = { code, md: null, players: [], loaded: false, busy: false, again: false, retry: 0 }; online.lobby = Lb; online.sent = {};
  setMode('lobby'); renderLobby();
  const timer = setTimeout(() => { if (!Lb.loaded && mode === 'lobby') { const w = $('#lobbyWrap'); if (w) w.insertAdjacentHTML('beforeend', '<p class="err">Can\'t connect. Check your connection.</p>'); } }, 10000);
  const live = () => online.lobby === Lb;
  const step = async () => {
    if (!Lb.md || !Lb.players.length) return;
    if (!Lb.md.started) { maybeStart(code, Lb.md); if (mode !== 'lobby') setMode('lobby'); renderLobby(); return; }
    if (!rightEngine(code, Lb.md)) return;
    const g = buildOnlineGame(code, Lb.md);
    await syncOrders(g); if (!live()) return;
    if (!G || G.code !== code || G.demo) { startGame(g); return; }
    G.remote = g.remote;
    if (mode === 'intro') return; // the field is still forming; it reads the orders when it's done
    const before = G.res.turns.length; recompute();
    if (mode === 'play') return;
    if (G.res.turns.length > before && G.res.turns.length > G.watched) { catchUp(); return; }
    recolor(); if (mode === 'wait') renderTray();
  };
  const onChange = Lb.poke = async () => {
    if (!live()) return; if (Lb.busy) { Lb.again = true; return; }
    Lb.busy = true; clearTimeout(Lb.retry);
    try { do { Lb.again = false; await step(); } while (Lb.again && live()); }
    catch (e) { if (live()) { toast('Connection trouble. Retrying.'); Lb.retry = setTimeout(onChange, 4000); } }
    finally { Lb.busy = false; }
  };
  try { await goOnline(); } catch (e) { return; }
  if (!live()) return;
  online.unsubs.push(online.net.watchMatch(code, (md, cached) => { Lb.md = md; if (!cached) { Lb.loaded = true; clearTimeout(timer); } if (!md && Lb.loaded) { toast('That game no longer exists.'); goHome(); return; } onChange(); }, () => { clearTimeout(timer); toast('Connection lost.'); }));
  online.unsubs.push(online.net.watchPlayers(code, ps => { Lb.players = ps; ps.forEach(p => { if (p.name) online.names[p.id] = p.name; online.sent[p.id] = Math.max(online.sent[p.id] | 0, p.sent | 0); }); onChange(); }, () => {}));
}
const siteUrl = () => window.top === window.self && /^https?:/.test(location.protocol) ? location.origin + location.pathname : null;
async function share(q, title) {
  const url = (siteUrl() || 'https://shareefjoseph.com/ravenfield/') + q;
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch (e) { toast(url); }
}
// ---- home screen
let installEv = null;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canInstall = () => !!siteUrl() && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone && (!!installEv || isIOS);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (mode === 'home') renderOnline(); });
async function installApp() {
  if (installEv) { const e = installEv; installEv = null; e.prompt(); await e.userChoice; renderOnline(); return; }
  dialog('<h2>Add to home screen</h2><p>In Safari, tap Share, then Add to Home Screen.</p><div class="row"><button class="plaque" data-dlg="ok">Close</button></div>');
}
if (siteUrl() && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
function renderLobby() {
  const Lb = online.lobby, w = $('#lobbyWrap'); if (!Lb) return;
  const md = Lb.md; if (!md) { w.innerHTML = '<div><p class="note">Loading…</p></div><button class="plaque alt" id="lobbyHome">Home</button>'; return; }
  const isHost = md.host === online.uid, yes = md.in || Lb.players.map(p => p.id), open = md.open || yes, nm = u => (md.names && md.names[u]) || online.names[u] || 'Commander';
  const bots = Math.max(0, Math.min(5, md.bots | 0)), total = open.length + bots, wait = open.filter(u => !yes.includes(u));
  const row = (n, tag) => `<div class="mrow"><div class="who grow"><i style="background:#8a7a62"></i>${n}</div>${tag}</div>`;
  w.innerHTML = `<div><h1 style="font-size:36px">${esc(gameName(md))}</h1><p class="note">${wait.length || yes.length < 2 && !bots ? 'Waiting for players' : isHost ? 'Ready to start' : 'Waiting for the host'}</p></div>
  <div class="box paper"><h2>Players (${total}/6)</h2><div class="list">
    ${yes.map(u => row(u === online.uid ? 'You' : esc(nm(u)), u === md.host ? '<span class="badge">Host</span>' : '')).join('')}
    ${wait.map(u => row(esc(nm(u)), '<span class="pill note">Invited</span>')).join('')}
    ${Array.from({ length: bots }, (_, i) => row(`${BOT_NAMES[i]} (bot)`, '')).join('')}
  </div>
  <div class="row">${isHost ? `<button class="plaque alt" id="moreBtn" ${total < 6 ? '' : 'disabled'}>Invite friends</button>` : ''}<button class="plaque alt" id="inviteBtn">Share link</button></div>
  ${isHost ? `<div class="row"><button class="plaque alt" id="botMinus" ${bots ? '' : 'disabled'}>Remove bot</button><button class="plaque alt" id="botPlus" ${total < 6 ? '' : 'disabled'}>Add bot</button></div><button class="plaque" id="startBtn" ${yes.length + bots >= 2 ? '' : 'disabled'}>${wait.length ? 'Start without them' : 'Start'}</button>` : ''}</div>
  <div class="row"><button class="plaque alt" id="quitBtn">${isHost ? 'Cancel game' : 'Leave game'}</button><button class="plaque alt" id="lobbyHome">Home</button></div>`;
}
$('#lobby').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return;
  const Lb = online.lobby; if (!Lb) return; const md = Lb.md, N = online.net;
  const run = async (f, msg) => { t.disabled = true; try { return await f(); } catch (err) { toast(msg + why(err)); t.disabled = false; } };
  if (t.id === 'lobbyHome') { goHome(); return; } if (!md) return;
  if (t.id === 'inviteBtn') share('?m=' + Lb.code, gameName(md));
  else if (t.id === 'moreBtn') pickCrew('Invite', (md.open || md.in || Lb.players).length + (md.bots | 0), md.open || [], false, names => { if (Object.keys(names).length) run(() => N.invite(Lb.code, names), 'Could not invite.'); });
  else if (t.id === 'botPlus' || t.id === 'botMinus') run(() => N.update(Lb.code, { bots: Math.max(0, Math.min(5, (md.bots | 0) + (t.id === 'botPlus' ? 1 : -1))) }), 'Could not change bots.');
  else if (t.id === 'startBtn') { const r = await run(() => N.start(Lb.code, true, seatPlan, Lb.players.map(p => p.id)), 'Could not start.'); if (r === 'few') { toast('Need at least 2 players.'); t.disabled = false; } }
  else if (t.id === 'quitBtn') {
    const host = md.host === online.uid;
    dialog(`<h2>${host ? 'Cancel' : 'Leave'} ${esc(gameName(md))}?</h2><div class="row"><button class="plaque alt" data-dlg="no">No</button><button class="plaque" data-dlg="yes">Yes</button></div>`, async k => {
      if (k !== 'yes') return; online.unsubs.forEach(u => { try { u(); } catch (err) {} }); online.unsubs = [];
      try { await (host ? N.cancel(Lb.code) : N.leave(Lb.code, online.uid, false)); } catch (err) { toast('Could not do that.' + why(err)); } goHome();
    });
  }
});

// ================= boot =================
window.addEventListener('resize', () => layout());
window.__glenNow = () => (G && curMap) ? { arch: curMap.arch || 'glen', seed: G.seed } : null;
if (location.search.includes('rftest')) window.__rf = { scene: () => scene, setMode: m => setMode(m), tapHex: (q, r) => tapHex(q, r), cur: () => cur(), restage: () => showStatic(stateFrame(cur())), camO: () => cam, ev: s => eval(s), G: () => G, fxChip: (k, g) => fxChip(k, g), ring: m => rallyRing({ mor: m }), marks: n => marksHtml(n), slow: () => { fts.forEach(f => { f.life = 99; }); }, ft: () => fts.map(f => ({ cls: f.d.className, html: f.d.innerHTML.slice(0, 60), op: f.d.style.opacity, tr: f.d.style.transform, life: f.life })), cap: (n, t, f) => captureBanner(n, t, f), zoom: d => { cam.dist = d; }, scaleDemo: k => { const m = cur().units.filter(u => u.seat === G.me); const sc = window.__sc || (window.__sc = { A: m[0], B: Object.assign({}, m[1], { seat: 1 }), base: 0.3, fx: [{ k: 'flank', mag: 50, side: 0 }, { k: 'woods', mag: 25, side: 1 }, { k: 'downhill', mag: 15, side: 0 }], R: 1.4, T: 3.5, placed: -2 }); for (let j = 0; j < 80; j++) scaleTick(sc, k, 0.5); }, aiPlan: () => { const sub = E.aiSub(cur(), curMap, G.me, 7 + cur().turn); Object.assign(G.plan.orders, sub.orders); G.plan.campSeen = true; refresh(); }, sel: (id, m) => { G.sel = id; G.mode = m || 'walk'; refresh(); }, submit: () => submit(), anim: () => anim && { sf: anim.steps[anim.i].sf || 0, t: anim.t, i: anim.i, n: anim.steps.length, kind: anim.steps[anim.i].kind, phase: anim.steps[anim.i].phase }, hexScreen: (q, r) => { const [x, z] = hx(q, r); pv.set(x, unitH(x, z), z).project(camera); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight]; } };
setMode('home'); renderHome(); requestAnimationFrame(loop); initOnline();
}
