// 게임 규칙과 움직임. 그리기는 draw.js, 메뉴와 카드 고르기는 ui.js.
const $ = id => document.getElementById(id);
const cv = $('cv'), C = cv.getContext('2d');
const VIEW = 384, TOP = 42; // 보이는 폭과 위로 잘라낸 높이
const SPIN_CD = 5, ULT_MAX = 30; // Q 재사용 시간(초), R에 필요한 칼 적중 수
const PARRY = { win: .22, winCard: .32, cd: .6, gain: 6 }; // 패링 판정(초), 헛친 뒤 재사용, 신명 보상
// 막을 수 없는(붉은) 공격: 첫 방에는 없고, 뒤로 갈수록 자주. 준비 시간은 25% 길다. 대장은 돌진과 뛰어찍기가 늘 붉다.
const RED = { odds: [0, .25, .28, .31, .34, .37, 0], wind: 1.25, boss: ['charge', 'leap'] };
function setRed(e) { e.red = e.type === 'boss' ? RED.boss.includes(e.pat) : e.type !== 'wisp' && !e.red && Math.random() < RED.odds[run.room]; if (e.red && e.type !== 'boss') e.t = e.tw = e.t * RED.wind; snd(e.red ? 'danger' : 'warn'); } // 같은 적이 연달아 붉은 공격을 하지는 않는다
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches; // 움직임 줄이기 설정이면 화면을 흔들지 않는다
const ROOMS = 7, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sgn = v => v < 0 ? -1 : 1;
const WAVES = [
  [['grunt','grunt'],['grunt','grunt','wisp'],['grunt','grunt','grunt','wisp']],
  [['grunt','grunt','fox'],['fox','wisp','wisp'],['fox','fox','grunt','grunt']],
  [['egg','grunt','grunt'],['egg','fox','wisp','wisp'],['egg','egg','fox','grunt']],
  [['totem','grunt','grunt'],['wisp','wisp','fox','egg'],['totem!','grunt','wisp']],
  [['totem','fox','fox'],['egg','egg','wisp','wisp'],['totem','fox','egg','grunt','grunt']],
  [['totem','egg','egg'],['fox','fox','grunt','grunt','wisp'],['grunt!','grunt!','wisp','egg']],
  [['boss!']]];
const EDEF = {
  grunt:{ hp:36, spd:58, w:14, h:23, dmg:10, wind:.5, act:.16, rec:.65, range:28 },
  fox:{ hp:28, spd:72, w:20, h:13, dmg:12, wind:.55, act:.42, rec:.9, range:125 },
  wisp:{ hp:18, spd:50, w:12, h:14, dmg:8, wind:.6, act:.05, rec:1.7, range:190, fly:1 },
  totem:{ hp:95, spd:26, w:18, h:42, dmg:16, wind:.9, act:.2, rec:1.1, range:75, armor:1 },
  egg:{ hp:32, spd:0, w:12, h:28, dmg:13, wind:.5, act:.16, rec:.9, range:30 },
  boss:{ hp:1500, spd:62, w:30, h:48, dmg:17, wind:.65, act:.2, rec:.7, range:52, armor:1 } };
const ENAME = { grunt:'깨비', fox:'여우', wisp:'도깨비불', totem:'장승', egg:'달걀귀신', boss:'도깨비 대장', bolt:'벼락', boom:'폭발' };

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let run = null, P = null, mode = 'title';           // mode: title | play | draft | over
let paused = false, E = [], shots = [], zones = [], frost = [], clones = [], parts = [], nums = [], bolts = [];
let room = { W:760, plats:[], waves:[], wi:0, clearT:0, k:0, ready:false };
let cam = 0, shake = 0, stop = 0, slow = 0, clock = 0, F = {}, boltT = 0, banner = 0;
const keys = {}, press = {};
const has = id => run && run.mine.includes(id);

// ---- 소리 ----
let AC = null, muted = false; try { muted = localStorage.dkMute === '1'; } catch (e) {}
const sndAt = {};
function snd(kind) {
  if (!AC || muted) return;
  if (kind === 'hit' || kind === 'heavy') { if (AC.currentTime - (sndAt.hit || 0) < .035) return; sndAt.hit = AC.currentTime; snd(kind + '2'); } // 한꺼번에 여럿을 베어도 한 번만
  if (kind === 'parry') snd('parry2');
  const t = AC.currentTime, g = AC.createGain(); g.connect(AC.destination);
  const tone = (type, a, b, d, v) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); o.start(t); o.stop(t + d); };
  const hiss = (f, d, v) => { const n = AC.sampleRate * d | 0, bf = AC.createBuffer(1, n, AC.sampleRate), a = bf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), q = AC.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; s.buffer = bf; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); s.start(t); };
  ({ swing:() => hiss(2400, .09, .12), hit:() => tone('sine', 210, 55, .13, .5), hit2:() => hiss(1900, .07, .5), heavy:() => tone('sine', 160, 34, .24, .75), heavy2:() => hiss(1200, .13, .75), parry2:() => hiss(5200, .12, .35), kill:() => tone('sawtooth', 260, 40, .25, .09), dash:() => hiss(900, .14, .16), jump:() => tone('triangle', 260, 480, .1, .08), hurt:() => tone('sawtooth', 140, 45, .28, .16), tal:() => tone('triangle', 900, 420, .12, .08), bolt:() => hiss(3200, .3, .3), slam:() => tone('sine', 110, 30, .35, .35), warn:() => tone('square', 620, 620, .05, .025), danger:() => tone('sawtooth', 190, 95, .22, .16), pick:() => tone('triangle', 440, 880, .25, .12), parry:() => tone('triangle', 1500, 2300, .3, .22) }[kind] || (() => {}))();
}

