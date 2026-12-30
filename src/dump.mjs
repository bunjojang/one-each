import fs from 'node:fs';
// createFigure 대역: 그리지 않고 도형 목록만 적는다. 실제 채색은 celfig.py 가 한다.
let CUR=null;
function createFigure(o){ const names=Object.keys(o.parts), part=Object.fromEntries(names.map((n,i)=>[n,i])); let B={}, S=[]; const J={ju:0,jv:0,eu:0,ev:0};
  const X=(u,v)=>{ let x=u+(B.shear||0)*v, y=v-(B.dy||0); const r=-(B.rot||0)*(B.turn||1); if(r){const c=Math.cos(r),s=Math.sin(r);[x,y]=[x*c-y*s,x*s+y*c]} return [x,-y]; };
  const f={part,joint:J,begin(b){B=b;S=[];},z(){},solid(){},capsule(a,b,c,d,r,q,p){S.push({t:'c',p,a:X(a,b),b:X(c,d),r,q})},ellipse(a,b,r,q,p,k=0){S.push({t:'e',p,a:X(a,b),r,q,k:-k+(B.rot||0)})},poly(a,p){const P=[];for(let i=0;i<a.length;i+=2)P.push(X(a[i],a[i+1]));S.push({t:'p',p,P})},line(a,b,c,d,p){S.push({t:'l',p,a:X(a,b),b:X(c,d)})},
    limb(u,v,tu,tv,l1,l2,bend,r0,r1,r2,p){ let dx=tu-u,dy=tv-v,d=Math.hypot(dx,dy)||1e-6,m=Math.min(d,(l1+l2)*.999); dx/=d;dy/=d; const a=(l1*l1-l2*l2+m*m)/(2*m),h=Math.sqrt(Math.max(0,l1*l1-a*a)); J.ju=u+dx*a-dy*h*bend;J.jv=v+dy*a+dx*h*bend;J.eu=u+dx*m;J.ev=v+dy*m; S.push({t:'c',p,a:X(u,v),b:X(J.ju,J.jv),r:r0,q:r1},{t:'c',p,a:X(J.ju,J.jv),b:X(J.eu,J.ev),r:r1,q:r2}); },
    finish(){ CUR={S,parts:names.map(n=>({n,ramp:[...o.parts[n].ramp],base:o.parts[n].base,flat:!!o.parts[n].flat,seam:o.parts[n].seam!==false,join:o.parts[n].join,dim:o.parts[n].dim||0}))}; return 1; } }; return f; }
// 인물 그림판 만들기: pixelcore 의 createFigure 로 동작별 그림을 그려 PNG 한 장으로 묶는다.
//   node fig.mjs <출력 폴더>

const INK = 0x120d12, PI = Math.PI;
// 시간대: 빛이 닿는 테두리 색, 전체 색조(곱하기)
const BIOME = [{ edge: 0xffc27a, tint: [1.0, .95, .92] }, { edge: 0xa9d8cf, tint: [.86, .97, 1.0] }, { edge: 0xff8a5c, tint: [1.0, .9, .88] }];
const R = {
  robe: [0x4b4a63, 0x7f83a0, 0xb4bccb, 0xe0e3e4, 0xfbf7ea], robeD: [0x3a3a54, 0x62667f, 0x949cb0, 0xc0c6d0, 0xdfe0de], navy: [0x161a30, 0x25305060 & 0xffffff ? 0x253050 : 0x253050, 0x3a4a74, 0x5a6f9c], skin: [0x6e3b32, 0xa8674c, 0xdb9c74, 0xf4c9a0, 0xffe6c6],
  gat: [0x0d0c12, 0x1b1a24, 0x2f2e3e, 0x4c4c62], hair: [0x120e14, 0x241c24, 0x3a2e36], red: [0x5a0f16, 0x96201e, 0xcf3a26, 0xf06a3c], steel: [0x4a5a70, 0x8fa4b4, 0xd3e2e6, 0xffffff], gold: [0x6e3d12, 0xb06e1c, 0xe8ae38, 0xffe58a], shoe: [0x15121a, 0x2a2530, 0x453c46],
  teal: [0x0f2f3c, 0x1b5560, 0x2f8480, 0x58b39c, 0x9adcb8], blood: [0x3c0a18, 0x741a22, 0xb23428, 0xdf6238, 0xf79a5c], mane: [0x0f0b12, 0x211722, 0x3a2832, 0x5a3e42], tiger: [0x4a2110, 0x8e4a18, 0xd58a2a, 0xf4c25a], wood: [0x2c1712, 0x53301f, 0x82502f, 0xb07a44, 0xd9a763], ivory: [0x8b7a66, 0xc9b896, 0xf3e8cc, 0xffffff],
  pale: [0x6f6a80, 0xa9a5b4, 0xdad4d2, 0xf7efe2, 0xffffff], rose: [0x4c1230, 0x842442, 0xc04256, 0xe87c78, 0xf8b4a0], moss: [0x1e2a1c, 0x3a4a2a, 0x5e6e3a],
};
// 색: 단계 수를 줄이고 가장 어두운 색도 밝게 잡아 덩어리가 깨끗하게 읽히게 한다
const C = { robe: [0x7f86a6, 0xb3bacb, 0xe6e6e2, 0xfffaec], navy: [0x1f2744, 0x33406a, 0x4d6090], boot: [0x1c1822, 0x342c38, 0x52465a], skin: [0xa8644a, 0xdb9870, 0xf7cba2, 0xffe4c4], hair: [0x1c161e, 0x33283a, 0x51425a], gat: [0x17151f, 0x2b2838, 0x4b4760, 0x736e88], red: [0x7a1820, 0xb52a24, 0xe04a2e, 0xff8152],
  teal: [0x1f5a68, 0x2f8288, 0x4fae9e, 0x82d2b2, 0xb8ecc8], blood: [0x6a1824, 0x9c2a2a, 0xd0482f, 0xee7647, 0xffab72], mane: [0x1b1420, 0x30243a, 0x4c3a56, 0x6c5674], tiger: [0x5e3216, 0xa85f1e, 0xe8a03a, 0xffca6a], ivory: [0xb49c78, 0xe2d2ac, 0xfff4d6], gold: [0x9a5e1a, 0xe0a030, 0xffe08a], wood: [0x4a2a1c, 0x74452a, 0xa86c3e, 0xd49a5a] };
const FLATS = { flat: true, seam: false };
const P = (ramp, o = {}) => ({ ramp, ...o });
const L = [-.55, -.83];
const sin = Math.sin, cos = Math.cos;

