'use strict';
/* EMBERLINE AIR MAIL — 9 sorties, 27 stages, 5 aircraft, 21 refits, 28 medals, 4 ash fronts.
   A dusk mail-and-medicine courier campaign over the Sember volcanic valleys.
   Plain canvas, no assets, no network: every pixel below is drawn by this file.
   Keys: arrows/WASD bank+climb, SHIFT throttle, SPACE drop mail/flare, 1/2 decision,
   ENTER next stage, P pause, M mute, R retry. Mouse steers. ?shot=play|decision|storm|title */
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = 1280, H = 720;
const q = new URLSearchParams(location.search);
const SHOT = q.get('shot') || '';
let seed = (parseInt(q.get('seed') || '7', 10) || 7) >>> 0;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* ---------------- campaign data: the numbered structure the title promises ---------------- */
const AIRCRAFT = [
  { name: 'Kestrel K-2', role: 'valley courier', top: 118, hold: 90 },
  { name: 'Sember Mule', role: 'heavy mail twin', top: 104, hold: 240 },
  { name: 'Ashrunner A-5', role: 'ash-proof intakes', top: 126, hold: 120 },
  { name: 'Nightjar N-1', role: 'lamp-lit night mail', top: 112, hold: 110 },
  { name: 'Caldera Queen', role: 'the big red twin', top: 132, hold: 300 },
];
const SORTIES = [
  ['First Embers', 'Teralis', 'Pinewatch'], ['Medicine Run', 'Pinewatch', 'Kolo Ford'],
  ['Ash Over Sember', 'Kolo Ford', 'Bara Hollow'], ['The Lamp Road', 'Bara Hollow', 'Veyra Steps'],
  ['River Post', 'Veyra Steps', 'Ondo Flats'], ['Caldera Mail', 'Ondo Flats', 'Rim Town'],
  ['Storm Ledger', 'Rim Town', 'Teralis'], ['Night of Nine Lamps', 'Teralis', 'Sember Gate'],
  ['Home Before Ashfall', 'Sember Gate', 'Teralis'],
];
const REFITS = ['ash filters', 'lamp array', 'cargo nets', 'skid plates', 'long tanks', 'de-ice boots',
  'flare rack', 'radio crystal', 'balloon tyres', 'extra spar', 'mail chute', 'heated pitot',
  'cargo winch', 'storm glass', 'trim tabs', 'fuel pump x2', 'lamp batteries', 'ash wipers',
  'reinforced tail', 'night compass', 'queen livery'];
const MEDALS = ['First Post', 'Soft Hands', 'Ring Threader', 'Ash Walker', 'Lamp Keeper', 'River Runner',
  'Bingo Brave', 'No-Damage', 'Medicine Saint', 'Night Owl', 'Caldera Kiss', 'Storm Reader',
  'Nine Lamps', 'Perfect Circuit', 'Flare Artist', 'Heavy Hauler', 'Valley Ghost', 'Postmaster',
  'Ember Heart', 'Clean Turn', 'On Speed', 'Low & Slow', 'High Road', 'Last Light',
  'Ashfall Ace', 'Ledger Closed', 'Home Again', 'Queen\'s Own'];
const GOAL_POOL = [
  'Thread {n} ember rings', 'Drop mail within 60 m of the lamps', 'Hold speed gates 95-115 kt',
  'Stay above 400 ft over the ridge', 'Light 3 runway flares (SPACE)', 'No airframe damage',
  'Land before the ash front closes', 'Keep bank under 30 deg in the pass',
  'Deliver the medicine chest intact', 'Cross the river bend on heading',
];
const DECISIONS = [
  { title: 'BINGO FUEL — ASH AHEAD', a: 'DIVERT TO KOLO FORD', aCost: 'safe landing, -180 cr, medicine late',
    b: 'PRESS ON THROUGH ASH', bCost: 'full pay 720 cr, filters clog, thrust -12%' },
  { title: 'LEFT FLAP JAMMED AT 10%', a: 'RTB TERALIS NOW', aCost: 'repair 240 cr, stage restarts clean',
    b: 'PRESS ON, FLAPS UP', bCost: 'she rolls right, landing speed +18 kt' },
  { title: 'SHORT FINAL — COMMIT?', a: 'LAND NOW', aCost: 'full pay 680 cr, no fuel for a second try',
    b: 'GO AROUND', bCost: 'one more circuit, burns ~6 kg, ash timer -40 s' },
  { title: 'ASH FRONT CLOSING RIM TOWN', a: 'DROP MAIL, RUN HOME', aCost: '+300 cr now, medals for this stage lost',
    b: 'RACE THE FRONT', bCost: '+900 cr if you land, airframe at risk' },
];
const RADIO = [
  ['TERALIS TOWER', 'Emberline Seven, wind 290 at 14 gusting 24, ash north of the ridge. Runway 27 lit, come home.'],
  ['MARA — CREW CHIEF', 'Left flap is jammed at ten. She will roll right — hold left stick, land flaps up.'],
  ['KOLO FORD RADIO', 'Medicine chest is the red crate, Seven. The whole ford is waiting on those lamps.'],
  ['PINEWATCH', 'Rings are lit over the river bend. Thread them clean and the valley pays double.'],
  ['SEMBER GATE', 'Ash front closing in four minutes. Whatever you decide, decide it now, Seven.'],
];