// ---- 한 판 ----
function calcF() { F = { spd:0,heavy:0,wisp:0,shot:0,multi:0,count:0,hp:0,wind:0,dmg:0,split:0,boom:0,shield:0,dash:0,rage:0,regen:0,elite:0,bolt:0,revive:0,veil:0 }; for (const id of run.foe) for (const [k, v] of Object.entries(cardById[id].f)) F[k] += v; }
function newRun(seed) { run = { seed: seed ?? (Math.random() * 1e9 | 0), room: 0, mine: [], foe: [], hp: 100, time: 0, kills: 0, debt: false, drafts: 0, by: '' }; calcF(); }
function maxHp() { return has('glass') ? 50 : 100; }
function maxTal() { return 3 + (has('bundle') ? 2 : 0); }
function dealHand() { // 라운드마다 등급은 하나, 이미 나간 카드는 다시 안 나온다
  const r = rng(run.seed + run.drafts * 7919), odds = TIER_ODDS[Math.min(run.drafts, 6)], order = ['silver','gold','prism'];
  let x = r() * 100, t = 0; while (t < 2 && x >= odds[t]) x -= odds[t++];
  const used = new Set([...run.mine, ...run.foe]), out = [];
  for (const ti of [t, t - 1, t + 1, t - 2, t + 2]) { const pool = CARDS.filter(c => c.tier === order[ti] && !used.has(c.id)); while (pool.length && out.length < 3) out.push(pool.splice(r() * pool.length | 0, 1)[0]); }
  return { tier: order[t], cards: out };
}
function takeCards(mine, foe) { run.mine.push(mine); run.foe.push(foe); run.drafts++; calcF(); run.hp = Math.min(run.hp, maxHp()); }
function startRoom() {
  const n = run.room, r = rng(run.seed * 3 + n * 101), k = n < 3 ? 0 : n < 6 ? 1 : 2, W = n === 6 ? 620 : 760, plats = [];
  const lay = n === 6 ? [[70,176,90],[460,176,90],[255,140,110]] : [[90 + r() * 40,178,100],[260 + r() * 50,140,90],[420 + r() * 40,180,110],[585 + r() * 30,142,100]];
  for (const [x, y, w] of lay) plats.push({ x: x | 0, y, w });
  room = { W, plats, waves: WAVES[n].map(w => w.slice()), wi: 0, clearT: 0, k, ready: true }; needBiome(k);
  for (let i = 0; i < F.wisp; i++) room.waves[0].push('wisp');
  for (let i = 0; i < F.elite; i++) room.waves[room.waves.length - 1].push('grunt!');
  if (n < 6) for (const w of room.waves) for (let i = 0; i < F.count; i++) w.push('grunt'); else for (let i = 0; i < F.count; i++) room.waves[0].push('grunt');
  E = []; shots = []; zones = []; frost = []; clones = []; parts = []; nums = []; bolts = []; slow = stop = shake = 0; boltT = 4; banner = n === 1 ? 3.5 : 1.8;
  P = { x: 60, y: FLOOR, vx: 0, vy: 0, w: 10, h: 21, face: 1, onG: true, jumps: 0, coyote: 0, dashT: 0, dashCd: 0, dashN: 0, inv: 1, atkT: 0, atk: -1, atkD: 0, win: 0, hits: new Set(), parT: 0, parCd: 0, parFx: 0, pbuf: 0, footY: FLOOR, spinCd: 0, spinT: 0, ultT: 0, tal: maxTal(), talCh: 0, talCd: 0, hp: Math.min(run.hp, maxHp()), plunge: false, cloakT: 0, storm: 0, orb: 0, hurtT: 0, buf: 0, jbuf: 0, drop: 0, tcCd: 0, dead: 0, scarf: Array.from({ length: 9 }, () => [60, FLOOR - 14]) };
  if (n === 6) P.x = 110; cam = 0; mode = 'play'; paused = false;
  spawnWave(); ui.hud(true);
}
function spawnWave() {
  const list = room.waves[room.wi++]; if (!list) return;
  list.forEach((s, i) => { const el = s.endsWith('!'), type = s.replace('!', ''); let x;
    if (type === 'boss') x = room.W - 150; else { const side = room.wi === 1 ? 1 : (i % 2 ? 1 : -1); x = P.x + side * (130 + 34 * i + Math.random() * 20); if (x > room.W - 25 || x < 25) x = P.x - side * (130 + 34 * i); x = clamp(x, 25, room.W - 25); if (Math.abs(x - P.x) < 70) x = P.x < room.W / 2 ? room.W - 40 - i * 12 : 40 + i * 12; }
    addE(type, x, EDEF[type].fly ? FLOOR - 45 - Math.random() * 15 : FLOOR, el && type !== 'boss'); });
}
function addE(type, x, y, elite) {
  const d = EDEF[type], n = run.room, hp = Math.round(d.hp * (1 + .12 * (type === 'boss' ? 0 : n)) * (elite ? 2.3 : 1) * Math.max(.4, 1 + F.hp));
  const e = { type, d, x, y, vx: 0, vy: 0, w: d.w, h: d.h, hp, max: hp, face: -1, st: 'spawn', t: .7, cd: .4 + Math.random() * .8, elite, onG: !d.fly, shield: F.shield, poise: 0, flash: 0, burn: 0, burnT: 0, an: Math.random() * 9, hit: false, stun: 0, orbCd: 0, vis: 1, pat: '', kx: 0, revived: false, drop: 0 };
  E.push(e); puff(x, y - d.h / 2, 12, '#cfe6da'); return e;
}

// ---- 효과 ----
function puff(x, y, n, col, sp = 60) { for (let i = 0; i < n && parts.length < 260; i++) { const a = Math.random() * 6.28, v = Math.random() * sp + 10; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: .25 + Math.random() * .35, col, s: Math.random() < .4 ? 2 : 1 }); } }
function dust(x, y, n, dir = 0) { for (let i = 0; i < n && parts.length < 260; i++) { const t = .35 + Math.random() * .3; parts.push({ x: x + Math.random() * 10 - 5, y: y - 2, vx: dir ? dir * (20 + Math.random() * 60) : (Math.random() - .5) * 90, vy: -8 - Math.random() * 16, t, max: t, dust: 3 + Math.random() * 4 }); } }
function num(x, y, v, col) { nums.push({ x, y, v: String(Math.max(1, Math.round(v))), t: .7, col }); }
function strike(x, y) { bolts.push({ x, y, t: .22, s: Math.random() * 99 }); snd('bolt'); shake = Math.max(shake, 3); puff(x, y, 8, '#fff3b0', 90); }
function zap(e, dmg) { strike(e.x, e.y); hurtE(e, dmg, { src: 'bolt', x: e.x }); }