// ---- 갓 쓴 칼잡이 ----
function hero(b) {
  const f = createFigure({ size: [110, 92], root: [55, 64], outline: 0x1a1420, light: L, selout: false, parts: {
    arm2: P(C.robe, { dim: 1, base: 2 }), hand2: P(C.skin, { dim: 1 }), boot2: P(C.boot, { dim: 1 }), leg2: P(C.navy, { dim: 1 }), boot: P(C.boot), leg: P(C.navy),
    back: P(C.robe, { base: 1 }), robe: P(C.robe, { base: 2 }), lap: P(C.robe, { flat: true, base: 0, seam: false }), sash: P(C.red, { base: 1 }), hairB: P(C.hair), face: P(C.skin, { flat: true, base: 2 }), faceD: P([0xd08c66, 0xd08c66], FLATS), side: P(C.hair, { seam: false }), eye: P([0x20141c, 0x20141c], FLATS), blush: P([0xf0a888, 0xf0a888], FLATS), glint: P([0xffffff, 0xffffff], FLATS), lash: P([0x3a2630, 0x3a2630], FLATS),
    scarf: P(C.red, { base: 2 }), bead: P([0xf0b93c, 0xf0b93c], FLATS), crown: P(C.gat), brim: P(C.gat, { base: 1 }), rim: P([0x4b4760, 0x5c5874], { flat: true, seam: false, base: 1 }), band: P(C.red, { flat: true, seam: false, base: 1 }),
    grip: P(C.red, { flat: true, base: 0 }), guard: P([0xd99a2c, 0xffd873], { flat: true, base: 1 }), blade: P([0x8fa6b8, 0xdcebf0], { flat: true, base: 1 }), shine: P([0xffffff, 0xffffff], FLATS), sleeve: P(C.robe, { base: 2 }), hand: P(C.skin, { base: 2 }),
  } });
  const p = f.part;
  return (o, turn) => {
    const { c = 0, lean = 0, foot = [2.6, 0, -2.6, 0], hand = [7, 9.5], fhand = [-5, 10], sw = -.5, sway = 0, nod = 0, rot = 0, shut = 0, dy = 0, bow = 0, len = 21, behind = 0, fback = 1, tilt = 0 } = o;
    f.begin({ turn, shear: lean, rot: rot * turn, dy });
    const hip = 9 - c, ch = hip + 7, hu = bow, hx = hu + .8, hy = ch + 6.6 - nod;
    const arm2 = () => { f.limb(hu - 1, ch, fhand[0], fhand[1], 4.2, 4.2, -1, 2.2, 2.4, 2.9, p.arm2); f.ellipse(fhand[0], fhand[1], 1.6, 1.5, p.hand2); };
    const arm = () => { const [u, v] = hand;
      if (sw !== null) { const cu = cos(sw), cv = sin(sw), n = len; f.poly([u + cu * 2 - cv * 1.05, v + cv * 2 + cu * 1.05, u + cu * (n - 3) - cv * .95, v + cv * (n - 3) + cu * .95, u + cu * (n + 1) + cv * .5, v + cv * (n + 1) - cu * .5, u + cu * (n - 3) + cv * .8, v + cv * (n - 3) - cu * .8, u + cu * 2 + cv * .95, v + cv * 2 - cu * .95], p.blade); const k = cu < 0 ? -1 : 1; f.line(u + cu * 4 - cv * .55 * k, v + cv * 4 + cu * .55 * k, u + cu * (n - 4) - cv * .55 * k, v + cv * (n - 4) + cu * .55 * k, p.shine); f.capsule(u - cu * 3, v - cv * 3, u, v, .9, .9, p.grip); f.capsule(u + cu * 2 - cv * 2, v + cv * 2 + cu * 2, u + cu * 2 + cv * 2, v + cv * 2 - cu * 2, .8, .8, p.guard); }
      f.limb(hu + .6, ch + .4, u, v, 4.4, 4.4, -1, 2.5, 2.8, 3.3, p.sleeve); f.ellipse(u, v, 1.7, 1.6, p.hand); };
    if (fback) arm2(); if (behind) arm();
    const leg = (u, fu, fv, a, s) => { f.limb(u, hip, fu, fv + 1.8, 4.4, 4.2, 1, 2.5, 2.3, 2, a); f.capsule(fu, fv + 3, fu, fv + 1.5, 2, 1.9, s); f.capsule(fu, fv + 1.2, fu + 2.6, fv + 1.1, 1.4, 1.2, s); };
    leg(-1.2, foot[2], foot[3], p.leg2, p.boot2);
    f.poly([-3, hip + 2, -4.6 - sway * .8, hip - 2, -6.6 - sway * 1.7, 4.2 - c * .5 + Math.abs(sway) * .5, -.5 - sway, 3.4 - c * .5, 2, hip], p.back);
    leg(1.4, foot[0], foot[1], p.leg, p.boot);
    // 도포: 어깨에서 자락까지 한 덩어리
    f.poly([-3.8 + hu, ch + 1.8, 3.8 + hu, ch + 1.8, 4.8 + hu * .6, ch - 3, 4.5, hip + .5, 5.6 - sway * .3, hip - 3.5, 4.6 - sway * .6, 4 - c * .5, .8 - sway * .9, 3.6 - c * .5, -5.6 - sway * 1.2, 4.6 - c * .5 + Math.abs(sway) * .3, -5 - sway * .5, hip - 1, -4.6, hip + 1, -4.8 + hu * .6, ch - 3], p.robe);
    f.line(1.4 - sway * .4, 5 - c * .5, 1.8, hip - .4, p.lap); f.line(-2.4 - sway * .7, 5.4 - c * .5, -1.8, hip - 1, p.lap); f.line(3.4 - sway * .4, 5.6 - c * .5, 3, hip - 1.4, p.lap); f.line(-1.6 + hu, ch - 1, -2.4 + hu * .5, hip + 2.6, p.lap); f.line(1.2 + hu, ch, -1 + hu * .5, hip + 2.4, p.lap);
    f.capsule(-4, hip + 1.2, 4, hip + 1.2, .95, .95, p.sash); f.capsule(-3.8, hip + .8, -5.2 - sway * 1.3, hip - 3.4 + Math.abs(sway) * .7, .8, .5, p.sash); f.capsule(-3.6, hip + .8, -3.8 - sway * 1.1, hip - 4 + Math.abs(sway) * .6, .7, .45, p.sash);
    // 머리: 갓 아래 두 눈, 입은 목도리에 묻힌다
    f.ellipse(hx - 1.6, hy + .2, 5.6, 5.4, p.hairB); f.ellipse(hx + .8, hy - .4, 5.3, 5.2, p.face); f.poly([hx - 5, hy + 4, hx - 4.8, hy - 3, hx - 2.4, hy - 3.6, hx - 2, hy + .6, hx - 1.4, hy + 3, hx + 6, hy + 3.4, hx + 5, hy + 5], p.side);
    f.poly([hx - 1.8, hy + 3.4, hx + 6, hy + 3.4, hx + 6, hy + 1.6, hx - 1.8, hy + 1.6], p.faceD);
    const ey = hy - .8; if (shut) { f.line(hx + .6, ey, hx + 1.8, ey, p.eye); f.line(hx + 4, ey, hx + 5, ey, p.eye); } else { f.ellipse(hx + 1.4, ey, .85, 1.55, p.eye); f.ellipse(hx + 4.7, ey, .72, 1.5, p.eye); f.ellipse(hx + 1.7, ey + .65, .3, .42, p.glint); f.ellipse(hx + 4.95, ey + .65, .27, .4, p.glint); f.line(hx + .3, ey + 2.5, hx + 2.3, ey + 2.2, p.lash); f.line(hx + 3.9, ey + 2.2, hx + 5.4, ey + 2.5, p.lash); } f.ellipse(hx + .2, ey - 2.1, 1., .5, p.blush);
    f.capsule(hx - 3.6, hy - 5, hx + 3.6, hy - 5.2, 2.3, 2.1, p.scarf);
    const by = hy + 3.6, t = -.06 + tilt; f.poly([hx - 3.8, by, hx - 3.1, by + 7.2, hx + 3.4, by + 7.2, hx + 4.1, by], p.crown); f.capsule(hx - 3.6, by + 1.7, hx + 3.9, by + 1.7, .7, .7, p.band); f.ellipse(hx + .3, by, 11.4, 1.7, p.brim, t); f.ellipse(hx - .4, by + .45, 10, .75, p.rim, t);
    f.line(hx + 6.4, by - 1.6, hx + 6.6, by - 6.4, p.bead);
    if (!fback) arm2(); if (!behind) arm();
    f.finish(); return f;
  };
}
const HERO = {};
for (let i = 0; i < 6; i++) { const s = sin(i / 6 * 2 * PI); HERO['idle' + i] = { c: s < -.4 ? 1 : 0, hand: [7.4, s < -.4 ? 7.6 : 8.6], fhand: [-5.4, 9], sw: -.42, sway: s * .4, shut: i === 5 }; }
for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, fx = t => [cos(t) * 5.6, Math.max(0, sin(t)) * 3.8]; const n = fx(-a), r = fx(-a + PI), up = Math.abs(sin(a));
  HERO['run' + i] = { c: 1.2 - up, lean: .14, bow: 1.2, foot: [n[0] + .6, n[1], r[0] + .6, r[1]], hand: [-3.6 - cos(a) * 1.4, 9 + up * .6], behind: 1, fback: 0, fhand: [6.4 + cos(a) * 2.2, 10.6 + sin(a) * 1.2], sw: PI + .1, sway: 2.4 + sin(a * 2) * .8, dy: up > .8 ? -1 : 0, tilt: -.03 }; }