/* ---------------- state ---------------- */
const S = {
  mode: SHOT === 'title' ? 'title' : 'play', paused: false, muted: false, t: 0,
  sortie: 4, stage: 2, aircraft: 2, credits: 2450, medals: 11, refits: 9, score: 184250,
  bank: -0.32, pitch: 0.06, heading: 274, speed: 108, alt: 1240, vs: -320, throttle: 0.72,
  fuel: 0.58, rings: 9, ringsTotal: 12, streak: 14, mult: 4, discipline: 825,
  ashTimer: 237, wind: 290, windKt: 19, gust: 24, drift: 3,
  damage: { float: 38, engine: 74, flap: 10, airframe: 89, aileron: 69 },
  goalsDone: [true, true, true, false, false, false], decision: 0, banner: '', bannerT: 0,
  radio: 0, drops: 2, flares: 2, msg: '', keys: {}, mouseX: 0.5, mouseY: 0.5, useMouse: false,
  scroll: 0, shake: 0, popups: [],
};
if (SHOT === 'decision') { S.mode = 'decision'; S.decision = 1; S.radio = 1; }
if (SHOT === 'storm') { S.mode = 'play'; S.ashTimer = 214; S.radio = 4; S.banner = 'ASH FRONT CLOSING!'; }
if (SHOT === 'play') { S.banner = 'ON THE EMBERLINE! x4'; S.radio = 0; }
const stars = Array.from({ length: 140 }, () => [rnd(), rnd() * 0.42, rr(0.6, 2.2)]);
const peaksFar = Array.from({ length: 26 }, (_, i) => [i / 25, rr(0.10, 0.30)]);
const peaksNear = Array.from({ length: 20 }, (_, i) => [i / 19, rr(0.16, 0.40)]);
const village = Array.from({ length: 90 }, () => [rnd(), rr(0.66, 0.97), rr(1, 3)]);
const embers = Array.from({ length: 110 }, () => [rnd(), rnd(), rr(0.8, 2.6)]);

/* ---------------- audio (tiny, optional) ---------------- */
let AC = null;
function beep(f, d, g) {
  if (S.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), gn = AC.createGain();
    o.frequency.value = f; o.type = 'sine';
    gn.gain.setValueAtTime(g || 0.05, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(gn); gn.connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { /* silent skies */ }
}

/* ---------------- input ---------------- */
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); S.keys[k] = true; S.useMouse = false;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'p') S.paused = !S.paused;
  if (k === 'm') S.muted = !S.muted;
  if (k === ' ') dropMail();
  if ((k === '1' || k === '2') && S.mode === 'decision') chooseDecision(k === '1' ? 0 : 1);
  if (k === 'enter') nextStage();
  if (k === 'r') { S.damage.airframe = Math.min(100, S.damage.airframe + 8); S.msg = 'Stage retried — airframe patched +8%'; }
});
addEventListener('keyup', e => { S.keys[e.key.toLowerCase()] = false; });
cv.addEventListener('pointermove', e => {
  const r = cv.getBoundingClientRect();
  S.mouseX = (e.clientX - r.left) / r.width; S.mouseY = (e.clientY - r.top) / r.height; S.useMouse = true;
});
cv.addEventListener('pointerdown', () => { if (S.mode === 'title') { S.mode = 'play'; } else dropMail(); });