function hurtE(e, dmg, o) { // o: {src, x, kb, launch}
  if (e.hp <= 0 || e.st === 'spawn' || e.st === 'vanish') return false;
  const blade = o.src === 'blade';
  if (e.shield > 0 && o.src !== 'burn') { e.shield--; e.flash = .1; puff(e.x, e.y - e.h / 2, 8, '#a9e3ff'); snd('parry'); return true; }
  let crit = false;
  if (o.src !== 'burn') {
    if (has('glass')) dmg *= 2;
    if (blade) {
      if (has('mirror')) dmg *= 1.25;
      if (has('sky') && !P.onG) dmg *= 1.4;
      if (has('back') && !o.clone && sgn(e.x - (o.x ?? P.x)) === e.face) { dmg *= 2; crit = true; }
      if (o.cloak) { dmg *= 3; crit = true; }
      if (has('execute') && (e.hp - dmg) < e.max * (e.type === 'boss' ? .1 : .25)) { dmg = Math.max(dmg, e.hp); crit = true; }
    }
  }
  e.hp -= dmg; e.flash = .12;
  num(e.x + Math.random() * 8 - 4, e.y - TALL[e.type] - 2, dmg, crit ? '#ffd45c' : o.src === 'burn' ? '#ff9a4a' : '#fff');
  if (o.src !== 'burn') { puff(e.x, e.y - e.h / 2, 6, '#ffe6b0', 120); snd(blade && (crit || o.heavy) ? 'heavy' : 'hit'); if (o.src === 'tal') stop = Math.max(stop, .03); }
  if (blade) {
    const big = crit || o.heavy; stop = Math.max(stop, big ? .1 : .055); shake = Math.max(shake, big ? 4.5 : 2.4);
    if (big) puff(e.x, e.y - e.h / 2, 8, '#fff', 150);
    run.ult = Math.min(ULT_MAX, (run.ult || 0) + (P.ultT > 0 ? 0 : 1));
    P.talCh++; if (P.talCh >= 4) { P.talCh = 0; P.tal = Math.min(maxTal(), P.tal + 1); }
    if (has('storm') && ++P.storm >= 5) { P.storm = 0; for (const t of [...E]) if (t.x > cam - 10 && t.x < cam + VIEW + 10) zap(t, 20); }
  }
  const kb = (o.kb ?? 90) * (1 - Math.min(.8, F.heavy)) * (e.type === 'boss' ? .1 : e.d.armor || e.elite ? .3 : 1); if (o.src !== 'burn') { e.kx = sgn(e.x - (o.x ?? P.x)) * kb; if (o.launch && !e.d.armor && !e.elite) e.vy = -o.launch; }
  if (!e.d.armor && !e.elite && o.src !== 'burn' && o.src !== 'orbit' && e.poise <= 0 && (e.st === 'wind' || e.st === 'walk' || e.st === 'rec')) { e.st = 'rec'; e.t = .3; e.poise = 1.3; } // 한 번 움찔하면 잠시 버틴다
  if (e.hp <= 0) killE(e);
  return true;
}
function killE(e) {
  if (F.revive && !e.revived && e.type !== 'boss' && Math.random() < F.revive) { e.revived = true; e.hp = e.max * .5; e.st = 'spawn'; e.t = .8; puff(e.x, e.y - 10, 16, '#7be0c8'); return; }
  run.kills++; snd('kill'); stop = Math.max(stop, .08); puff(e.x, e.y - e.h / 2, 22, '#7be0c8', 110); puff(e.x, e.y - e.h / 2, 8, '#ffd45c', 90);
  if (has('blood')) { P.hp = Math.min(maxHp(), P.hp + 3); }
  if (F.boom && e.type !== 'boss') zones.push({ x: e.x, y: e.y - 8, r: 30, t: .9, max: .9, dmg: 14, kind: 'boom' });
  if (F.split && e.type !== 'wisp' && e.type !== 'boss' && Math.random() < F.split) addE('wisp', e.x, e.y - 30);
  if (e.type === 'boss') { for (const o of E) if (o !== e) { o.hp = 0; puff(o.x, o.y - 8, 14, '#7be0c8'); } shots = []; zones = []; stop = .25; shake = 8; }
}
function reflectShot(s, back) { s.foe = false; const v = Math.hypot(s.vx, s.vy) * 1.6, t = nearest(s.x, s.y, 300), a = t ? Math.atan2(t.y - t.h / 2 - s.y, t.x - s.x) : back; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.dmg = 24; s.life = 2; s.kind = 'ref'; }
function parried(src) { // src: 때린 적 또는 탄
  P.parT = 0; P.parCd = 0; P.inv = Math.max(P.inv, .35); P.parFx = .3; stop = .13; shake = Math.max(shake, 4); snd('parry');
  run.ult = Math.min(ULT_MAX, (run.ult || 0) + PARRY.gain * (has('parry') ? 2 : 1)); P.face = sgn(src.x - P.x); puff(P.x + P.face * 12, P.y - 14, 18, '#ffe48a', 150);
  if (src.type) { src.hit = true; src.st = 'rec'; src.t = src.type === 'boss' ? .8 : 1.2; src.poise = 0; src.kx = P.face * (src.type === 'boss' ? 40 : 150); src.flash = .12; }
  else if (src.kind === 'fire') reflectShot(src, P.face > 0 ? 0 : Math.PI); else src.life = 0;
  if (has('parry')) for (const e of [...E]) if (Math.abs(e.x - P.x) < 62 && Math.abs(e.y - P.y) < 40) hurtE(e, 30, { src: 'blade', heavy: true, kb: 200 });
}
function hurtP(dmg, by, x, src) { // src 가 없으면(벼락, 폭발) 패링할 수 없다
  if (P.dead || room.clearT) return false;
  if (P.dashT > 0 || P.dashInv > 0) { if (has('timecut') && P.tcCd <= 0) { slow = 1.5; P.tcCd = 2.5; snd('parry'); puff(P.x, P.y - 10, 16, '#fff'); } return false; }
  if (P.parT > 0 && src && !src.red) { parried(src); return false; }
  if (P.inv > 0) return false;
  if (has('parry') && P.atk >= 0 && P.atkT < .16) { P.inv = .5; stop = .1; shake = 4; snd('parry'); puff(P.x + P.face * 12, P.y - 14, 16, '#ffe48a', 130); for (const e of [...E]) if (Math.abs(e.x - P.x) < 62 && Math.abs(e.y - P.y) < 40) hurtE(e, 30, { src: 'blade', kb: 200 }); return false; }
  dmg = Math.round(dmg * (1 + F.dmg) * (1 + .05 * run.room)); P.hp -= dmg; P.inv = .9; P.hurtT = .22; P.atk = -1; P.plunge = false; P.vx = sgn(P.x - x) * 130; P.vy = -130; P.onG = false;
  run.by = by; stop = .07; shake = 5; snd('hurt'); num(P.x, P.y - 28, dmg, '#ff7a62'); puff(P.x, P.y - 12, 10, '#c8321f'); ui.hurt();
  if (P.hp <= 0) { if (has('debt') && !run.debt) { run.debt = true; P.hp = Math.round(maxHp() / 2); P.inv = 2; slow = 1.5; puff(P.x, P.y - 12, 40, '#ffd45c', 160); for (const e of [...E]) hurtE(e, 20, { src: 'bolt', kb: 220 }); } else { P.hp = 0; P.dead = 1.3; slow = 9; } }
  return true;
}
const over = (ax, ay, aw, ah, e) => ax < e.x + e.w / 2 && ax + aw > e.x - e.w / 2 && ay < e.y && ay + ah > e.y - e.h;