Object.assign(HERO, {
  rise: { lean: .06, foot: [4, 4, -2.6, 1], hand: [-5, 11], behind: 1, fback: 0, fhand: [7, 14], sw: PI + .5, sway: -.6 }, apex: { c: .6, bow: .6, foot: [3.6, 4.2, -2.6, 3.6], hand: [-6, 13], behind: 1, fback: 0, fhand: [7.4, 11.5], sw: PI + .1, sway: 1.2 }, fall: { foot: [2.4, 1.2, -3, 3], hand: [-6.4, 15.5], behind: 1, fback: 0, fhand: [7.6, 15.5], sw: PI - .5, sway: 2.8, tilt: .06 },
  land: { c: 3, bow: 1.4, foot: [4.6, 0, -4.6, 0], hand: [8, 6], fhand: [-6.4, 8], sw: -.1, sway: -1 },
  dash0: { c: 2.6, lean: .42, bow: 3.4, foot: [6.6, 1.4, -7.6, 2.8], hand: [-5.4, 7.6], behind: 1, fback: 0, fhand: [9, 10], sw: PI + .04, sway: 4.6, nod: .6, tilt: -.1 }, dash1: { c: 3, lean: .46, bow: 4, foot: [4.6, 2, -8.6, 3.6], hand: [-5.8, 7.2], behind: 1, fback: 0, fhand: [9.6, 9], sw: PI + .02, sway: 5.6, nod: .6, tilt: -.1 },
  // 1타: 머리 뒤에서 앞으로 내려 벤다
  a0: { c: 1.2, lean: -.04, bow: -.8, foot: [3.8, 0, -4.2, 0], hand: [-7, 15.5], behind: 1, fback: 0, fhand: [7, 12], sw: 2.3, sway: -1 }, a1: { c: 1.4, lean: .06, bow: 1, foot: [5, 0, -5, 0], hand: [5.4, 21], behind: 1, fhand: [-4, 11], sw: 1.35, sway: 1 }, a2: { c: 1.8, lean: .14, bow: 2.4, foot: [6.6, 0, -5.6, 0], hand: [12.4, 13], fhand: [-5, 10], sw: .2, sway: 2.4 }, a3: { c: 2.2, lean: .15, bow: 2.6, foot: [6.8, 0, -5.8, 0], hand: [10.6, 6.6], fhand: [-6.4, 11], sw: -.7, sway: 2.8 }, a4: { c: 1.6, lean: .1, bow: 1.8, foot: [6, 0, -5, 0], hand: [8, 6.4], fhand: [-6, 10], sw: -1, sway: 1.4 },
  // 2타: 아래에서 위로 올려 벤다
  b0: { c: 2.4, lean: .1, bow: 1.8, foot: [5.4, 0, -5.4, 0], hand: [-4, 5.6], behind: 1, fback: 0, fhand: [7.6, 11], sw: -2.6, sway: -1 }, b1: { c: 2.2, lean: .12, bow: 2.2, foot: [6.6, 0, -5.4, 0], hand: [10, 5.6], fhand: [-5, 10], sw: -.6, sway: 1 }, b2: { c: 1.6, lean: .1, bow: 2, foot: [6.8, 0, -5.4, 0], hand: [12.6, 12.6], fhand: [-6, 9.6], sw: .35, sway: 2.2 }, b3: { c: .6, lean: 0, bow: .8, foot: [6.6, 0, -5.2, 0], hand: [9.6, 19], fhand: [-6.4, 8.6], sw: 1.2, sway: 2.6 }, b4: { c: .8, lean: 0, bow: .4, foot: [5.6, 0, -4.8, 0], hand: [8, 19.4], fhand: [-6, 9], sw: 1.5, sway: 1 },
  // 3타: 두 손으로 크게 내려친다
  c0: { c: 2.2, lean: -.1, bow: -1.4, foot: [3.4, 0, -5.6, 0], hand: [-7.4, 17.5], behind: 1, fhand: [-6, 15.4], sw: 2.55, sway: -1.6, len: 24, tilt: .06 }, c1: { c: 1.2, lean: .08, bow: 1.4, foot: [6.4, 0, -6, 0], hand: [6, 22], behind: 1, fhand: [5, 20], sw: 1.25, sway: 2, len: 24 }, c2: { c: 2.8, lean: .2, bow: 3.6, foot: [8.6, 0, -6.8, 0], hand: [14, 11], fhand: [11, 11], fback: 0, sw: .05, sway: 3.6, len: 24 }, c3: { c: 3.6, lean: .22, bow: 4.2, foot: [9, 0, -7.2, 0], hand: [12.6, 4.6], fhand: [10, 5.6], fback: 0, sw: -.42, sway: 4, len: 24, nod: .5 }, c4: { c: 3, lean: .18, bow: 3.4, foot: [8.4, 0, -6.6, 0], hand: [11, 5], fhand: [8.6, 6], fback: 0, sw: -.5, sway: 1.8, len: 24 },
  parry: { c: 1.8, lean: -.06, bow: -.4, foot: [5, 0, -5, 0], hand: [9.4, 9.6], fhand: [8.6, 6.4], fback: 0, sw: 1.72, sway: -.6 }, throw: { c: 1.2, lean: .1, bow: 1.6, foot: [5.6, 0, -5, 0], hand: [-6, 8], behind: 1, fback: 0, fhand: [12.4, 13.4], sw: -2.5, sway: 1.6 },
  hurt: { c: 1.4, lean: -.2, bow: -1.6, foot: [4.6, 1.4, -2.6, 0], hand: [8.6, 14.6], fhand: [6.6, 16], fback: 0, sw: 1, sway: -2.6, nod: -.6, shut: 1, tilt: .16 }, plunge: { c: 1.8, foot: [2.6, 5, -2.2, 6], hand: [6.4, 8.4], fhand: [5, 10.4], fback: 0, sw: -PI / 2, sway: -2, bow: 1, nod: .6 },
  dead: { rot: 1.45, foot: [2.6, 0, -1, 0], hand: [8, 13], fhand: [-6, 14], sw: null, shut: 1, sway: 1, dy: -4 },
});
for (let i = 0; i < 4; i++) HERO['spin' + i] = { c: 1.8, foot: [5, 0, -5, 0], hand: [[12, 10], [2, 9], [-10, 10], [-2, 10]][i], behind: i === 2 || i === 3 ? 1 : 0, fhand: [[-7, 11], [6, 10], [7, 12], [-6, 10]][i], sw: [0, .3, PI, PI + .3][i], sway: [2.6, 3.4, -2.6, -3.4][i] };