function dropMail() {
  if (S.mode !== 'play') return;
  S.drops++; S.flares = Math.min(3, S.flares + 1);
  S.goalsDone[4] = S.flares >= 3; S.score += 600 * S.mult;
  S.popups.push({ x: 640, y: 300, text: 'MAIL AWAY +600  ·  FLARE LIT ' + S.flares + '/3', t: 0 });
  beep(880, 0.18, 0.06);
}
function chooseDecision(i) {
  const d = DECISIONS[S.decision];
  S.msg = (i === 0 ? d.a : d.b) + ' — ' + (i === 0 ? d.aCost : d.bCost);
  if (S.decision === 1 && i === 1) { S.bank = 0.22; S.speed += 9; }
  if (i === 0) S.credits = Math.max(0, S.credits - 240); else S.credits += 420;
  S.mode = 'play'; S.banner = i === 0 ? 'DIVERTING — LAMPS LIT' : 'PRESSING ON, SEVEN'; S.bannerT = 0;
  beep(i === 0 ? 520 : 740, 0.25, 0.06);
}
function nextStage() {
  if (S.mode === 'title') { S.mode = 'play'; return; }
  S.stage++; if (S.stage > 3) { S.stage = 1; S.sortie = (S.sortie + 1) % 9; }
  S.rings = 0; S.goalsDone = [false, false, false, false, false, false];
  S.fuel = 0.92; S.ashTimer = 300; S.mode = 'play';
  S.banner = 'SORTIE ' + (S.sortie + 1) + ' · STAGE ' + S.stage + '/3 — ' + SORTIES[S.sortie][0].toUpperCase();
  S.bannerT = 0; beep(660, 0.2, 0.05);
}

/* ---------------- drawing helpers ---------------- */
function panel(x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(18,10,28,0.78)';
  ctx.strokeStyle = 'rgba(255,183,120,0.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
}
function text(s, x, y, size, color, align, bold) {
  ctx.font = (bold ? '700 ' : '') + size + 'px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function dial(cx, cy, r, label, value, frac, color) {
  ctx.fillStyle = 'rgba(24,14,36,0.92)'; ctx.strokeStyle = '#ffb778'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#ffd9ae' : 'rgba(255,217,174,0.45)'; ctx.lineWidth = i % 5 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color || '#ffcf87'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); ctx.stroke();
  ctx.fillStyle = '#ffb778'; ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, 7); ctx.fill();
  text(value, cx, cy + r * 0.42, 13, '#fff3e2', 'center', true);
  text(label, cx, cy + r + 11, 10, '#e8b98d', 'center', true);
}