// ---- 플레이어 ----
const ATK = [{ d:.25, a:.05, b:.14, dmg:11, r:32, kb:120 }, { d:.25, a:.05, b:.14, dmg:11, r:32, kb:120 }, { d:.36, a:.09, b:.2, dmg:18, r:40, kb:270 }, { d:.4, a:.09, b:.2, dmg:20, r:42, kb:290 }];
function swing(r, h, dmg, o) { // 앞(과 쌍칼이면 뒤)을 벤다
  for (const side of has('mirror') ? [P.face, -P.face] : [P.face]) {
    const x0 = side > 0 ? P.x - 6 : P.x - r + 6 - 0;
    for (const e of [...E]) if (!P.hits.has(e) && over(x0, P.y - 26 - (h - 28) / 2, r, h, e) && hurtE(e, dmg, { src: 'blade', ...o })) { P.hits.add(e); P.struck = true; }
    for (const s of shots) if (s.foe && s.x > x0 - 6 && s.x < x0 + r + 6 && s.y > P.y - 36 && s.y < P.y + 8) { if (has('reflect')) { reflectShot(s, side > 0 ? 0 : Math.PI); snd('parry'); } }
  }
}
function nearest(x, y, max, skip) { let b = null, bd = max; for (const e of E) { if (e.hp <= 0 || e.st === 'spawn' || e.st === 'vanish' || (skip && skip.has(e))) continue; const d = Math.hypot(e.x - x, e.y - e.h / 2 - y); if (d < bd) { bd = d; b = e; } } return b; }
function shock(x, y, foe, dmg, red = false) { const both = true; for (const d of both ? [-1, 1] : [1]) shots.push({ x: x + d * 10, y: y - 6, vx: d * 165 * (foe ? 1 + F.shot : 1.2), vy: 0, r: 7, dmg, foe, life: foe ? 1.1 : .35, kind: 'wave', by: 'totem', red, hits: new Set() }); shake = Math.max(shake, 5); snd('slam'); dust(x, y, 10); puff(x, y, 6, '#d9b38a', 90); }
function throwTal() {
  if (P.tal <= 0 || P.talCd > 0) return; const n = has('bundle') ? 2 : 1; P.tal -= 1; P.talCd = .25; snd('tal');
  const t = nearest(P.x + P.face * 90, P.y - 12, 170); for (let i = 0; i < n; i++) { let a = P.face > 0 ? 0 : Math.PI; if (t && sgn(t.x - P.x) === P.face) a = Math.atan2(t.y - t.h / 2 - (P.y - 13), t.x - P.x); a += (i ? .16 : 0) * P.face; shots.push({ x: P.x + P.face * 8, y: P.y - 13, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, r: 5, dmg: 16, foe: false, life: .8, kind: 'tal' }); }
}
function spin() { // Q 회오리 베기: 둘레를 한 번에 벤다
  if (P.spinCd > 0) return; P.spinCd = SPIN_CD; P.spinT = .24; P.atk = -1; P.plunge = false; snd('swing'); snd('dash'); if (!P.onG) P.vy = -120;
  for (const e of [...E]) if (over(P.x - 46, P.y - 46, 92, 58, e)) hurtE(e, 20, { src: 'blade', heavy: true, kb: 260, launch: 130 });
}
function ult() { // R 신명: 보이는 적을 모두 베고 적 탄을 지운다
  if ((run.ult || 0) < ULT_MAX) return; run.ult = 0; P.ultT = .5; P.inv = Math.max(P.inv, .8); P.atk = -1; shots = shots.filter(s => !s.foe); snd('bolt'); snd('slam');
  for (const e of [...E]) if (e.x > cam - 10 && e.x < cam + VIEW + 10) hurtE(e, 45, { src: 'blade', kb: 160 });
  stop = .12; shake = 7;
}
function stepBody(b, dt, g) { // 중력과 한 방향 발판
  b.vy = Math.min(b.vy + g * dt, 460); const oy = b.y; b.y += b.vy * dt; b.x = clamp(b.x + b.vx * dt, 12, room.W - 12); b.onG = false; b.on = null;
  if (b.drop > 0) b.drop -= dt;
  if (b.vy >= 0) { if (b.y >= FLOOR) { b.y = FLOOR; b.vy = 0; b.onG = true; } else if (!(b.drop > 0)) for (const p of room.plats) if (oy <= p.y + .5 && b.y >= p.y && b.x > p.x - 4 && b.x < p.x + p.w + 4) { b.y = p.y; b.vy = 0; b.onG = true; b.on = p; break; } }
}
function stepP(dt) {
  if (P.dead) { P.dead -= dt; stepBody(P, dt, 900); P.vx *= .95; if (P.dead <= 0) endRun(false); return; }
  for (const k of ['inv','dashCd','talCd','cloakT','tcCd','hurtT','win','buf','jbuf','coyote','dashInv','spinCd','spinT','ultT','parT','parCd','parFx','pbuf','landT']) P[k] = Math.max(0, (P[k] || 0) - dt);
  const L = keys.left, R = keys.right, ax = (R ? 1 : 0) - (L ? 1 : 0);
  if (press.atk) P.buf = .16; if (press.jump) P.jbuf = .13; if (press.parry) P.pbuf = .1; if (P.onG) P.footY = P.y;
  const dashMax = has('twodash') ? 2 : 1;
  if (P.dashCd <= 0) P.dashN = 0;
  if (press.dash && P.dashT <= 0 && P.dashN < dashMax && !P.hurtT && P.parT <= 0) { // 대시는 공격을 끊는다
    if (ax) P.face = ax; P.dashN++; P.dashT = .17; P.dashInv = .22; P.dashCd = .62 * (1 + F.dash); P.atk = -1; P.plunge = false; P.hits = new Set(); snd('dash'); dust(P.x, P.y, 6, -P.face);
    if (has('shadow')) clones.push({ x: P.x, y: P.y, face: P.face, t: .55 });
  }
  if (P.dashT > 0) {
    P.dashT -= dt; P.vx = P.face * 330; P.vy = 0; const ox = P.x; stepBody(P, dt, 0);
    if (has('dashcut')) for (const e of [...E]) if (!P.hits.has(e) && over(Math.min(ox, P.x) - 8, P.y - 22, Math.abs(P.x - ox) + 16, 22, e) && hurtE(e, 15, { src: 'blade', kb: 30 })) P.hits.add(e);
    if (has('frost') && (!frost.length || Math.abs(frost[frost.length - 1].x - P.x) > 10)) frost.push({ x: P.x, y: P.y, t: 3.5 });
    parts.push({ x: P.x - P.face * 6, y: P.y - 6 - Math.random() * 14, vx: 0, vy: 0, t: .16, ghost: P.dashT > .08 ? 'dash0' : 'dash1', face: P.face });
    if (P.dashT <= 0) { P.vx = P.face * 110; P.hits = new Set(); if (has('cloak')) P.cloakT = 1.5; }
  } else {
    const air = !P.onG;
    // 패링: 대시 무적이 끝난 뒤에만 자세를 잡을 수 있고, 자세를 잡는 동안에는 대시와 공격이 안 나간다
    if (P.pbuf && P.parCd <= 0 && P.dashInv <= 0 && !P.hurtT && !P.plunge) { P.pbuf = 0; P.parT = has('parry') ? PARRY.winCard : PARRY.win; P.parCd = PARRY.cd; P.atk = -1; snd('swing'); }
    if (P.jbuf && !P.hurtT && !P.plunge) {
      if (keys.down && P.on) { P.drop = .2; P.jbuf = 0; P.y += 1; }
      else if (P.onG || P.coyote > 0) { P.vy = -335; P.jumps = 0; P.jbuf = 0; P.coyote = 0; P.onG = false; snd('jump'); dust(P.x, P.y, 3); if (P.atk >= 0 && P.atkT > .1) P.atk = -1; }
      else if (P.jumps < (has('cloud') ? 2 : 1)) { P.jumps++; P.vy = -305; P.jbuf = 0; snd('jump'); puff(P.x, P.y, 9, '#cfe6da'); if (has('cloud')) for (const e of [...E]) if (over(P.x - 22, P.y - 10, 44, 32, e)) hurtE(e, 12, { src: 'blade', kb: 60 }); }
    }
    if (!keys.jump && P.vy < -120 && !P.hurtT) P.vy += 1500 * dt; // 짧게 누르면 낮게 뛴다
    if (P.buf && !P.hurtT && !P.plunge && P.parT <= 0) {
      if (air && keys.down && has('plunge')) { P.plunge = true; P.buf = 0; P.atk = -1; P.vy = 420; P.hits = new Set(); }
      else if (P.atk < 0 || P.atkT > ATK[P.atk].d * .72) {
        const top = has('fourth') ? 4 : 3, n = (P.atk >= 0 || P.win > 0) ? ((P.last ?? -1) + 1) % top : 0;
        if (ax) P.face = ax; P.atk = P.last = n; P.atkT = 0; P.buf = 0; P.hits = new Set(); P.cloakHit = P.cloakT > 0 && has('cloak'); P.cloakT = 0; P.fired = false; snd('swing'); if (P.onG) P.vx = P.face * (n >= 2 ? 150 : 85); if (air && has('sky')) P.vy = 0; } }
    if (P.atk >= 0) { const a = ATK[P.atk]; P.atkT += dt;
      if (P.atkT >= a.a && P.atkT <= a.b) { swing(a.r, P.atk >= 2 ? 40 : 30, a.dmg, { kb: a.kb, heavy: P.atk >= 2, launch: P.atk === 2 ? 110 : 0, cloak: P.cloakHit });
        if (P.atk === 3 && !P.fired) { P.fired = true; for (const s of has('mirror') ? [1, -1] : [1]) shots.push({ x: P.x + P.face * s * 16, y: P.y - 13, vx: P.face * s * 290, vy: 0, r: 13, dmg: 22, foe: false, life: .7, kind: 'arc', hits: new Set() }); } }
      if (P.atkT >= a.d) { P.atk = -1; P.win = .32; } }
    if (!P.hurtT && P.parT <= 0) { if (press.tal) throwTal(); if (press.spin) spin(); if (press.ult) ult(); }
    const slowMul = (P.atk >= 0 || P.parT > 0) && P.onG ? .25 : 1, tv = ax * 128 * slowMul;
    if (!P.hurtT) { P.vx += (tv - P.vx) * Math.min(1, dt * (P.onG ? 16 : 9)); if (ax && P.atk < 0) P.face = ax; }
    if (P.plunge) { P.vx *= .8; P.vy = 430; for (const e of [...E]) if (!P.hits.has(e) && over(P.x - 12, P.y - 16, 24, 24, e) && hurtE(e, 16, { src: 'blade' })) P.hits.add(e); }
    const was = P.onG; stepBody(P, dt, has('sky') && P.atk >= 0 && P.vy >= 0 && !P.onG ? 0 : 950);
    if (was && !P.onG && P.vy >= 0) P.coyote = .09; if (!was && P.onG) { P.landT = .1; dust(P.x, P.y, 4); } if (P.onG) P.jumps = 0;
    if (P.plunge && P.onG) { P.plunge = false; shock(P.x, P.y, false, 18); P.inv = Math.max(P.inv, .15); }
  }
  if (has('orbit')) { P.orb += dt * 3.4; for (let i = 0; i < 3; i++) { const a = P.orb + i * 2.094, ox = P.x + Math.cos(a) * 34, oy = P.y - 12 + Math.sin(a) * 24; for (const e of [...E]) if (e.orbCd <= 0 && over(ox - 5, oy - 5, 10, 10, e)) { e.orbCd = .5; hurtE(e, 8, { src: 'orbit', kb: 25 }); } } }
  const run_ = P.onG && Math.abs(P.vx) > 25; let px = P.x + P.face * (P.dashT > 0 ? 8 : run_ ? 3 : -1), py = P.y - (P.dashT > 0 ? 18 : run_ ? 22 : 23); for (const s of P.scarf) { s[0] += (px - s[0]) * .55; s[1] += (py + .8 - s[1]) * .55; const dx = s[0] - px, dy = s[1] - py, d = Math.hypot(dx, dy) || 1; if (d > 2.6) { s[0] = px + dx / d * 2.6; s[1] = py + dy / d * 2.6; } px = s[0] - P.face * .9; py = s[1] + Math.sin(clock * 9 + s[0] * .2) * .5; }
}