// ---- 도깨비 (s 1 = 깨비, 2 = 대장) ----
function goblin(b, boss) {
  const s = boss ? 1.9 : 1, SK = boss ? C.blood : C.teal, box = boss ? [200, 160] : [110, 84];
  const f = createFigure({ size: box, root: [box[0] / 2, boss ? 122 : 62], outline: boss ? 0x260c14 : 0x10222c, light: L, selout: false, march: boss ? 34 : 24, parts: {
    arm2: P(SK, { dim: 1 }), leg2: P(SK, { dim: 1 }), leg: P(SK, { base: 2 }), nail: P([0xe6d8b4, 0xe6d8b4], FLATS), body: P(SK, { base: 2 }), belly: P(SK, { join: 'body', base: 3, seam: false }), navel: P(SK, { flat: true, seam: false, base: 1 }),
    skirt: P(C.tiger, { base: 2, pattern: (u, v) => (sin((u * 1.25 + sin(v * .9 / s) * 1.3 * s) / s) > .5 ? -2 : 0) }), rope: P(C.ivory, { base: 1 }), bead: P(C.gold, { base: 1 }),
    mop: P(C.mane, { base: 1 }), head: P(SK, { base: 2 }), ear: P(SK, { join: 'head', base: 2 }), cheek: P(SK, { flat: true, seam: false, base: 4 }), white: P([0xfff4c2, 0xfff4c2], FLATS), pupil: P([0x1c1016, 0x1c1016], FLATS), brow: P(C.mane, { flat: true, seam: false, base: 1 }), nose: P(SK, { base: 3 }), mouth: P([0x3a0f1a, 0x3a0f1a], FLATS), tongue: P([0xd8503c, 0xd8503c], FLATS), tooth: P([0xfff8e4, 0xfff8e4], FLATS),
    beard: P(C.mane, { base: 1 }), hair: P(C.mane, { base: 1 }), tie: P(C.red, { flat: true, base: 1 }), club: P(C.wood, { base: 2 }), stud: P([0xffd45c, 0xffd45c], FLATS), wrap: P(C.red, { flat: true, base: 1, seam: false }), arm: P(SK, { base: 2 }),
  } });
  const p = f.part, q = v => v * s;
  return (o, turn) => {
    const { c = 0, lean = 0, foot = [3.4, 0, -3.4, 0], hand = [9.4, 7], fhand = [-7, 6.4], cl = 1.05, jaw = .2, bow = 0, dy = 0, wob = 0, look = 0, behind = 0 } = o;
    f.begin({ turn, shear: lean, dy });
    const hip = q(5 - c), ch = hip + q(5), bu = q(bow), hx = bu + q(1.4), hy = ch + q(5.6);
    const arm = () => { const u = q(hand[0]), v = q(hand[1]), cu = cos(cl), cv = sin(cl), CL = q(boss ? 17 : 15);
      f.capsule(u - cu * q(2), v - cv * q(2), u + cu * CL * .5, v + cv * CL * .5, q(1), q(1.8), p.club); f.capsule(u + cu * CL * .5, v + cv * CL * .5, u + cu * CL * .95, v + cv * CL * .95, q(2.3), q(3.4), p.club); f.capsule(u + cu * CL * .26 - cv * q(1), v + cv * CL * .26 + cu * q(1), u + cu * CL * .26 + cv * q(1), v + cv * CL * .26 - cu * q(1), q(.7), q(.7), p.wrap);
      for (const [t, w] of boss ? [[.62, -.9], [.7, 1.1], [.84, -1.8], [.88, .4], [1.02, 1.9], [1.06, -.8]] : [[.66, 0], [.88, -1.5], [.95, 1.4]]) f.ellipse(u + cu * CL * t - cv * q(w), v + cv * CL * t + cu * q(w), q(.62), q(.62), p.stud);
      f.limb(bu + q(1.4), ch - q(.2), u, v, q(4.4), q(4.4), -1, q(2.4), q(2.1), q(1.9), p.arm); f.ellipse(u, v, q(2.1), q(2), p.arm); };
    f.limb(bu - q(1.4), ch - q(.2), q(fhand[0]), q(fhand[1]), q(4.2), q(4.2), -1, q(2.2), q(1.9), q(2), p.arm2); f.ellipse(q(fhand[0]), q(fhand[1]), q(2), q(1.9), p.arm2); if (behind) arm();
    const leg = (u, fu, fv, a) => { f.limb(q(u), hip, q(fu), q(fv + 1.6), q(2.8), q(2.6), 1, q(2.7), q(2.3), q(2), a); f.capsule(q(fu - .4), q(fv + 1.3), q(fu + 2.4), q(fv + 1.2), q(1.7), q(1.5), a); };
    leg(-1.8, foot[2], foot[3], p.leg2); leg(1.8, foot[0], foot[1], p.leg); f.line(q(foot[0] + 3.4), q(foot[1] + .5), q(foot[0] + 3.4), q(foot[1] + 1), p.nail);
    f.ellipse(bu * .5, (hip + ch) / 2 + q(.2), q(6), q(5.6), p.body); f.ellipse(q(2.2) + bu * .5, hip + q(2), q(4), q(3.4), p.belly); f.line(q(4.6) + bu * .5, hip + q(1.8), q(4.6) + bu * .5, hip + q(2.2), p.navel);
    f.poly([q(-6), hip + q(.8), q(-6.4), hip - q(2.4), q(-3.6), hip - q(1.6), q(-1), hip - q(3.2), q(1.6), hip - q(1.6), q(4.2), hip - q(3), q(6.4), hip - q(1.8), q(6), hip + q(.8)], p.skirt); f.capsule(q(-5.6), hip + q(.9), q(5.6), hip + q(.9), q(.9), q(.9), p.rope);
    // 머리: 크고 둥근 덩어리, 뒤로 넘긴 머리와 상투
    f.ellipse(hx - q(2.6), hy + q(.8), q(6.6), q(6.4), p.mop); if (boss) for (const [a, l] of [[2.7, 9.4], [3.1, 10], [3.5, 9.4], [3.9, 8]]) f.capsule(hx - q(2), hy, hx + cos(a) * q(l + wob * .5), hy + sin(a) * q(l), q(3.6), q(1), p.mop);
    f.capsule(hx - q(.6), hy - q(.4), hx + q(1.6), hy - q(.6), q(6), q(5.6), p.head); f.poly([hx - q(3), hy + q(1), hx - q(7.6), hy + q(3), hx - q(3.4), hy - q(2.2)], p.ear);
    const ex = hx + q(2.4), ey = hy + q(.4), er = boss ? 1.9 : 2.05;
    for (const dx of [-2.2, 2.4]) { f.ellipse(ex + q(dx), ey, q(er), q(er + .1), p.white); const X = ex + q(dx + .6 + look); f.poly([X - q(.6), ey + q(.8), X + q(.6), ey + q(.8), X + q(.6), ey - q(.9), X - q(.6), ey - q(.9)], p.pupil); }
    f.capsule(ex - q(4.6), ey + q(3), ex - q(.8), ey + q(1.5), q(.8), q(.8), p.brow); f.capsule(ex + q(1.2), ey + q(1.5), ex + q(4), ey + q(2.8), q(.8), q(.7), p.brow); f.ellipse(ex + q(.6), ey - q(1.9), q(1.4), q(1), p.nose);
    const my = hy - q(2.9), jw = q(.8 + jaw * 2.4); f.poly([ex - q(3.4), my + q(.3), ex + q(3.6), my + q(.4), ex + q(2.8), my - jw, ex - q(2.4), my - jw], p.mouth); if (jaw > .45) f.ellipse(ex + q(.2), my - jw * .75, q(1.6), q(.8), p.tongue);
    for (const u of [-2.4, 2.4]) f.poly([ex + q(u - .8), my - q(1), ex + q(u + .8), my - q(1), ex + q(u), my + q(1.7)], p.tooth);
    if (boss) { f.poly([ex - q(5.4), my + q(.6), ex - q(3.4), my - q(.4), ex - q(2.6), my - jw - q(.2), ex + q(3), my - jw - q(.2), ex + q(3.8), my, ex + q(4.6), my + q(.2), ex + q(3.8), my - jw - q(3.4), ex + q(1.8), my - jw - q(3), ex + q(.6) - q(wob * .3), my - jw - q(7), ex - q(1.4), my - jw - q(4), ex - q(3), my - jw - q(5.4), ex - q(4.6), my - jw - q(2)], p.beard); for (let i = 0; i < 6; i++) f.ellipse(bu + q(-5 + i * 1.5), ch + q(.6 - sin(i / 5 * PI * .9) * 2.6), q(1), q(1), p.bead); }
    f.poly([hx - q(7.4), hy + q(1), hx - q(6.6), hy + q(5.4), hx - q(2.6), hy + q(7.4), hx + q(3), hy + q(7), hx + q(7), hy + q(4.2), hx + q(4), hy + q(4.2), hx + q(1.4), hy + q(3), hx - q(1.4), hy + q(4), hx - q(3), hy + q(1.4), hx - q(4.8), hy + q(2)], p.hair); f.capsule(hx - q(1.6), hy + q(6.8), hx - q(2.2 + wob * .4), hy + q(9.6), q(1.2), q(1.9), p.hair); f.capsule(hx - q(2.6), hy + q(7.6), hx - q(.7), hy + q(7.8), q(.6), q(.6), p.tie);
    if (!behind) arm(); f.finish(); return f;
  };
}
const GOB = {};
for (let i = 0; i < 4; i++) { const k = sin(i / 4 * 2 * PI); GOB['idle' + i] = { c: k > .5 ? .7 : 0, hand: [9.6, 7 - (k > .5 ? .6 : 0)], cl: 1.02 + k * .05, wob: k }; }
for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, k = t => [cos(t) * 3.8, Math.max(0, sin(t)) * 2.4]; const n = k(-a), r = k(-a + PI); GOB['walk' + i] = { c: Math.abs(sin(a)) < .5 ? .7 : 0, lean: .08, bow: .6, foot: [n[0] + .6, n[1], r[0] - .6, r[1]], hand: [10 + cos(a) * .8, 7], fhand: [-6.4 + cos(a) * 2.4, 6.4], cl: 1 + sin(a) * .1, wob: 1 + sin(a * 2) }; }
Object.assign(GOB, {
  wind0: { c: .8, lean: -.08, bow: -.6, foot: [3.8, 0, -4, 0], hand: [-6, 13], behind: 1, fhand: [8, 8], cl: 2.1, jaw: .4 }, wind1: { c: 1.3, lean: -.14, bow: -1.2, foot: [4, 0, -4.4, 0], hand: [-8, 14], behind: 1, fhand: [8.6, 9], cl: 2.5, jaw: .8, wob: -1 },
  act0: { c: .8, lean: .1, bow: 1.4, foot: [5.6, 0, -4.4, 0], hand: [9.6, 14.6], fhand: [-6, 8], cl: .9, jaw: 1, wob: 2 }, act1: { c: 1.6, lean: .2, bow: 2.2, foot: [6.2, 0, -4.8, 0], hand: [11.6, 5.4], fhand: [-7, 9], cl: -.18, jaw: 1, wob: 3 },
  rec: { c: 1.4, lean: .12, bow: 1.5, foot: [5, 0, -4.2, 0], hand: [10.4, 4.6], fhand: [-6.4, 5.4], cl: -.12, jaw: .3 }, air: { c: .4, foot: [3.4, 2.8, -3, 1.6], hand: [-5, 15], behind: 1, fhand: [8.6, 11], cl: 1.9, jaw: .8, wob: -2 },
  charge0: { c: 1.6, lean: .3, bow: 2.4, foot: [5.4, 0, -5.6, 2], hand: [11, 7], fhand: [7, 9], cl: .12, jaw: 1, wob: 3 }, charge1: { c: 1.6, lean: .3, bow: 2.4, foot: [-3, 1.4, 5, 0], hand: [11, 7.4], fhand: [7, 9], cl: .18, jaw: 1, wob: 4 },
  breath: { c: .8, lean: .14, bow: 1.8, foot: [4.4, 0, -4.4, 0], hand: [-7, 6], behind: 1, fhand: [7, 4.6], cl: 2.8, jaw: 1.2, wob: 1 },
});