/* ---------------- world: dusk sky, volcano, ridges, valley, river, runway ---------------- */
function drawWorld() {
  const storm = SHOT === 'storm';
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (storm) { sky.addColorStop(0, '#2b2038'); sky.addColorStop(0.55, '#5c3548'); sky.addColorStop(1, '#a35a44'); }
  else { sky.addColorStop(0, '#1d1440'); sky.addColorStop(0.5, '#5b2a5e'); sky.addColorStop(0.82, '#c65b3f'); sky.addColorStop(1, '#f2a65a'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r] of stars) { ctx.fillStyle = 'rgba(255,240,220,0.8)'; ctx.beginPath(); ctx.arc(x * W, y * H, r, 0, 7); ctx.fill(); }
  // low sun + glow, left of the volcano
  const sun = ctx.createRadialGradient(330, 372, 8, 330, 372, 230);
  sun.addColorStop(0, 'rgba(255,214,150,0.95)'); sun.addColorStop(0.18, 'rgba(255,160,90,0.55)'); sun.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = sun; ctx.fillRect(60, 110, 560, 520);
  ctx.fillStyle = '#ffe3b0'; ctx.beginPath(); ctx.arc(330, 372, 34, 0, 7); ctx.fill();
  // Sember volcano with ember crater + ash plume
  ctx.fillStyle = storm ? '#3a2a44' : '#4a2c50';
  ctx.beginPath(); ctx.moveTo(545, 452); ctx.lineTo(768, 208); ctx.lineTo(822, 208); ctx.lineTo(1035, 452); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.ellipse(795, 210, 30, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(795, 209, 15, 4.5, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const t = i / 15, px = 795 + t * (storm ? 260 : 150) + Math.sin(S.t * 0.7 + i) * 12, py = 200 - t * 118;
    ctx.fillStyle = 'rgba(70,52,78,' + (0.5 - t * 0.34) + ')';
    ctx.beginPath(); ctx.ellipse(px, py, 26 + t * 74, 13 + t * 26, -0.25, 0, 7); ctx.fill();
  }
  // lava rivulets
  ctx.strokeStyle = 'rgba(255,122,60,0.85)'; ctx.lineWidth = 3;
  for (const off of [-24, 2, 28]) {
    ctx.beginPath(); ctx.moveTo(795 + off, 216);
    ctx.quadraticCurveTo(795 + off * 2.4, 320, 795 + off * 4.2, 448); ctx.stroke();
  }
  ridge(peaksFar, 452, storm ? '#43304f' : '#5d3560', '#e8d7f2');
  ridge(peaksNear, 486, storm ? '#2e2138' : '#3c2547', '#f4e6d8');
  // valley floor: terraced fields converging to the runway
  const gnd = ctx.createLinearGradient(0, 452, 0, H);
  gnd.addColorStop(0, storm ? '#4a3a3a' : '#6b4636'); gnd.addColorStop(1, '#241626');
  ctx.fillStyle = gnd; ctx.fillRect(0, 452, W, H - 452);
  for (let i = 0; i < 15; i++) {
    const t = i / 14, y = 458 + Math.pow(t, 1.7) * 252;
    ctx.strokeStyle = i % 2 ? 'rgba(255,170,100,0.20)' : 'rgba(140,220,170,0.16)'; ctx.lineWidth = 1 + t * 3;
    ctx.beginPath(); ctx.moveTo(0, y + Math.sin(i * 2.1) * 4); ctx.quadraticCurveTo(640, y - 16, W, y + 5); ctx.stroke();
  }
  // river bend catching the sun
  ctx.strokeStyle = 'rgba(255,190,120,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(96, 716); ctx.quadraticCurveTo(300, 600, 470, 548);
  ctx.quadraticCurveTo(560, 520, 640, 500); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(96, 714); ctx.quadraticCurveTo(300, 598, 470, 546);
  ctx.quadraticCurveTo(560, 518, 640, 498); ctx.stroke();
  // village lamps both sides of the valley
  for (const [x, y, r] of village) {
    ctx.fillStyle = 'rgba(255,196,110,0.95)';
    ctx.beginPath(); ctx.arc(x * W, y * H, r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,90,0.20)';
    ctx.beginPath(); ctx.arc(x * W, y * H, r * 3.4, 0, 7); ctx.fill();
  }
  drawRunwayAndRings();
  // drifting embers / ash
  for (const [x, y, r] of embers) {
    const ex = ((x + S.t * 0.012 * (storm ? 3.2 : 1)) % 1) * W;
    const ey = ((y + S.t * 0.02) % 1) * H;
    ctx.fillStyle = storm ? 'rgba(210,190,200,0.55)' : 'rgba(255,170,90,0.75)';
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill();
  }
  if (storm) { // ash wall eating the right side of the sky
    const ash = ctx.createLinearGradient(760, 0, W, 0);
    ash.addColorStop(0, 'rgba(60,44,66,0)'); ash.addColorStop(1, 'rgba(46,32,54,0.88)');
    ctx.fillStyle = ash; ctx.fillRect(760, 0, W - 760, H);
  }
}
function ridge(peaks, base, color, snow) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, base);
  for (const [x, h] of peaks) ctx.lineTo(x * W, base - h * H * 0.62);
  ctx.lineTo(W, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = snow;
  for (const [x, h] of peaks) {
    if (h < 0.24) continue;
    const px = x * W, py = base - h * H * 0.62;
    ctx.beginPath(); ctx.moveTo(px - 17, py + 20); ctx.lineTo(px, py); ctx.lineTo(px + 17, py + 20);
    ctx.lineTo(px + 6, py + 13); ctx.lineTo(px, py + 19); ctx.lineTo(px - 7, py + 12); ctx.closePath(); ctx.fill();
  }
}
function drawRunwayAndRings() {
  // runway 27 ahead, lamp-lit, threshold + centreline + numbers
  const cx = 640 - S.bank * 90;
  ctx.fillStyle = '#4a3a5c';
  ctx.beginPath(); ctx.moveTo(cx - 42, 466); ctx.lineTo(cx + 42, 466); ctx.lineTo(cx + 205, 716); ctx.lineTo(cx - 205, 716); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd9ae'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 42, 466); ctx.lineTo(cx - 205, 716); ctx.moveTo(cx + 42, 466); ctx.lineTo(cx + 205, 716); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const t = i / 6, y = lerp(482, 700, Math.pow(t, 1.35)), wdt = lerp(3, 15, t);
    ctx.fillStyle = '#fff3e2'; ctx.fillRect(cx - wdt / 2, y, wdt, lerp(5, 26, t));
    for (const s of [-1, 1]) {
      const lx = cx + s * lerp(52, 224, Math.pow(t, 1.3));
      ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.arc(lx, y + 4, lerp(2.4, 6, t), 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,170,90,0.28)'; ctx.beginPath(); ctx.arc(lx, y + 4, lerp(7, 20, t), 0, 7); ctx.fill();
    }
  }
  text('27', cx, 512, 26, '#fff3e2', 'center', true);
  // ember rings to thread, next ring called out
  const ringPos = [[452, 318, 44], [560, 282, 34], [668, 262, 26], [752, 252, 19]];
  ringPos.forEach(([x, y, r], i) => {
    const done = i === 0;
    ctx.strokeStyle = done ? 'rgba(140,255,190,0.9)' : i === 1 ? '#ffd166' : 'rgba(255,150,80,0.85)';
    ctx.lineWidth = i === 1 ? 7 : 5;
    ctx.beginPath(); ctx.arc(x - S.bank * 40, y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,210,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - S.bank * 40, y, r - 5, 0, 7); ctx.stroke();
    if (done) text('✓', x - S.bank * 40, y, 30, '#8cffbe', 'center', true);
  });
  text('NEXT RING ' + (S.rings + 1) + '/' + S.ringsTotal + '  ·  420 m', 560 - S.bank * 40, 226, 15, '#ffd166', 'center', true);
  // mail drop target: lamp circle on the left bank
  ctx.strokeStyle = '#8cffbe'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(178, 612, 74, 20, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(178, 612, 44, 12, 0, 0, 7); ctx.stroke();
  text('MAIL DROP · 60 m', 178, 646, 14, '#8cffbe', 'center', true);
}