// ---- 적 ----
function shoot(e, a, sp) { shots.push({ x: e.x, y: e.y - e.h / 2, vx: Math.cos(a) * sp * (1 + F.shot), vy: Math.sin(a) * sp * (1 + F.shot), r: 5, dmg: e.d.dmg, foe: true, life: 3, kind: 'fire', by: e.type }); }
function meleeHit(e, r, h) { if (!e.hit && over(e.face > 0 ? e.x - 6 : e.x - r + 6, e.y - h, r, h, P)) { e.hit = true; hurtP(e.d.dmg * (e.elite ? 1.3 : 1), e.type, e.x, e); } }
function stepE(e, dt0) {
  let dt = dt0 * (slow > 0 ? .15 : 1); e.flash = Math.max(0, e.flash - dt0); e.orbCd -= dt0; e.poise -= dt;
  for (const f of frost) if (Math.abs(f.x - e.x) < 14 && Math.abs(f.y - e.y) < 14) { dt *= .5; break; }
  if (e.burn > 0) { e.burn -= dt0; e.burnT -= dt0; if (e.burnT <= 0) { e.burnT += .5; hurtE(e, 4, { src: 'burn' }); } if (Math.random() < .3) parts.push({ x: e.x + Math.random() * 12 - 6, y: e.y - Math.random() * e.h, vx: 0, vy: -40, t: .3, col: '#ff9a4a', s: 2 }); if (e.hp <= 0) return; }
  if (F.regen && e.st !== 'spawn') e.hp = Math.min(e.max, e.hp + e.max * F.regen * dt * (e.type === 'boss' ? .15 : 1));
  const rage = F.rage && e.hp < e.max * .4 ? 1.35 : 1, spd = e.d.spd * (1 + F.spd) * rage, windK = Math.max(.45, 1 - F.wind) / rage, dx = P.x - e.x, ad = Math.abs(dx), dy = P.y - e.y, d = e.d;
  e.an += dt * (4 + Math.abs(e.vx) * .1); e.t -= dt; e.cd -= dt;
  e.kx *= Math.pow(.002, dt); const blind = P.cloakT > 0 || P.dead;
  if (e.st === 'spawn') { e.vx = 0; if (e.t <= 0) e.st = 'walk'; return; }
  if (e.type === 'boss') return stepBoss(e, dt, dt0, rage, windK, dx, ad);
  const busy = E.filter(o => o.st === 'wind' || o.st === 'act').length, cap = 2 + (run.room >= 4 ? 1 : 0);
  let vx = 0;
  if (e.type === 'wisp' && e.st !== 'walk') e.vy = clamp((P.footY - 10 - e.y) * 5, -110, 110); // 쏠 때부터 쉴 때까지 칼 높이로 내려온다
  if (e.st === 'walk') {
    if (e.type !== 'egg') e.face = sgn(dx);
    if (e.type === 'wisp') { const tx = P.x - sgn(dx) * 90, ty = P.footY - 50 + Math.sin(clock * 1.7 + e.an) * 8; /* 뛰어도 따라 올라가지 않게 발 디딘 높이 기준 */ vx = clamp(tx - e.x, -1, 1) * spd; e.vy = clamp((ty - e.y) * 2, -spd, spd); }
    else if (e.type === 'egg') { if (e.cd <= 0 && busy < cap && !blind) { e.st = 'vanish'; e.t = .5; puff(e.x, e.y - 12, 14, '#f3e9d2'); return; } e.face = sgn(dx); }
    else { const keep = e.type === 'fox' ? 85 : d.range * .7; if (ad > keep) vx = e.face * spd; else if (e.type === 'fox' && ad < 55) vx = -e.face * spd * .8; if (blind) vx = Math.sin(e.an) * 20;
      if (e.type === 'grunt' && e.onG) { if (dy < -28 && ad < 90 && Math.random() < dt * 2.2) e.vy = -345; if (dy > 25 && e.on) { e.drop = .25; e.y += 1; } } if (e.type === 'fox' && e.on && dy > 20) { e.drop = .25; e.y += 1; } if (e.type === 'fox' && e.onG && dy < -28 && ad < 110 && Math.random() < dt * 1.5) e.vy = -345; }
    for (const o of E) if (o !== e && !d.fly && !o.d.fly && Math.abs(o.x - e.x) < 14 && Math.abs(o.y - e.y) < 6) vx += sgn(e.x - o.x || Math.random() - .5) * 22;
    const lv = e.type === 'wisp' || Math.abs(dy) < (e.type === 'totem' ? 200 : 26);
    if (e.type !== 'egg' && e.cd <= 0 && ad < d.range && lv && busy < cap && !blind && (e.onG || d.fly)) { e.st = 'wind'; e.t = e.tw = d.wind * windK; setRed(e); }
  } else if (e.st === 'vanish') { if (e.t <= 0) { e.x = clamp(P.x - P.face * 24, 14, room.W - 14); e.y = P.y; e.vy = 0; e.face = sgn(P.x - e.x); e.st = 'wind'; e.t = e.tw = d.wind * windK; setRed(e); puff(e.x, e.y - 12, 14, '#f3e9d2'); } return; }
  else if (e.st === 'wind') { if (e.type === 'fox') vx = -e.face * 18; if (e.t <= 0) { e.st = 'act'; e.t = d.act; e.hit = false;
      if (e.type === 'wisp') { const a = Math.atan2(P.y - 12 - (e.y - 7), P.x - e.x), n = 1 + F.multi; for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * .28, 125); snd('tal'); }
      if (e.type === 'totem') { shock(e.x, FLOOR, true, d.dmg, e.red); if (F.multi) for (let i = 0; i < F.multi; i++) { shoot(e, -Math.PI / 2 - .5, 150); shoot(e, -Math.PI / 2 + .5, 150); } } } }
  else if (e.st === 'act') { if (e.type === 'grunt') { vx = e.face * 70; meleeHit(e, 34, 26); } if (e.type === 'egg') meleeHit(e, 36, 28); if (e.type === 'fox') { vx = e.face * 270; meleeHit(e, 22, 16); } if (e.type === 'totem') meleeHit(e, 26, 34); if (e.t <= 0) { e.st = 'rec'; e.t = d.rec / rage; } }
  else if (e.st === 'rec') { if (e.t <= 0) { e.st = 'walk'; e.cd = .3 + Math.random() * .9; if (e.type === 'egg') e.cd = 1 + Math.random(); } }
  e.vx = vx + e.kx;
  if (d.fly) { e.x = clamp(e.x + e.vx * dt, 12, room.W - 12); e.y = clamp(e.y + e.vy * dt, 62, FLOOR - 8); } else stepBody(e, dt, 900);
}
function stepBoss(e, dt, dt0, rage, windK, dx, ad) {
  const p2 = e.hp < e.max * .5; if (p2 && !e.p2) { e.p2 = true; shake = 7; snd('slam'); addE('wisp', e.x - 40, 120); addE('wisp', e.x + 40, 120); puff(e.x, e.y - 20, 40, '#c8321f', 160); }
  let vx = 0; const k = (p2 ? .78 : 1) * windK;
  if (e.st === 'walk') { e.face = sgn(dx); if (ad > 40) vx = e.face * e.d.spd * (1 + F.spd) * (p2 ? 1.25 : 1);
    if (e.cd <= 0 && P.cloakT <= 0 && !P.dead) { const opt = ad < 62 ? ['club','club','leap','fire'] : ['leap','charge','fire','leap']; let c; do c = opt[Math.random() * opt.length | 0]; while (c === e.pat && Math.random() < .7); e.pat = c; e.st = 'wind'; e.t = e.tw = ({ club: .6, leap: .55, charge: .7, fire: .75 })[c] * k; setRed(e); } }
  else if (e.st === 'wind') { if (e.t <= 0) { e.st = 'act'; e.hit = false; e.n = 0;
      if (e.pat === 'club') e.t = .2; if (e.pat === 'charge') e.t = .6; if (e.pat === 'leap') { e.vy = -400; e.t = 9; e.onG = false; e.lx = clamp(dx, -230, 230) / .86; }
      if (e.pat === 'fire') { e.t = .3; const n = 5 + F.multi * 2, a = Math.atan2(P.y - 12 - (e.y - 18), dx); for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * .26, 120); snd('tal'); } } }
  else if (e.st === 'act') { if (e.pat === 'club') { vx = e.face * 110; meleeHit(e, 62, 44); if (e.t <= dt && !e.n && p2) { e.n = 1; shock(e.x + e.face * 40, FLOOR, true, 13); } }
    if (e.pat === 'charge') { vx = e.face * 280; meleeHit(e, 30, 34); }
    if (e.pat === 'leap') { vx = e.lx; if (e.onG && e.vy >= 0) { shock(e.x, FLOOR, true, 15, true); if (over(e.x - 30, e.y - 24, 60, 24, P)) hurtP(e.d.dmg, 'boss', e.x, e); e.t = 0; vx = 0; } }
    if (e.t <= 0) { e.st = 'rec'; e.t = (p2 ? .45 : .75); } }
  else if (e.st === 'rec' && e.t <= 0) { e.st = 'walk'; e.cd = p2 ? .25 : .5; }
  e.vx = vx + e.kx; const oy = e.y; stepBody(e, dt, 930); if (e.on) { e.y = Math.max(oy, e.y) + 1; e.onG = false; e.drop = .3; e.vy = Math.max(e.vy, 60); }
}