// ---- 달걀귀신 ----
function egg(b) {
  const f = createFigure({ size: [96, 84], root: [48, 68], outline: 0x1c1422, light: L, selout: false, parts: {
    hairB: P(C.hair, { base: 1 }), arm2: P(C.robe, { dim: 1, base: 1 }), skirt: P([0x6e1c3c, 0xa8304a, 0xd9566a, 0xf59a96], { base: 1 }), pleat: P([0x8a2442, 0x8a2442], FLATS), top: P(C.robe, { base: 2 }), ribbon: P(C.red, { flat: true, base: 2, seam: false }), head: P([0xb9b2c4, 0xe4dedd, 0xfffaf0, 0xffffff], { base: 2 }), hair: P(C.hair, { base: 1 }), sheen: P([0x6a5878, 0x6a5878], FLATS), sleeve: P(C.robe, { base: 2 }), cuff: P(C.red, { flat: true, base: 1, seam: false }) } });
  const p = f.part;
  return (o, turn) => {
    const { k = 0, hand = [7, 11], fhand = [-5, 11], lean = 0, tilt = 0, fl = 0 } = o; f.begin({ turn, shear: lean, dy: -fl });
    const hx = .8 + tilt, hy = 23.4, w = i => sin(k * 2 * PI + i * 1.5);
    f.poly([hx - 6, hy + 4, hx + 1, hy + 7, hx + 1, hy - 6, -2 - w(1) * .6, 7.4, -5.4 - w(0) * 1.2, 5.6, -7.6 - w(0) * 1.2, 8.4], p.hairB);
    f.limb(-1, 15.6, fhand[0], fhand[1], 5, 5, -1, 2.2, 2.8, 3.6, p.arm2);
    f.poly([-3.4, 15, -6, 9, -8.2 + w(0) * .7, 2.6, -6 + w(1) * .6, 1 + w(2) * .5, -3.4, 2.4, -.6 + w(2) * .6, .8 + w(0) * .5, 2.4, 2.4, 5 + w(1) * .6, .8 + w(1) * .5, 8 + w(3) * .7, 2.8, 5.8, 9, 3.6, 15], p.skirt); f.line(-3, 4, -1.6, 12, p.pleat); f.line(3.4, 4, 1.8, 12, p.pleat); 
    f.poly([-4.2, 12.4, -4, 17.6, 4.2, 17.6, 4.4, 12.4], p.top); f.capsule(2, 15.4, 2.2 + w(0) * .5, 8.6, .9, .7, p.ribbon); f.capsule(.4, 15.2, 3.6, 15.4, .9, .9, p.ribbon);
    f.ellipse(hx + .6, hy, 6, 7, p.head, .05);
    f.poly([hx - 6.4, hy + 3, hx - 4.4, hy + 7.4, hx + .4, hy + 8.8, hx + 5, hy + 7, hx + 7.2, hy + 2.6, hx + 7.4 + w(2) * .4, hy - 6.6, hx + 5.6 + w(2) * .3, hy - 7.6, hx + 5.6, hy + 1, hx + 2.6, hy + 5, hx - .8, hy + 4.6, hx - 2.8, hy + .6, hx - 3 - w(1) * .4, hy - 9.6, hx - 6 - w(1) * .5, hy - 10.4], p.hair); f.line(hx - 2.6, hy + 6.4, hx + 2, hy + 7, p.sheen);
    f.limb(1, 15.6, hand[0], hand[1], 5.2, 5.2, -1, 2.4, 3, 4, p.sleeve); const J = f.joint, n = Math.hypot(J.eu - J.ju, J.ev - J.jv) || 1, cu = (J.eu - J.ju) / n, cv = (J.ev - J.jv) / n; f.capsule(J.eu + cu * 3 - cv * 2.4, J.ev + cv * 3 + cu * 2.4, J.eu + cu * 3 + cv * 2.4, J.ev + cv * 3 - cu * 2.4, .9, .9, p.cuff);
    f.finish(); return f;
  };
}
const EGG = {}; for (let i = 0; i < 6; i++) EGG['idle' + i] = { k: i / 6, fl: Math.round(sin(i / 6 * 2 * PI)), hand: [7, 10.6 + sin(i / 6 * 6.28) * .5], fhand: [-5, 10.6] };
Object.assign(EGG, { wind0: { k: .2, hand: [8, 18], fhand: [-6, 18], lean: -.05 }, wind1: { k: .5, hand: [9.4, 22], fhand: [-9, 21], lean: -.12, tilt: -.8 }, act0: { k: .7, hand: [12, 18], fhand: [9, 19], lean: .12, tilt: 1.4 }, act1: { k: .9, hand: [12.4, 9.6], fhand: [9.6, 9], lean: .2, tilt: 2 }, rec: { k: .3, hand: [9, 8], fhand: [2, 8], lean: .08, tilt: 1.4 } });