/* ---------------- the aircraft: red twin, chase view, banked ---------------- */
function drawPlane() {
  const cx = 640, cy = 512 + Math.sin(S.t * 2.1) * 4 - S.pitch * 60;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(S.bank * 0.85);
  // wings
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, '#8e2438'); wing.addColorStop(0.5, '#d64550'); wing.addColorStop(1, '#8e2438');
  ctx.fillStyle = wing;
  ctx.beginPath(); ctx.moveTo(-268, 26); ctx.lineTo(-40, -6); ctx.lineTo(40, -6); ctx.lineTo(268, 26);
  ctx.lineTo(252, 48); ctx.lineTo(38, 22); ctx.lineTo(-38, 22); ctx.lineTo(-252, 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-268, 24, 34, 9); ctx.fillRect(234, 24, 34, 9);
  // engines + prop discs
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#5c1a2c';
    ctx.beginPath(); ctx.ellipse(s * 118, 22, 30, 21, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,200,0.20)';
    ctx.beginPath(); ctx.ellipse(s * 118, 20, 13, 44, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,220,0.65)'; ctx.lineWidth = 3;
    const pa = S.t * 31 + s;
    ctx.beginPath(); ctx.moveTo(s * 118 + Math.cos(pa) * 11, 20 + Math.sin(pa) * 42);
    ctx.lineTo(s * 118 - Math.cos(pa) * 11, 20 - Math.sin(pa) * 42); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(s * 118, 20, 6, 0, 7); ctx.fill();
  }
  // fuselage, canopy, tail
  const body = ctx.createLinearGradient(0, -66, 0, 66);
  body.addColorStop(0, '#f06a5e'); body.addColorStop(0.55, '#c73347'); body.addColorStop(1, '#7c1d30');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 4, 40, 72, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9c9'; ctx.beginPath(); ctx.ellipse(0, -34, 27, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a3d5c'; ctx.beginPath(); ctx.ellipse(0, -40, 21, 27, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,225,255,0.85)'; ctx.beginPath(); ctx.ellipse(-7, -50, 8, 14, -0.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#a5273e';
  ctx.beginPath(); ctx.moveTo(-86, 66); ctx.lineTo(0, 46); ctx.lineTo(86, 66); ctx.lineTo(74, 82); ctx.lineTo(-74, 82); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d64550';
  ctx.beginPath(); ctx.moveTo(-7, 78); ctx.lineTo(0, 30); ctx.lineTo(9, 78); ctx.closePath(); ctx.fill();
  text('EMBERLINE 7', 0, 16, 15, '#fff3e2', 'center', true);
  // nav lights + landing lamp beam
  ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(-264, 34, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#52ff8a'; ctx.beginPath(); ctx.arc(264, 34, 6, 0, 7); ctx.fill();
  const beam = ctx.createLinearGradient(0, -60, 0, -230);
  beam.addColorStop(0, 'rgba(255,240,200,0.30)'); beam.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(-14, -58); ctx.lineTo(14, -58); ctx.lineTo(64, -232); ctx.lineTo(-64, -232); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* ---------------- HUD: dense, lit, every winner element on screen ---------------- */
function drawHUD() {
  const sortie = SORTIES[S.sortie];
  // top-left: campaign identity + economy
  panel(14, 12, 392, 92);
  text('EMBERLINE AIR MAIL', 28, 34, 21, '#ffd166', 'left', true);
  text('SORTIE ' + (S.sortie + 1) + '/9 · ' + sortie[0] + ' · STAGE ' + S.stage + '/3', 28, 58, 14.5, '#fff3e2', 'left', true);
  text(sortie[1] + ' → ' + sortie[2], 28, 80, 13.5, '#e8b98d');
  text(fmt(S.credits) + ' cr · ' + S.medals + '/28 medals', 392, 80, 13, '#8cffbe', 'right', true);
  // top-centre: compass strip
  panel(452, 12, 376, 44);
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((S.heading + d) % 360 + 360) % 360, x = 640 + d * 2.9;
    const label = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? 'W' : String(Math.round(hdg / 10) % 36);
    text(label, x, 28, d === 0 ? 17 : 12.5, d === 0 ? '#ffd166' : '#d9c6e8', 'center', d === 0);
    ctx.fillStyle = '#ffb778'; ctx.fillRect(x - 1, 42, 2, d === 0 ? 10 : 6);
  }
  text('▼ ' + Math.round(S.heading) + '°', 640, 66, 13, '#ffd166', 'center', true);
  // top-right: ash front pressure + score
  panel(874, 12, 392, 92, SHOT === 'storm' ? 'rgba(70,18,28,0.88)' : undefined);
  const mm = Math.floor(S.ashTimer / 60), ss = String(Math.floor(S.ashTimer % 60)).padStart(2, '0');
  text('ASH FRONT CLOSES ' + sortie[2].toUpperCase() + ' IN ' + mm + ':' + ss, 1252, 34, 16.5, '#ff9d7a', 'right', true);
  text('wind ' + S.wind + '° ' + S.windKt + ' kt gust ' + S.gust + ' · drift ' + S.drift + '° R · ash eyes 2/4', 1252, 58, 13.5, '#e8b98d', 'right');
  text('SCORE ' + fmt(S.score) + ' · DISCIPLINE ' + S.discipline + ' · STREAK ' + S.streak + ' ×' + S.mult, 1252, 80, 14.5, '#fff3e2', 'right', true);
  // left: per-stage goal checklist + bonus goals
  panel(14, 118, 318, 252);
  text('STAGE ' + S.stage + '/3 GOALS ' + S.goalsDone.filter(Boolean).length + '/6', 28, 140, 16, '#ffd166', 'left', true);
  const goals = GOAL_POOL.slice(S.sortie % 4, S.sortie % 4 + 6)
    .map(g => g.replace('{n}', String(S.ringsTotal)));
  goals.forEach((g, i) => {
    const y = 168 + i * 27, done = S.goalsDone[i];
    text(done ? '☑' : '☐', 30, y, 16, done ? '#8cffbe' : '#c9a68f', 'left', true);
    text(g, 56, y, 13.2, done ? '#b8f4d2' : '#f2e3d5');
  });
  text('BONUS +120 cr soft touchdown · +80 no-damage', 28, 338, 12.5, '#8cffbe', 'left', true);
  text('RINGS ' + S.rings + '/' + S.ringsTotal + ' · MAIL ' + S.drops + ' dropped · FLARES ' + S.flares + '/3', 28, 358, 12.5, '#e8b98d', 'left', true);
  // right: radio dialog + per-surface damage with consequences
  panel(948, 118, 318, 252);
  const [who, line] = RADIO[S.radio];
  text('📻 ' + who, 962, 140, 14.5, '#ffd166', 'left', true);
  wrap(line, 962, 164, 292, 13.5, '#fff3e2');
  text('AIRFRAME — PER-SURFACE DAMAGE', 962, 238, 13, '#ff9d7a', 'left', true);
  const dmg = [
    ['L float ' + S.damage.float + '%', 'no water landing', S.damage.float],
    ['R engine ' + S.damage.engine + '%', 'thrust −14%', S.damage.engine],
    ['L flap stuck ' + S.damage.flap + '%', 'rolls right', S.damage.flap],
    ['Aileron ' + S.damage.aileron + '%', 'roll pull', S.damage.aileron],
    ['Airframe ' + S.damage.airframe + '%', 'land gently', S.damage.airframe],
  ];
  dmg.forEach(([a, b, v], i) => {
    const y = 262 + i * 21;
    text(a, 962, y, 12.8, '#f2e3d5', 'left', true);
    text(b, 1252, y, 12.8, v < 45 ? '#ff8a7a' : '#e8b98d', 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(962, y + 8, 290, 3);
    ctx.fillStyle = v < 45 ? '#ff6b5e' : v < 75 ? '#ffb35c' : '#8cffbe';
    ctx.fillRect(962, y + 8, 290 * v / 100, 3);
  });
  // speed tape (left) + altitude tape (right)
  tape(352, 'KT', S.speed, 70, 150, 10);
  tape(884, 'FT', S.alt, 400, 2400, 200);
  // bottom instrument row: seven lit dials
  panel(300, 584, 680, 122);
  const dials = [
    ['AIRSPEED', Math.round(S.speed) + ' kt', S.speed / 160],
    ['ATTITUDE', Math.round(S.bank * 57) + '° bank', 0.5 + S.bank * 0.7],
    ['ALTITUDE', fmt(S.alt) + ' ft', S.alt / 3000],
    ['HEADING', Math.round(S.heading) + '°', S.heading / 360],
    ['VERT SPD', Math.round(S.vs) + ' fpm', 0.5 + S.vs / 2400],
    ['THROTTLE', Math.round(S.throttle * 100) + '%', S.throttle],
    ['FUEL', Math.round(S.fuel * 100) + '%', S.fuel],
  ];
  dials.forEach(([label, value, frac], i) => {
    dial(368 + i * 91, 638, 34, label, value, frac,
      label === 'FUEL' && S.fuel < 0.62 ? '#ff8a7a' : undefined);
  });
  text('9 sorties · 27 stages · 5 aircraft · 21 refits · 28 medals · 4 ash fronts · season ' + fmt(S.score),
    640, 712, 12.5, 'rgba(242,227,213,0.85)', 'center', true);
  if (S.banner) text(S.banner, 640, 150, 34, '#ffd166', 'center', true);
  if (S.msg) { panel(340, 386, 600, 34); text(S.msg, 640, 403, 14, '#fff3e2', 'center', true); }
  for (const p of S.popups) text(p.text, p.x, p.y - p.t * 42, 19, '#8cffbe', 'center', true);
  if (S.paused) text('PAUSED — P to resume', 640, 360, 34, '#fff3e2', 'center', true);
}
function wrap(s, x, y, maxW, size, color) {
  ctx.font = size + 'px "Segoe UI", system-ui, sans-serif';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { text(line, x, yy, size, color); line = ''; yy += 19; }
    line += w + ' ';
  }
  if (line) text(line, x, yy, size, color);
}
function tape(x, label, value, lo, hi, step) {
  panel(x, 396, 56, 176);
  text(label, x + 28, 412, 12, '#ffb778', 'center', true);
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    const y = 556 - (v - lo) / (hi - lo) * 128;
    if (Math.abs(v - value) < step * 0.6) continue;
    text(String(v), x + 28, y, 11, 'rgba(242,227,213,0.75)', 'center');
  }
  const y = 556 - (clamp(value, lo, hi) - lo) / (hi - lo) * 128;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + 52, y - 11); ctx.lineTo(x + 52, y + 11); ctx.closePath(); ctx.fill();
  text(String(Math.round(value)), x + 30, y, 14, '#241631', 'center', true);
}