// ---- 한 걸음 ----
function step(dt) {
  clock += dt; if (mode !== 'play' || paused) { for (const k in press) press[k] = false; return; }
  shake = Math.max(0, shake - dt * 18); banner = Math.max(0, banner - dt);
  for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; } parts = parts.filter(p => p.t > 0);
  for (const n of nums) { n.t -= dt; n.y -= 26 * dt; } nums = nums.filter(n => n.t > 0); for (const b of bolts) b.t -= dt; bolts = bolts.filter(b => b.t > 0);
  if (stop > 0) { stop -= dt; if (press.atk) P.buf = .16; if (press.jump) P.jbuf = .13; for (const k of ['dash','tal','spin','ult','parry']) if (press[k]) P.keep = k; for (const k in press) press[k] = false; return; }
  if (P.keep) { press[P.keep] = true; P.keep = ''; }
  run.time += dt; slow = Math.max(0, slow - dt);
  stepP(dt); for (const k in press) press[k] = false; if (mode !== 'play') return;
  for (const e of [...E]) if (e.hp > 0) stepE(e, dt); E = E.filter(e => e.hp > 0);
  for (const f of frost) f.t -= dt; frost = frost.filter(f => f.t > 0);
  for (const c of clones) { c.t -= dt; if (c.t <= 0) { c.done = true; snd('swing'); puff(c.x, c.y - 12, 8, '#35506b'); for (const e of [...E]) if (over(c.x - 40, c.y - 30, 80, 32, e)) hurtE(e, 18, { src: 'blade', x: c.x, clone: true }); parts.push({ x: c.x, y: c.y, vx: 0, vy: -160 * dt, t: .12, col: '', s: 0, arc: 1 }); } } clones = clones.filter(c => !c.done);
  const sdt = dt * (slow > 0 ? .15 : 1);
  for (const s of shots) { const q = s.foe ? sdt : dt; s.life -= q; s.x += s.vx * q; s.y += s.vy * q; if (s.x < 0 || s.x > room.W || s.y > FLOOR + 4 || s.y < -30) s.life = 0;
    if (s.foe) { if (Math.abs(s.x - P.x) < s.r + 4 && s.y + s.r > P.y - 20 && s.y - s.r < P.y) { if (hurtP(s.dmg, s.by, s.x, s) || (s.foe && s.kind !== 'wave' && P.inv > .45)) s.life = 0; } }
    else for (const e of [...E]) if (!(s.hits && s.hits.has(e)) && over(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2, e)) { const pierce = s.kind === 'arc' || s.kind === 'wave';
      if (!hurtE(e, s.dmg, { src: s.kind === 'tal' ? 'tal' : 'blade', clone: true, x: s.x - s.vx * .05, kb: 60 })) continue; if (pierce) s.hits.add(e); else s.life = 0;
      if (s.kind === 'tal') { if (has('ember')) { e.burn = 4.05; e.burnT = .5; } if (has('chain')) { const seen = new Set([e]); let cx = e.x, cy = e.y; for (let i = 0; i < 3; i++) { const t = nearest(cx, cy, 130, seen); if (!t) break; seen.add(t); cx = t.x; cy = t.y; zap(t, 12); if (has('ember')) { t.burn = 4.05; t.burnT = .5; } } } }
      if (!pierce) break; } }
  shots = shots.filter(s => s.life > 0);
  if (F.bolt && E.length && !room.clearT) { boltT -= sdt; if (boltT <= 0) { boltT = 4; zones.push({ x: P.x, y: P.y - 8, r: 20, t: .95, max: .95, dmg: 14, kind: 'bolt' }); } }
  for (const z of zones) { z.t -= sdt; if (z.t <= 0) { if (z.kind === 'bolt') strike(z.x, z.y + 8); else { snd('slam'); puff(z.x, z.y, 24, '#ff9a4a', 140); shake = 4; } if (Math.hypot(P.x - z.x, P.y - 10 - z.y) < z.r + 6) hurtP(z.dmg, z.kind, z.x); } } zones = zones.filter(z => z.t > 0);
  cam += (clamp(P.x + P.face * 30 - VIEW / 2, 0, room.W - VIEW) - cam) * Math.min(1, dt * 6);
  if (!E.length && !P.dead) { if (room.wi < room.waves.length) spawnWave(); else { room.clearT += dt; shots = []; zones = []; if (room.clearT > 1.1) finishRoom(); } }
}
function finishRoom() {
  run.hp = Math.min(maxHp(), P.hp + 15); run.room++;
  if (run.room >= ROOMS) return endRun(true);
  mode = 'draft'; save(); ui.draft();
}
function endRun(win, quit) {
  mode = 'over'; if (!win) run.room = Math.min(run.room, ROOMS - 1); let best = {}; try { localStorage.removeItem('dkRun'); best = JSON.parse(localStorage.dkBest || '{}'); } catch (e) {}
  const r = win ? ROOMS : run.room; if (win) { best.wins = (best.wins || 0) + 1; best.time = Math.min(best.time || 1e9, run.time); } best.room = Math.max(best.room || 0, r); best.runs = (best.runs || 0) + 1; try { localStorage.dkBest = JSON.stringify(best); } catch (e) {}
  ui.over(win, quit);
}
function save() { try { localStorage.dkRun = JSON.stringify(run); } catch (e) {} }
function load() { try { const r = JSON.parse(localStorage.dkRun || 'null'); return r && r.mine.every(i => cardById[i]) && r.foe.every(i => cardById[i]) ? r : null; } catch (e) { return null; } }