const scaled = (f, s) => new Proxy(f, { get: (t, k) => k === 'capsule' ? (a, b, c, d, r, q, p) => t.capsule(a * s, b * s, c * s, d * s, r * s, q * s, p) : k === 'ellipse' ? (a, b, r, q, p) => t.ellipse(a * s, b * s, r * s, q * s, p) : k === 'line' ? (a, b, c, d, p) => t.line(a * s, b * s, c * s, d * s, p) : k === 'poly' ? (a, p) => t.poly(a.map(v => v * s), p) : typeof t[k] === 'function' ? t[k].bind(t) : t[k] });
// ---- 장승 ----
function totem(b) {
  const F0 = createFigure({ size: [84, 96], root: [42, 82], outline: INK, light: L, parts: {
    earB: P(R.wood, { dim: 1 }), trunk: P(R.wood, { base: 2, pattern: (u, v) => { const g = sin(u * 2.1 + sin(v * .35) * .9); return g > .72 ? -1 : (Math.floor(v * .8 + u * 3.1) % 17 === 0 ? -1 : 0); } }), grain: P([0x5a3826, 0x5a3826], FLATS), moss: P(R.moss, { seam: false }), plate: P(R.ivory, { base: 1 }), ink: P([0x241418, 0x241418], { flat: true, seam: false }), collar: P(R.red), brow: P(R.mane), socket: P([0x1a0d12, 0x1a0d12], { flat: true, seam: false }), eye: P(R.ivory, { base: 2 }), iris: P([0xd23a22, 0xd23a22], { flat: true, seam: false }), glow: P([0xffd84a, 0xffd84a], { flat: true, seam: false }), pupil: P([0x140a0e, 0x140a0e], { flat: true, seam: false }), nose: P(R.wood, { base: 3 }), mouth: P(R.red), gap: P([0x2a0a12, 0x2a0a12], { flat: true, seam: false }), tooth: P(R.ivory, { flat: true, base: 2, seam: false }), beard: P(R.ivory, { base: 1 }), hat: P(R.gat), wing: P(R.gat), knob: P(R.gold) } });
  const f = scaled(F0, 1.2), p = F0.part;
  return (o, turn) => {
    const { lean = 0, mad = 0, dy = 0, jaw = 0 } = o; f.begin({ turn, shear: lean, dy }); const e = 1.6;
    f.capsule(-6.5, 27, -10, 29, 2, 1.2, p.earB); f.poly([-7.2, 0, -7.6, 8, -7, 20, -7.6, 34, 7.6, 34, 7.2, 20, 7.6, 8, 7, 0], p.trunk); for (const [a, b0, c1, d] of [[-5.6, 5, -5.2, 15], [-6.2, 19, -5.9, 24], [5.9, 4, 5.6, 14], [-3.6, 6, -3.9, 13], [6.2, 18, 5.9, 25]]) f.line(a, b0, c1, d, p.grain); f.ellipse(-5, 2, 3.6, 2.6, p.moss); f.ellipse(5.6, 1, 2.6, 1.6, p.moss);
    f.poly([-3.4 + e, 3, -3.4 + e, 15, 3.8 + e, 15, 3.8 + e, 3], p.plate); for (const [a, c2, d, g] of [[-1.6, 13, 2, 13], [.2, 13, .2, 11], [-2, 11, 2.4, 11], [-1.4, 9, 1.8, 9], [-1.4, 9, -1.4, 7], [1.8, 9, 1.8, 7], [-2, 6.4, 2.4, 6.4], [.2, 6.4, .2, 4.6]]) f.line(a + e, c2, d + e, g, p.ink);
    f.capsule(-7, 17, 7, 17, 1.1, 1.1, p.collar);
    for (const dx of [-3.4, 3.4]) { f.ellipse(dx + e, 28, 3.1, 2.9, p.socket); f.ellipse(dx + e, 28, 2.5, 2.3, p.eye); f.ellipse(dx + e + .4, 27.8, 1.5, 1.5, mad ? p.glow : p.iris); f.ellipse(dx + e + .6, 27.8, .6, .7, p.pupil); }
    f.capsule(-6.4 + e, 32.4, -.8 + e, 30.4, 1.2, 1, p.brow); f.capsule(.9 + e, 30.4, 6 + e, 32.4, 1, 1.2, p.brow); f.poly([-1.2 + e, 29, -2.4 + e, 23.4, .6 + e, 22.6, 3 + e, 23.4, 1.4 + e, 29], p.nose);
    f.poly([-6.2 + e, 22, 5.8 + e, 22, 5.4 + e, 17.4 - jaw, -5.6 + e, 17.4 - jaw], p.mouth); f.poly([-5 + e, 21, 4.8 + e, 21, 4.4 + e, 18.4 - jaw, -4.6 + e, 18.4 - jaw], p.gap);
    for (let i = 0; i < 5; i++) { f.line(-4.4 + i * 2 + e, 21, -4.4 + i * 2 + e, 20, p.tooth); f.line(-3.6 + i * 2 + e, 18.6 - jaw, -3.6 + i * 2 + e, 19 - jaw, p.tooth); } for (const u of [-4.2, 3.8]) f.line(u + e, 21, u + e, 18.8 - jaw, p.tooth);
    for (const u of [-1.6, .4, 2.4]) f.capsule(u + e, 16.6 - jaw, u + e - .4, 12.6 - jaw, .8, .3, p.beard);
    f.capsule(-10, 36.4, -5, 35.4, 1.2, 1, p.wing); f.capsule(5, 35.4, 11, 36.4, 1, 1.2, p.wing); f.poly([-7.8, 33.6, -7, 37, -4.6, 41.6, 0, 43, 4.6, 41.6, 7, 37, 7.8, 33.6], p.hat); f.ellipse(0, 43.4, 1.4, 1.2, p.knob); f.ellipse(e, 37, 1.3, 1.3, p.knob);
    F0.finish(); return F0;
  };
}
const TOT = { idle0: {}, idle1: { lean: .035 }, idle2: {}, idle3: { lean: -.035 }, wind0: { mad: 1, lean: -.05, jaw: .5 }, wind1: { mad: 1, lean: .05, jaw: 1 }, act0: { mad: 1, jaw: 1.4 }, rec: { lean: .04 } };