/* ---------------- decision + title screens ---------------- */
function drawDecision() {
  ctx.fillStyle = 'rgba(16,8,24,0.55)'; ctx.fillRect(0, 0, W, H);
  const d = DECISIONS[S.decision];
  panel(290, 196, 700, 300, 'rgba(30,14,36,0.96)');
  text('⚠ DECISION — YOUR CALL, SEVEN', 640, 232, 17, '#ff9d7a', 'center', true);
  text(d.title, 640, 272, 31, '#ffd166', 'center', true);
  panel(322, 306, 306, 128, 'rgba(20,44,40,0.95)');
  text('[1] ' + d.a, 475, 340, 16.5, '#8cffbe', 'center', true);
  wrapC(d.aCost, 475, 372, 272, 14, '#eafff2');
  panel(652, 306, 306, 128, 'rgba(64,26,30,0.95)');
  text('[2] ' + d.b, 805, 340, 16.5, '#ffb35c', 'center', true);
  wrapC(d.bCost, 805, 372, 272, 14, '#fff3e2');
  text('Press 1 or 2 — Mara is waiting on the radio, ash timer still running', 640, 468, 14, '#e8b98d', 'center', true);
}
function wrapC(s, cx, y, maxW, size, color) {
  ctx.font = size + 'px "Segoe UI", system-ui, sans-serif';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { text(line, cx, yy, size, color, 'center'); line = ''; yy += 20; }
    line += w + ' ';
  }
  if (line) text(line, cx, yy, size, color, 'center');
}
function drawTitle() {
  ctx.fillStyle = 'rgba(16,8,24,0.42)'; ctx.fillRect(0, 0, W, H);
  text('EMBERLINE', 640, 168, 92, '#ffd166', 'center', true);
  text('A I R   M A I L', 640, 238, 44, '#fff3e2', 'center', true);
  text('9 sorties · 27 stages · 5 aircraft · 21 refits · 28 medals · 4 ash fronts', 640, 292, 21, '#ffb778', 'center', true);
  text('Fly mail and medicine over the Sember volcanic valleys before the ash closes every lamp-lit strip.', 640, 330, 17, '#f2e3d5', 'center');
  panel(340, 362, 600, 168, 'rgba(24,12,34,0.92)');
  SORTIES.slice(0, 5).forEach(([name, a, b], i) =>
    text((i + 1) + '. ' + name + ' — ' + a + ' → ' + b, 640, 390 + i * 27, 15.5, i === 0 ? '#ffd166' : '#f2e3d5', 'center', i === 0));
  text('…and 4 more sorties to Home Before Ashfall', 640, 518, 14, '#e8b98d', 'center', true);
  text('ENTER / CLICK to fly · arrows bank & climb · SHIFT throttle · SPACE drop mail · 1/2 decisions', 640, 574, 16, '#8cffbe', 'center', true);
  text('Captain Wren “Seven” · ' + fmt(S.credits) + ' cr · medals ' + S.medals + '/28 · best score ' + fmt(S.score), 640, 606, 15, '#fff3e2', 'center', true);
}

