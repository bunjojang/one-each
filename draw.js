// 그리기. 좌표는 모두 게임 단위(가로 384)이고 화면 크기에 맞춰 늘린다.
let S = 3, cap = 1920, slowN = 0; const SW = VIEW, SH = 216; C.lineCap = C.lineJoin = 'round';
function fit() { const b = $('stage').getBoundingClientRect(), w = Math.round(clamp(b.width * Math.min(2, devicePixelRatio || 1), 640, cap)); if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * 9 / 16); } S = cv.width / VIEW; C.imageSmoothingQuality = 'high'; C.lineCap = C.lineJoin = 'round'; }
// 프레임이 계속 밀리면 해상도를 한 단계씩 낮춘다
function pace(ms) { slowN = ms > 24 && ms < 200 ? slowN + 1 : Math.max(0, slowN - 2); if (slowN > 50 && cap > 768) { cap = Math.max(768, Math.min(cap, cv.width) * .75 | 0); slowN = 0; fit(); } }
addEventListener('resize', fit); fit(); document.fonts?.load('20px "Yeon Sung"', '0123456789');
const view = (x, y) => C.setTransform(S, 0, 0, S, -x * S, -y * S);
function path(p, close = true) { C.beginPath(); C.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) C.lineTo(p[i], p[i + 1]); if (close) C.closePath(); }
function inked(col, w = 1.1) { C.strokeStyle = INK; C.lineWidth = w; C.stroke(); C.fillStyle = col; C.fill(); }
// 가운데가 도톰하고 끝이 뾰족한 붓 획
function stroke(x0, y0, x1, y1, w, col, ink = 0) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; C.beginPath(); C.moveTo(x0, y0); C.quadraticCurveTo(x0 + dx * .4 + nx * 2, y0 + dy * .4 + ny * 2, x1, y1); C.quadraticCurveTo(x0 + dx * .4 - nx * 2, y0 + dy * .4 - ny * 2, x0, y0); if (ink) { C.strokeStyle = INK; C.lineWidth = ink; C.stroke(); } C.fillStyle = col; C.fill(); }
function blob(x, y, rx, ry, col) { C.fillStyle = col; C.beginPath(); C.ellipse(x, y, rx, ry, 0, 0, 7); C.fill(); }
function blit(key, x, y, face, tint, k = room.k) { const m = FR[key], im = atlas(k, tint); if (!m || !im) return; const h = tint ? .5 : 1; C.save(); C.translate(x, y); C.scale(face / PX, 1 / PX); C.drawImage(im, m[0] * h, m[1] * h, m[2] * h, m[3] * h, m[4], m[5], m[2], m[3]); C.restore(); }
function glow(x, y, r, col, a = 1) { const o = C.globalAlpha; C.globalCompositeOperation = 'lighter'; C.globalAlpha = Math.max(0, Math.min(1, a)); C.drawImage(glowOf(col), x - r, y - r, r * 2, r * 2); C.globalAlpha = o; C.globalCompositeOperation = 'source-over'; }
function shade(x, w, y = FLOOR) { const a = C.globalAlpha; C.globalAlpha = a * .22; blob(x, y + .8, w * .62, 2.3, '#150c1c'); blob(x, y + .8, w * .44, 1.6, '#150c1c'); C.globalAlpha = a; }
// 칼바람: 넓은 붓 자국, 밝은 날 끝, 마른 붓 결
function crescent(x, y, face, r, a0, a1, th, col) {
  if (a1 - a0 < .05 || th < .3) return; const n = 18, at = (q, d) => { const a = a0 + (a1 - a0) * q; return [x + Math.cos(a) * (r - d) * face, y + Math.sin(a) * (r - d) * .8]; }, w = q => Math.sin(Math.min(1, q * 1.12) ** 1.7 * Math.PI) * th;
  const band = (o, k) => { const p = []; for (let i = 0; i <= n; i++) p.push(...at(i / n, o)); for (let i = n; i >= 0; i--) p.push(...at(i / n, o + w(i / n) * k)); path(p); C.fill(); };
  const o = C.globalAlpha; C.fillStyle = col; C.globalAlpha = o * .55; band(0, 1.35); C.globalAlpha = o * .95; band(0, .8); C.fillStyle = '#fffdf4'; band(-.4, .42); C.strokeStyle = '#fffdf4'; C.lineWidth = .6; C.globalAlpha = o * .7;
  for (let i = 0; i < 3; i++) { C.beginPath(); for (let j = 3 + i * 2; j < n - 2; j++) { const [u, v] = at(j / n, w(j / n) * (.85 + i * .22) + i); j === 3 + i * 2 ? C.moveTo(u, v) : C.lineTo(u, v); } C.stroke(); } C.globalAlpha = o;
}
// 너울거리는 불꽃: 먹선, 바깥 불, 속불
function flame(x, y, s, t, c1 = '#2fb8a6', c2 = '#d6fff5', ink = 1) {
  const one = (k, col, line) => { const h = 17 * s * k, w = 6.2 * s * k, o = Math.sin(t * 7) * 2.2 * s * k, o2 = Math.sin(t * 9 + 1.4) * 1.6 * s * k; C.beginPath(); C.moveTo(x, y); C.bezierCurveTo(x - w * 1.35, y, x - w * 1.15, y - h * .45, x - w * .5 + o2 * .5, y - h * .6); C.quadraticCurveTo(x - w * .2 + o2, y - h * .72, x - w * .55 + o * 1.2, y - h * .94); C.quadraticCurveTo(x + w * .1 + o, y - h * .84, x + o * 1.7, y - h * 1.12); C.quadraticCurveTo(x + w * .5 + o, y - h * .72, x + w * .75 + o2 * .5, y - h * .5); C.bezierCurveTo(x + w * 1.25, y - h * .25, x + w * 1.1, y, x, y); if (line) { C.strokeStyle = INK; C.lineWidth = line; C.stroke(); } C.fillStyle = col; C.fill(); };
  one(1, c1, ink); C.globalAlpha *= .9; one(.6, c2, 0); C.globalAlpha /= .9;
}
function digits(n) { const q = 1 - n.t / .7, k = q < .14 ? 1.7 - q * 5 : 1; C.save(); C.translate(n.x, n.y + 3); C.scale(k, k); C.globalAlpha = Math.min(1, n.t * 5); C.font = '11px "Yeon Sung","IBM Plex Sans KR",sans-serif'; C.textAlign = 'center'; C.strokeStyle = INK; C.lineWidth = 2.2; C.strokeText(n.v, 0, 0); C.fillStyle = n.col; C.fillText(n.v, 0, 0); C.restore(); }
function heroFrame() {
  if (P.dead) return 'dead'; if (P.dashT > 0) return P.dashT > .08 ? 'dash0' : 'dash1'; if (P.hurtT > 0) return 'hurt';
  if (P.spinT > 0) return 'spin' + Math.min(3, (1 - P.spinT / .24) * 4 | 0); if (P.plunge) return 'plunge'; if (P.parT > 0) return 'parry';
  if (P.atk >= 0) { const a = ATK[P.atk], t = P.atkT; return 'abcc'[P.atk] + (t < a.a * .9 ? 0 : t < a.a + .03 ? 1 : t < (a.a + a.b) / 2 + .02 ? 2 : t < a.b + .04 ? 3 : 4); }
  if (P.talCd > .1) return 'throw'; if (!P.onG) return P.vy < -110 ? 'rise' : P.vy < 90 ? 'apex' : 'fall'; if (P.landT > 0) return 'land';
  return Math.abs(P.vx) > 25 ? 'run' + ((Math.abs(P.x) / 5.6 | 0) % 8) : 'idle' + ((clock * 3.4 | 0) % 6);
}
function ribbon(p, w, col, dark) { // 목도리 자락: 점을 이은 띠, 끝으로 갈수록 갈라진다
  const L = [], R = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = w * (.75 + .45 * Math.sin(i / n * 2.6)); L.push(p[i][0] - dy / l * k, p[i][1] + dx / l * k); R.unshift(p[i][0] + dy / l * k, p[i][1] - dx / l * k); }
  const e = p[n - 1], d = p[n - 2]; path([...L, d[0] * .4 + e[0] * .6, d[1] * .4 + e[1] * .6, ...R]); inked(col, 1.1); C.strokeStyle = dark; C.lineWidth = .8; C.beginPath(); p.forEach((s, i) => i > 1 && i < n - 1 && (i === 2 ? C.moveTo(s[0], s[1] + .5) : C.lineTo(s[0], s[1] + .5))); C.stroke();
}
function drawHero() {
  const f = P.face, fr = heroFrame(); if (!P.dead && P.inv > 0 && P.parFx <= 0 && P.ultT <= 0 && P.dashT <= 0 && !P.hurtT && (clock * 16 | 0) % 2 && banner < 1) return;
  if (P.onG) shade(P.x, 18, P.y); C.globalAlpha = P.cloakT > 0 ? .35 : 1;
  if (!P.dead) ribbon(P.scarf, 1.7, '#dc4a30', '#9c2a22');
  blit('hero.' + fr, P.x, P.y + 1, f, P.hurtT > .12 ? 'f' : ''); C.globalAlpha = 1;
  if (P.atk >= 0) { const A = ATK[P.atk], q = (P.atkT - A.a * .6) / (A.d - A.a * .6), col = P.cloakHit ? '#ffd45c' : '#ffb86a'; if (q > 0 && q < .8) for (const s of has('mirror') ? [f, -f] : [f]) { const e = Math.min(1, q * 3), th = (P.atk >= 2 ? 14 : 10) * (1 - q); C.globalAlpha = Math.min(1, 2.2 - q * 2.7); P.atk % 2 ? crescent(P.x + s * 2, P.y - 14, s, A.r, 1.2 - 2.5 * e, 1.2, th, col) : crescent(P.x + s * 2, P.y - 14, s, A.r, -1.5, -1.5 + 2.7 * e, th, col); C.globalAlpha = 1; glow(P.x + s * A.r * .7, P.y - 14, 26, '#ff9a4a', .55 * (1 - q)); } }
  if (P.parT > 0) { glow(P.x + f * 13, P.y - 18, 20, '#ffd45c', .7); stroke(P.x + f * 15, P.y - 36, P.x + f * 14, P.y - 2, 1.6, '#fff3c0'); star(P.x + f * 15, P.y - 32, 5, '#ffffff'); }
  if (P.parFx > 0) { const q = P.parFx / .3, x = P.x + f * 10, y = P.y - 16, r = 12 + (1 - q) * 34; glow(x, y, 48, '#ffd45c', q * .9); C.strokeStyle = q > .5 ? '#fff' : '#ffe08a'; C.lineWidth = 3 * q + .3; C.beginPath(); C.ellipse(x, y, r, r * .92, 0, 0, 7); C.stroke(); for (let i = 0; i < 9; i++) { const a = i * .7 + hashN(i) * .5; stroke(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, x + Math.cos(a) * (r + 10 * hashN(i + 9)), y + Math.sin(a) * (r + 10 * hashN(i + 9)), 2.4 * q, '#fff6d0'); } star(x, y, 13 * q, '#fff'); }
  if (P.spinT > 0) { const q = 1 - P.spinT / .24; glow(P.x, P.y - 14, 50, '#3fb8a6', .6 * (1 - q)); for (const s of [1, -1]) crescent(P.x, P.y - 14, s, 46, -1.57, -1.57 + 3.14 * Math.min(1, q * 2), 13 * (1 - q) + 2, '#7fe0cc'); }
  if (P.plunge) for (const [d, a, b] of [[-7, 46, 14], [7, 52, 16], [0, 60, 30], [-11, 36, 10]]) stroke(P.x + d, P.y - b, P.x + d, P.y - a, 1.6, '#fffaf0');
  if (has('orbit') && !P.dead) for (let i = 0; i < 3; i++) { const t = P.orb + i * 2.094; talisman(P.x + Math.cos(t) * 34, P.y - 12 + Math.sin(t) * 24, Math.sin(t) * .3); }
}
function star(x, y, r, col) { const p = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .18 : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } path(p); C.fillStyle = col; C.fill(); }
function talisman(x, y, a = 0) { glow(x, y, 14, '#ffb43a', .55); C.save(); C.translate(x, y); C.rotate(a); path([-2.9, -5, 3, -4.8, 2.8, 5, -2.7, 4.7]); inked('#ffd869', 1); C.strokeStyle = '#c0301f'; C.lineWidth = .8; C.beginPath(); C.moveTo(-1.6, -3.1); C.lineTo(1.7, -3); C.moveTo(0, -3); C.quadraticCurveTo(-1.3, -.8, .2, -.2); C.quadraticCurveTo(1.6, .8, -.2, 3.4); C.moveTo(-1.5, 1.4); C.lineTo(1.6, 1.2); C.stroke(); C.restore(); }
function foeFrame(e, q) {
  const n = e.type + '.', mv = Math.abs(e.vx - e.kx) > 8, p = e.st === 'act' ? 1 - e.t / e.d.act : 0;
  if (e.type === 'fox') return n + (e.st === 'act' ? 'run' + ((clock * 20 | 0) % 6) : e.st === 'wind' ? 'crouch' : mv ? 'walk' + ((Math.abs(e.x) / 4 | 0) % 6) : 'idle' + ((clock * 4 + e.an | 0) % 4));
  if (e.type === 'totem') return n + (e.st === 'wind' ? 'wind' + ((clock * 14 | 0) % 2) : e.st === 'act' ? 'act0' : e.st === 'rec' ? 'rec' : 'idle' + (mv ? (e.an * .9 | 0) % 4 : 0));
  if (e.type === 'egg') return n + (e.st === 'wind' ? (q < .5 ? 'wind0' : 'wind1') : e.st === 'act' ? (p < .4 ? 'act0' : 'act1') : e.st === 'rec' ? 'rec' : 'idle' + (((clock + e.x * .01) * 6 | 0) % 6));
  if (e.type === 'boss' && e.pat === 'fire' && (e.st === 'wind' || e.st === 'act')) return n + 'breath'; if (e.type === 'boss' && e.pat === 'charge' && e.st === 'act') return n + 'charge' + ((clock * 12 | 0) % 2);
  if (e.st === 'wind') return n + (q < .45 ? 'wind0' : 'wind1'); if (!e.onG) return n + 'air'; if (e.st === 'act') return n + (p < .35 ? 'act0' : 'act1'); if (e.st === 'rec') return n + 'rec';
  return n + (mv ? 'walk' + ((Math.abs(e.x) / (e.type === 'boss' ? 7 : 3.6) | 0) % 6) : 'idle' + ((clock * 4 + e.w | 0) % 4));
}
const TALL = { grunt: 28, fox: 24, wisp: 20, totem: 55, egg: 36, boss: 62 }; // 그림 높이: 표시를 머리 위에 띄운다
function drawE(e) {
  if (e.st === 'vanish') return; const f = e.face, wind = e.st === 'wind', q = wind ? 1 - e.t / e.tw : 0, hot = e.red && (wind || e.st === 'act'), tint = e.flash > 0 ? 'f' : hot && (clock * 12 | 0) % 2 ? 'x' : '';
  if (e.st === 'spawn') { glow(e.x, e.y - 10, 26, '#35d0b8', .5); flame(e.x, e.y, 1.1 + (.7 - e.t), clock + e.an, '#2a7f7c', '#a8f0dc'); return; }
  const al = F.veil && Math.abs(e.x - P.x) > 120 && !wind && e.st !== 'act' && e.type !== 'boss' ? .13 : 1; C.globalAlpha = al; shade(e.x, e.w + 8, e.d.fly ? FLOOR : e.y);
  if (e.elite) { for (let i = 0; i < 3; i++) flame(e.x - 9 + i * 9, e.y + 1, 1.3 + (i === 1 ? .7 : 0) + (e.h > 25 ? .7 : 0), clock + i, '#8e1f17', '#e8562c', .8); C.globalAlpha = al; }
  const jx = wind && q > .5 ? Math.sin(clock * 60) * .8 : 0, x = e.x + jx, y = e.y;
  if (e.type === 'wisp') { const c = e.flash > 0 ? '#ffffff' : wind || hot ? '#e8562c' : '#2fb8a6'; if (al === 1) glow(x, y - 7, 30, wind ? '#ff6a2a' : '#35d0b8', .75); flame(x, y + 3, wind ? 1.6 : 1.35, clock + e.an, c, wind ? '#ffe48a' : '#d6fff5', 1.2); for (const d of [-2.4, 2.4]) { blob(x + f + d, y - 3.6, 1.05, 1.9, INK); blob(x + f + d + .3, y - 4.4, .35, .5, '#fff'); } }
  else { blit(foeFrame(e, q), x, y + 1 - (e.type === 'totem' && wind ? Math.sin(Math.min(1, q * 1.1) * Math.PI) * 14 : 0), f, tint);
    if (e.st === 'act') { const p = 1 - e.t / e.d.act, c = hot ? '#ff1f1f' : 0; if (e.type === 'grunt') crescent(x, y - 12, f, 31, -1.4, -1.4 + 2.4 * p, 8, c || '#8fe0d0'); if (e.type === 'egg') crescent(x, y - 15, f, 35, -1.2, -1.2 + 2.4 * p, 9, c || '#f08a9a'); if (e.type === 'boss' && e.pat === 'club') { crescent(x, y - 24, f, 62, -1.5, -1.5 + 2.6 * p, 17, '#ff9a4a'); glow(x + f * 44, y - 20, 40, '#ff7a2a', .6); } if (e.type === 'fox' || (e.type === 'boss' && e.pat === 'charge')) for (let i = 0; i < 4; i++) { const yy = y - 4 - i * (e.h / 4); stroke(x - f * e.w * .6, yy, x - f * (e.w + 26 + hashN(i + (clock * 12 | 0)) * 22), yy, hot ? 2.6 : 1.7, c || '#ffe9c0'); } } }
  if (hot && al === 1) glow(x, y - e.h / 2, e.type === 'boss' ? 54 : 32, '#ff1a1a', .55);
  C.globalAlpha = 1;
  if (e.shield > 0) { C.beginPath(); C.ellipse(e.x, e.y - e.h / 2, e.w / 2 + 8, e.h / 2 + 6, 0, 0, 7); C.fillStyle = '#a9e3ff2c'; C.fill(); C.strokeStyle = '#d8f3ff'; C.lineWidth = 1; C.stroke(); C.lineWidth = 2; C.beginPath(); C.ellipse(e.x, e.y - e.h / 2, e.w / 2 + 5.5, e.h / 2 + 3.5, 0, 3.6, 4.5); C.stroke(); }
  if (wind && e.red) { const ty = y - TALL[e.type] - 11, k = q < .15 ? 1.8 - q * 5 : 1, r = 7 * k; for (const [w, c, ink] of [[6.5, '#fff', 2], [3.6, '#f0201c', 0]]) { stroke(e.x - r, ty - r, e.x + r, ty + r, w, c, ink); stroke(e.x + r, ty - r, e.x - r, ty + r, w, c, ink); } } // 막을 수 없다
  else if (wind) { const go = e.t < .2, ty = y - TALL[e.type] - 4, k = go ? 1.65 : 1; path([e.x - 2.2 * k, ty - 12 * k, e.x + 2.4 * k, ty - 11.6 * k, e.x + .9 * k, ty - 4 * k, e.x - .9 * k, ty - 4 * k]); const c = go ? '#ffffff' : (clock * 14 | 0) % 2 ? '#ffd45c' : '#ff6a42'; inked(c, 2); C.beginPath(); C.ellipse(e.x, ty - 1.4 * k, 1.3 * k, 1.3 * k, 0, 0, 7); inked(c, 1.8); } // 하얗게 커지면 곧 공격한다: 패링할 때
  if (e.hp < e.max && e.type !== 'boss' && !wind) { const w = e.elite ? 30 : 18, ty = y - TALL[e.type] - 6; C.strokeStyle = INK; C.lineWidth = 4; C.beginPath(); C.moveTo(e.x - w / 2, ty); C.lineTo(e.x + w / 2, ty); C.stroke(); C.strokeStyle = e.elite ? '#ff5a3c' : '#f6ecd2'; C.lineWidth = 2; C.beginPath(); C.moveTo(e.x - w / 2, ty); C.lineTo(e.x - w / 2 + w * Math.max(.02, e.hp / e.max), ty); C.stroke(); }
}
// 떠다니는 것(해 질 녘 잎, 밤 반딧불, 새벽 불티)과 맨 앞 풀
function leaf(x, y, a, s, col) { C.save(); C.translate(x, y); C.rotate(a); C.scale(1, .35 + .65 * Math.abs(Math.sin(a * 1.7))); C.beginPath(); C.moveTo(-s, 0); C.quadraticCurveTo(0, -s * .8, s, 0); C.quadraticCurveTo(0, s * .8, -s, 0); C.fillStyle = col; C.fill(); C.restore(); }
function air(k, cx) {
  view(0, 0); const t = clock;
  for (let i = 0; i < 24; i++) { const h = hashN(i + 3), g = hashN(i * 7 + 1), par = .6 + h * .7, wrap = v => ((v % (SW + 20)) + SW + 20) % (SW + 20) - 10;
    if (k === 0) { if (i > 13) break; const y = (g * 226 + t * (10 + h * 14)) % 226 - 5, x = wrap(h * 900 - t * (14 + g * 16) + Math.sin(t * 1.6 + i) * 8 - cx * par); leaf(x, y, t * (1 + h * 2) + i, 1.4 + g * 1.6, ['#e8853a', '#c9452c', '#f2b84e'][i % 3]); }
    else if (k === 1) { const on = Math.sin(t * (1.1 + h) + i * 2.1); if (on > 0) { const x = wrap(h * 1300 + Math.sin(t * .5 + i) * 18 - cx * par), y = 108 + g * 84 + Math.sin(t * .8 + i * 3) * 9; glow(x, y, 7, '#b8e84a', on); blob(x, y, .7, .7, '#f8ffc8'); } }
    else { const y = 216 - (g * 216 + t * (16 + h * 26)) % 216, x = wrap(h * 1100 + Math.sin(t * 1.3 + i) * 10 - cx * par); glow(x, y, 4 + g * 3, '#ff7a2a', .7); blob(x, y, .5 + g * .5, .5 + g * .5, '#ffe08a'); } }
  layer('fore', k, 1.25, cx);
}
function layer(n, k, par, cx) { const im = IMG[n + k]; if (im) C.drawImage(im, Math.min(im.width - SW * PX, Math.max(0, cx) * par * PX), 0, SW * PX, SH * PX, 0, 0, SW, SH); }
function plank(p, k) { const x = p.x, y = p.y, w = p.w; C.strokeStyle = INK; C.lineWidth = 1.2; C.beginPath(); C.moveTo(x + 4, y + 12.6); C.lineTo(x + 3, y + 7.4); C.lineTo(x - .6, y + 6.4); C.lineTo(x - .4, y - .8); C.lineTo(x + w + .4, y - .6); C.lineTo(x + w + .6, y + 6.4); C.lineTo(x + w - 3, y + 7.4); C.lineTo(x + w - 4, y + 12.6); C.closePath(); C.stroke(); C.strokeStyle = ['#fff3cf', '#e2f6ea', '#ffe3bd'][k]; C.lineWidth = 1.7; C.beginPath(); C.moveTo(x + 1.2, y + .5); C.lineTo(x + w - 1.2, y + .6); C.stroke(); } // 디딜 수 있는 곳은 먹선과 밝은 윗면
const BASE = ['#e9b98f', '#325f6c', '#b0605c'];
function rays(k, cx) { if (k === 1) return; const X = [262, 0, 250][k] - cx * .05; C.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = .5 + i * .42 + Math.sin(clock * .13 + i) * .06, w = .035 + hashN(i + 4) * .05, L = 300, g = C.createRadialGradient(X, 88, 20, X, 88, L); g.addColorStop(0, '#ffb87000'); g.addColorStop(.3, k ? '#ff9a6a1a' : '#ffe0a01c'); g.addColorStop(1, '#ffb87000'); C.fillStyle = g; C.globalAlpha = .5 + .3 * Math.sin(clock * .4 + i * 2); for (const m of [1.6, 1.1, .6]) { path([X, 88, X + Math.cos(a - w * m) * L, 88 + Math.sin(a - w * m) * L, X + Math.cos(a + w * m) * L, 88 + Math.sin(a + w * m) * L]); C.fill(); } } C.globalAlpha = 1; C.globalCompositeOperation = 'source-over'; }
function draw() {
  const k = room.k, sx = shake && !CALM ? (Math.random() - .5) * shake : 0, sy = shake && !CALM ? (Math.random() - .5) * shake : 0, cx = mode === 'title' ? 60 + Math.sin(clock * .12) * 50 : cam + sx;
  view(0, 0); C.fillStyle = BASE[k]; C.fillRect(0, 0, SW, SH); layer('sky', k, .05, cx); layer('far', k, .12, cx); layer('mid', k, .28, cx); rays(k, cx);
  { const m = mistOf(k), o = (clock * 3 + cx * .4) % 480; for (const d of [-o, 480 - o]) C.drawImage(m, d, 118, 481, 75); } layer('town', k, .5, cx); { const m = mistOf(k), o = (clock * 6 + cx * .8) % 480; C.globalAlpha = .7; for (const d of [-o, 480 - o]) C.drawImage(m, d, 138, 481, 60); C.globalAlpha = 1; }
  view(0, sy); layer('play', k, 1, cx); view(cx, TOP + sy);
  if (IMG['plat' + k]) for (const p of room.plats) C.drawImage(IMG['plat' + k], (p.w <= 90 ? 0 : p.w <= 100 ? 100 : 210) * PX, 0, p.w * PX, 24 * PX, p.x, p.y - 4, p.w, 24), plank(p, k);
  for (const [lx, ly] of LAMPS) if (lx > cx - 50 && lx < cx + VIEW + 50 && lx < room.W) { const fl = .8 + Math.sin(clock * 7 + lx) * .07 + Math.sin(clock * 17 + lx * 2) * .05; glow(lx, ly, 50, '#ff8a2a', fl * .42); glow(lx, ly - 3, 11, '#ffb45a', fl * .4); }
  if (mode === 'title') { shade(cx + 64, 18); blit('hero.idle' + ((clock * 3.4 | 0) % 6), cx + 64, FLOOR + 1, 1, '', k); shade(cx + 322, 20); blit('grunt.idle' + ((clock * 4 | 0) % 4), cx + 322, FLOOR + 1, -1, '', k); shade(cx + 352, 22); blit('totem.idle0', cx + 354, FLOOR + 1, -1, '', k); const wy = 186 + Math.sin(clock * 2) * 5; glow(cx + 290, wy - 7, 30, '#35d0b8', .7); flame(cx + 290, wy, 1.3, clock); for (const d of [-3, 1.6]) blob(cx + 290 + d, wy - 7, 1, 1.8, INK); }
  if (!P) { air(k, cx); return; }
  for (const f of frost) { C.globalAlpha = Math.min(1, f.t) * .85; blob(f.x, f.y + .5, 8, 1.6, '#cfeef8'); for (const [d, h] of [[-4, 5], [0, 7], [4, 4]]) { path([f.x + d - 1.3, f.y, f.x + d + h * .15, f.y - h, f.x + d + 1.4, f.y]); C.fillStyle = '#eefbff'; C.fill(); } } C.globalAlpha = 1;
  for (const z of zones) { const q = 1 - z.t / z.max, c = z.kind === 'bolt' ? '#ffd45c' : '#ff5a3c'; C.globalAlpha = .32; blob(z.x, z.y, z.r * q, z.r * q, c); C.globalAlpha = .95; C.strokeStyle = c; C.lineWidth = 1.3; C.setLineDash([7, 3]); C.lineDashOffset = -clock * 14; C.beginPath(); C.arc(z.x, z.y, z.r, 0, 7); C.stroke(); C.setLineDash([]); C.globalAlpha = 1; }
  for (const p of parts) if (p.ghost) { C.globalAlpha = p.t / .16 * .4; blit('hero.' + p.ghost, p.x, P.y + 1, p.face, 'd'); } C.globalAlpha = 1;
  for (const c of clones) { C.globalAlpha = .7; blit('hero.a0', c.x, c.y + 1, c.face, 'd'); C.globalAlpha = 1; }
  if (mode !== 'title') { for (const e of E) drawE(e); drawHero(); }
  for (const s of shots) {
    if (s.kind === 'tal') { for (let i = 1; i < 4; i++) { C.globalAlpha = .28 / i; blob(s.x - s.vx * .012 * i, s.y - s.vy * .012 * i, 5 - i, 4 - i, '#ffd45c'); } C.globalAlpha = 1; talisman(s.x, s.y, Math.atan2(s.vy, s.vx) + 1.57); }
    else if (s.kind === 'wave') { const d = sgn(s.vx), y = s.y + 7; glow(s.x, s.y - 2, 26, s.red ? '#ff1a1a' : s.foe ? '#ff7a2a' : '#ffe0a0', .7); for (const [o, h] of [[-9, .7], [-4, 1], [2, s.red ? 1.7 : 1.3]]) flame(s.x + o * d, y, h, clock * 1.4 + s.x * .1 + o, s.red ? '#b00f14' : s.foe ? '#d4522f' : '#e8dcc4', s.red ? '#ff6a4a' : s.foe ? '#ffd45c' : '#fff', .9); }
    else if (s.kind === 'arc') crescent(s.x - sgn(s.vx) * 14, s.y, sgn(s.vx), 20, -1.2, 1.2, 9, '#ffc078');
    else { const c = s.foe ? '#ff5a3c' : '#2fb8a6', a = Math.atan2(s.vy, s.vx); glow(s.x, s.y, 20, s.foe ? '#ff5a2a' : '#35d0b8', .9); C.save(); C.translate(s.x, s.y); C.rotate(a - 1.57); flame(0, 5.4, 1.05, clock * 2 + s.x * .02, c, '#fff3b0', 1.1); C.restore(); } }
  for (const p of parts) { if (p.ghost) continue;
    if (p.arc) { crescent(p.x, p.y - 12, 1, 38, -1.3, 1.2, 9, '#4a6f96'); crescent(p.x, p.y - 12, -1, 38, -1.3, 1.2, 9, '#4a6f96'); }
    else if (p.dust) { const q = 1 - p.t / p.max, r = p.dust * (1 + q * 1.5) * 1.5; C.globalAlpha = (1 - q) * .75; C.drawImage(puffOf(['#ead6b4', '#a9bdb6', '#e3b091'][k]), p.x - r, p.y - r * .9 - q * 3, r * 2, r * 1.7); C.globalAlpha = 1; }
    else { const v = Math.hypot(p.vx, p.vy) || 1, l = Math.min(7, v * .05) * Math.min(1, p.t * 5); C.globalAlpha = Math.min(1, p.t * 6); l > 1.5 ? stroke(p.x + p.vx / v * l * .4, p.y + p.vy / v * l * .4, p.x - p.vx / v * l, p.y - p.vy / v * l, p.s * 1.3, p.col) : blob(p.x, p.y, p.s * .7, p.s * .7, p.col); C.globalAlpha = 1; } }
  for (const b of bolts) { const p = [b.x, b.y]; let y = b.y; for (let i = 0; y > 0; i++) { y -= 14 + hashN(b.s + i * 3) * 14; p.push(b.x + (hashN(b.s + i) - .5) * 28, y); } glow(b.x, b.y - 10, 46, '#ffd45c', .9); for (const [w, c] of [[6, '#ffb43a80'], [3, '#ffe48a'], [1.3, '#fff']]) { path(p, false); C.strokeStyle = c; C.lineWidth = w; C.stroke(); } }
  for (const n of nums) digits(n);
  if (P.ultT > 0) { const q = P.ultT / .5; C.globalAlpha = q * .6; C.fillStyle = '#3a0f16'; C.fillRect(cam - 10, 0, VIEW + 20, VH); C.globalAlpha = 1; for (let i = 0; i < 6; i++) { const y = P.y - 64 + i * 15 + hashN(i) * 8, a = i % 2 ? 26 : 14; stroke(cam - 20, y + a, cam + VIEW + 20, y - a, 7 * q, i % 2 ? '#ffd45c' : '#fffdf4'); } }
  air(k, cx);
  if (slow > 0 && !P.dead) { C.fillStyle = '#2c587844'; C.fillRect(0, 0, SW, SH); }
}