// ---- 여우 ----
function fox(b){ const f=createFigure({parts:{tail2:P(C.wood),leg2:P([0x5a2a20,0x8a3f26,0xb85c30]),sock2:P([0x241a20,0x3a2a30]),tail:P([0xb4552a,0xe07f3a,0xf6a658],{base:1}),tip:P([0xcfc2b0,0xfff6e2],{base:1,seam:false}),body:P([0xb4552a,0xe07f3a,0xf6a658],{base:1}),belly:P([0xd9c4ac,0xfff2dc],{base:1,seam:false}),leg:P([0xb4552a,0xe07f3a,0xf6a658],{base:1}),sock:P([0x2a1c22,0x4a343a],{base:1}),neck:P([0xb4552a,0xe07f3a,0xf6a658],{base:1,join:'body'}),ear2:P([0x4a2a26,0x7a3f2c]),head:P([0xb4552a,0xe07f3a,0xf6a658],{base:1}),cheek:P([0xd9c4ac,0xfff2dc],{base:1,seam:false}),ear:P([0xb4552a,0xe07f3a],{base:1}),earin:P([0x3a2226,0x3a2226],FLATS),nose:P([0x20161a,0x20161a],FLATS),eye:P([0x1c1216,0x1c1216],FLATS)}}); const p=f.part;
  return (o,turn)=>{ const {feet,h=11,pit=0,tail=.5,head=0,len=10,ear=0}=o; f.begin({turn}); const c=Math.cos(pit),s=Math.sin(pit),R=(u,v)=>[u*c-v*s,h+u*s+v*c]; const hp=R(-len*.72,0),sh=R(len*.62,.4);
    const T=[];for(let i=0;i<=5;i++){const q=i/5;T.push([hp[0]-1-q*13*Math.cos(tail*q*1.2),hp[1]+1+q*13*Math.sin(tail*(.4+q*.8))])} for(let i=0;i<5;i++)f.capsule(T[i][0],T[i][1],T[i+1][0],T[i+1][1],[1.3,2.6,3.6,3.7,2.7][i],[2.6,3.6,3.7,2.7,.7][i],i<4?p.tail:p.tip);
    const leg=(at,ft,a,k,b)=>{f.limb(at[0],at[1]-.4,ft[0],ft[1]+1.2,h*.52,h*.5,b,2.1,1.25,.95,a);f.capsule((f.joint.ju+f.joint.eu)/2,(f.joint.jv+f.joint.ev)/2,f.joint.eu,f.joint.ev,1.15,1,k);f.capsule(ft[0]-.2,ft[1]+.8,ft[0]+1.5,ft[1]+.7,.9,.75,k)};
    leg([hp[0]+1,hp[1]],feet[1],p.leg2,p.sock2,-1);leg([sh[0]-.6,sh[1]],feet[3],p.leg2,p.sock2,1);
    f.poly([...R(-len*.9,.6),...R(-len*.6,3.4),...R(0,2.7),...R(len*.6,3.6),...R(len*.95,2.2),...R(len*.85,-2),...R(len*.45,-3.5),...R(-len*.1,-2),...R(-len*.6,-2.7),...R(-len*.92,-1.8)],p.body);f.poly([...R(len*.98,1),...R(len*.86,-2.2),...R(len*.45,-3.7),...R(-len*.1,-2.2),...R(len*.35,-1.8),...R(len*.7,0)],p.belly);
    leg([hp[0],hp[1]],feet[0],p.leg,p.sock,-1);leg([sh[0],sh[1]],feet[2],p.leg,p.sock,1);
    const n=[sh[0]+3.6,sh[1]+4.6+head]; f.capsule(sh[0],sh[1]+.6,n[0],n[1],2.9,2.4,p.neck); f.poly([n[0]-1.2,n[1]+1.6,n[0]-1.4-ear,n[1]+7,n[0]+1.4,n[1]+3],p.ear2);
    f.poly([n[0]-3.2,n[1]+.6,n[0]-2,n[1]+3.2,n[0]+1,n[1]+3.7,n[0]+3.4,n[1]+2.2,n[0]+7.4,n[1]-.4,n[0]+7,n[1]-1.4,n[0]+2.4,n[1]-2.6,n[0]-1.6,n[1]-2.4],p.head);f.poly([n[0]+7.4,n[1]-.5,n[0]+3,n[1]-.1,n[0]+.8,n[1]-.6,n[0]-1.4,n[1]-2.4,n[0]+2.4,n[1]-2.7,n[0]+7,n[1]-1.5],p.cheek);
    f.poly([n[0]-2.4,n[1]+2.4,n[0]-2.8-ear,n[1]+8,n[0]+.8,n[1]+3.6],p.ear);f.poly([n[0]-1.7,n[1]+3.2,n[0]-2.2-ear*.8,n[1]+6.4,n[0]+0,n[1]+3.6],p.earin);f.ellipse(n[0]+7.3,n[1]-.6,.75,.65,p.nose);f.ellipse(n[0]+2.5,n[1]+1.1,.62,.72,p.eye,-.4);f.finish(); }; }