/* ---------------- simulation + main loop ---------------- */
let last = performance.now();
function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.paused && S.mode !== 'title') {
    S.t += dt; S.bannerT += dt;
    if (S.bannerT > 4 && SHOT !== 'storm') S.banner = '';
    const k = S.keys;
    if (S.mode === 'play') {
      if (k['arrowleft'] || k['a']) S.bank = clamp(S.bank - dt * 1.6, -0.85, 0.85);
      if (k['arrowright'] || k['d']) S.bank = clamp(S.bank + dt * 1.6, -0.85, 0.85);
      if (k['arrowup'] || k['w']) S.pitch = clamp(S.pitch + dt * 0.9, -0.4, 0.45);
      if (k['arrowdown'] || k['s']) S.pitch = clamp(S.pitch - dt * 0.9, -0.4, 0.45);
      if (S.useMouse) { S.bank = lerp(S.bank, (S.mouseX - 0.5) * 1.3, dt * 3); S.pitch = lerp(S.pitch, (0.5 - S.mouseY) * 0.7, dt * 3); }
      if (k['shift']) S.throttle = clamp(S.throttle + dt * 0.5, 0.25, 1);
      S.heading = (S.heading + S.bank * dt * 26 + 360) % 360;
      S.speed = lerp(S.speed, 62 + S.throttle * 68 - S.pitch * 42, dt * 1.4);
      S.vs = lerp(S.vs, S.pitch * 2600 - 180, dt * 2);
      S.alt = clamp(S.alt + S.vs * dt / 60, 320, 3400);
      S.fuel = Math.max(0.05, S.fuel - dt * 0.0016);
      S.ashTimer = Math.max(0, S.ashTimer - dt);
      S.scroll += dt * S.speed;
      if (Math.floor(S.t * 2) !== Math.floor((S.t - dt) * 2) && S.speed >= 95 && S.speed <= 115) {
        S.score += 25 * S.mult; S.goalsDone[2] = true;
      }
      // a decision arrives mid-stage, like the winners' games
      if (!SHOT && S.t > 26 && S.mode === 'play' && !S.decisionShown) {
        S.decisionShown = true; S.mode = 'decision'; S.decision = Math.floor(rnd() * DECISIONS.length);
      }
    }
    S.popups = S.popups.filter(p => (p.t += dt) < 2.2);
  } else { S.t += dt * 0.4; }
  drawWorld();
  drawPlane();
  if (S.mode === 'title') drawTitle(); else drawHUD();
  if (S.mode === 'decision') drawDecision();
  requestAnimationFrame(step);
}
requestAnimationFrame(step);