const FX={};for(let i=0;i<6;i++){const g=q=>{const a=(i/6+q)*2*PI;return [Math.cos(a)*3.4,Math.max(0,Math.sin(a))*2.2]};const at=(x,q)=>{const z=g(q);return [x-z[0],z[1]]};FX['walk'+i]={feet:[at(-7.4,0),at(-6.6,.5),at(6,.25),at(6.8,.75)],h:10.6+(i%3===0?.4:0),tail:.45+.12*sin(i/6*2*PI)};
  const a=i/6*2*PI,e=Math.cos(a);FX['run'+i]={feet:[[-7-e*7,Math.max(0,sin(a))*3],[-5-e*7,Math.max(0,sin(a-.5))*3],[6+e*8,Math.max(0,sin(a+1))*4],[8+e*8,Math.max(0,sin(a+.5))*4]],h:9.4+sin(a)*1.3,pit:-.1*sin(a+.6),len:10+e*1.6,tail:.15+.1*sin(a),head:-1.6,ear:1.8}}
for(let i=0;i<4;i++)FX['idle'+i]={feet:[[-7.6,0],[-5.6,0],[5.6,0],[7.6,0]],h:10.8+(i===1||i===2?.35:0),tail:.55+.14*sin(i/4*2*PI)};FX.crouch={feet:[[-8.6,0],[-6.6,0],[7.4,0],[9.6,0]],h:7.4,pit:-.16,tail:.9,head:-2.4,ear:2.2};
const ACT={hero:[hero,HERO],grunt:[b=>goblin(b,false),GOB],boss:[b=>goblin(b,true),GOB],egg:[egg,EGG],totem:[totem,TOT],fox:[fox,FX]}; const O={};
for(const [n,[mkf,P_]] of Object.entries(ACT)){const g=mkf(0);O[n]={};for(const [k,o] of Object.entries(P_)){g(o,1);O[n][k]=CUR;}} fs.writeFileSync('hd/shapes.json',JSON.stringify(O));for(const n in O)console.log(n,Object.keys(O[n]).length);
