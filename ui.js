// 메뉴, 카드 고르기, 조작 입력, 메인 루프
const KEYMAP = { ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', ArrowDown:'down', KeyS:'down', ArrowUp:'jump', KeyW:'jump', Space:'jump', KeyJ:'atk', KeyZ:'atk', KeyK:'dash', KeyX:'dash', ShiftLeft:'dash', ShiftRight:'dash', KeyL:'tal', KeyC:'tal', KeyF:'atk', KeyE:'tal', KeyQ:'spin', KeyR:'ult', KeyV:'parry', KeyI:'parry' };
const N = t => t.replace(/ (?=[+-]?\d)/g, '\u00a0').replace(/[+-]?\d+(\.\d+)?(%|초|배|회|장|발|번|마리|명|타)?/g, '<b class="n">$&</b>'); // 숫자 강조
const chip = (id, side) => { const c = cardById[id]; return `<li class="${c.tier}"><b>${c.name}</b> ${N(side === 'me' ? c.me : c.foe)}</li>`; };
const lists = () => `<div class="two"><section><h3>내 카드</h3><ul>${run.mine.map(i => chip(i, 'me')).join('') || '<li>아직 없음</li>'}</ul></section><section><h3>적에게 준 카드</h3><ul>${run.foe.map(i => chip(i, 'foe')).join('') || '<li>아직 없음</li>'}</ul></section></div>`;
const mmss = t => `${t / 60 | 0}분 ${String(t % 60 | 0).padStart(2, '0')}초`;
const HELP = `<dl class="keys tc"><dt>왼쪽 화면</dt><dd>손을 댄 자리에 조이스틱이 생긴다. 발판 위에서 아래로 밀면 내려간다</dd><dt>칼</dt><dd>누르고 있으면 이어서 벤다. 둘레의 금빛 띠가 신명 게이지</dd><dt>점프</dt><dd>공중에서 한 번 더. 길게 누르면 높이 뛴다</dd><dt>대시</dt><dd>지나가는 동안 안 맞는다</dd><dt>패링</dt><dd>적의 느낌표가 하얗게 커질 때 누른다. 벼락과 폭발은 못 막는다</dd><dt>부적 / 회오리</dt><dd>한 버튼이다. 적이 가까우면 회오리 베기(${SPIN_CD}초마다), 멀면 부적 던지기</dd><dt>신명</dt><dd>칼을 ${ULT_MAX}번 맞히면 버튼이 나타난다. 보이는 적을 모두 베고 탄을 지운다</dd><dt class="red">붉은 ✕</dt><dd>막을 수 없는 공격. 대시로 피한다</dd></dl><dl class="keys kb"><dt>A D</dt><dd>이동 (← →)</dd><dt>W / Space</dt><dd>점프, 공중에서 한 번 더 (↑)</dd><dt>F / 왼쪽 클릭</dt><dd>칼 3연타 (J, Z)</dd><dt>Shift</dt><dd>대시. 지나가는 동안 안 맞는다 (K, X)</dd><dt>E</dt><dd>부적 던지기. 네 번 벨 때마다 한 장 찬다 (L, C)</dd><dt>V / 오른쪽 클릭</dt><dd>패링. 적의 느낌표가 하얗게 커질 때 누른다. 막으면 적이 비틀거리고, 탄은 튕겨 나가고, 신명이 ${PARRY.gain} 찬다. 벼락과 폭발은 못 막는다 (I)</dd><dt class="red">붉은 ✕</dt><dd>막을 수 없는 공격. 대시로 지나가거나 피한다. 붉은 충격파는 뛰어넘어도 된다</dd><dt>Q</dt><dd>회오리 베기. 둘레를 한 번에 벤다. ${SPIN_CD}초마다</dd><dt>R</dt><dd>신명. 보이는 적을 모두 베고 탄을 지운다. 칼을 ${ULT_MAX}번 맞히면 찬다</dd><dt>S + 점프</dt><dd>발판 아래로 내려가기</dd><dt>P / Esc</dt><dd>멈춤</dd></dl><p class="hint kb">Windows에서 Shift를 5번 연달아 누르면 고정 키 창이 뜬다. 설정의 접근성 &gt; 키보드에서 고정 키 바로 가기를 끄거나, 대시를 K로 쓰면 된다.</p>`;
let hand = null, mineSel = -1, last = {};
const ui = {
async loaded() { await Promise.all([pic('actors'), biome(0)]); needBiome(0); room.plats = [{ x: 150, y: 178, w: 100 }, { x: 420, y: 160, w: 110 }]; ui.title(); prev = performance.now(); requestAnimationFrame(frame); },
  show(html, cls = '') { const o = $('over'); o.className = 'on ' + cls; o.innerHTML = `<div class="sheet">${html}</div>`; o.scrollTop = 0; const b = o.querySelector('[data-focus]'); if (b) b.focus({ preventScroll: true }); },
  hide() { $('over').className = ''; $('over').innerHTML = ''; },
  title() {
    mode = 'title'; if (room.k) { room = { W: 760, plats: [{ x: 150, y: 178, w: 100 }, { x: 420, y: 160, w: 110 }], waves: [], wi: 0, clearT: 0, k: 0 }; needBiome(0); } ui.hud(false); const s = load(); let b = {}; try { b = JSON.parse(localStorage.dkBest || '{}'); } catch (e) {}
    ui.show(`<h1>서로 하나씩</h1><p class="lead">카드 석 장이 나오면 하나는 내가 갖고, 하나는 도깨비에게 준다.</p>
    <div class="row">${s ? `<button data-a="cont" data-focus class="main">이어하기 (${s.room + 1}번째 방)</button><button data-a="new">새로 시작</button>` : '<button data-a="new" data-focus class="main">길 떠나기</button>'}<button data-a="help">조작법</button><button data-a="cards">카드 ${CARDS.length}장 보기</button></div>
    <p class="rec">${b.runs ? `${b.runs}번 도전, ${b.wins ? `${b.wins}번 승리, 가장 빠른 승리 ${mmss(b.time)}` : `가장 멀리 간 방 ${b.room + 1} / ${ROOMS}`}` : ''}</p><p class="hint tc turn">휴대폰을 가로로 돌리면 더 크게 보인다</p>`, 'title');
  },
  help() { ui.show(`<h2>조작법</h2>${HELP}<div class="row"><button data-a="title" data-focus class="main">돌아가기</button></div>`); },
  cards() { ui.show(`<h2>카드 ${CARDS.length}장</h2><p class="hint">비교 기준: 기본 칼 피해 11, 11, 18 / 부적 피해 16 / 내 체력 100</p><div class="cat">${CARDS.map(c => `<article class="${c.tier}"><h3>${c.name} <small>${TIERS[c.tier]}</small></h3><p><i>내가 가지면</i>${N(c.me)}</p><p class="foe"><i>적에게 주면</i>${N(c.foe)}</p></article>`).join('')}</div><div class="row"><button data-a="title" data-focus class="main">돌아가기</button></div>`); },
  draft() { ui.hud(false); hand = dealHand(); mineSel = -1; ui.drawDraft(); },
  drawDraft() {
    const n = run.drafts + 1, s = mineSel >= 0;
    ui.show(`<h2>${s ? '이제 적에게 줄 카드' : '내가 가질 카드'}</h2><p class="lead">${s ? '남은 두 장 중 하나를 넘긴다. 준 카드는 끝까지 적에게 남는다.' : `${n} / ${ROOMS}번째 고르기, ${TIERS[hand.tier]}패. 체력 ${run.hp} / ${maxHp()}`}</p>
    <div class="hand">${hand.cards.map((c, i) => `<button class="card ${c.tier} ${s ? (i === mineSel ? 'mine' : 'give') : ''}" data-c="${i}" id="card${i}"><span class="nm">${c.name}</span><span class="me"><i>내가 가지면</i>${N(c.me)}</span><span class="foe"><i>적에게 주면</i>${N(c.foe)}</span>${i === mineSel ? '<span class="stamp">내 것</span>' : ''}</button>`).join('')}</div>
    <p class="hint">${s ? '내 카드를 다시 누르면 취소' : '<span class="kb">숫자 1 2 3으로도 고를 수 있다</span>'}</p>${run.mine.length ? `<details><summary>지금까지 모은 카드</summary>${lists()}</details>` : ''}`, 'draft');
  },
  pick(i) { if (mode !== 'draft' || !hand || !hand.cards[i]) return; snd('pick'); if (mineSel < 0) { mineSel = i; ui.drawDraft(); } else if (i === mineSel) { mineSel = -1; ui.drawDraft(); } else { takeCards(hand.cards[mineSel].id, hand.cards[i].id); hand = null; save(); ui.go(); } },
  async go() { const k = run.room < 3 ? 0 : run.room < 6 ? 1 : 2; if (PARTS.some(n => !IMG[n + k])) ui.show('<p>그림을 불러오는 중</p>'); await biome(k); ui.hide(); startRoom(); },
  pause(v) { if (mode !== 'play') return; paused = v; touch.clear(); $('pad').classList.toggle('live', !v); if (v) ui.show(`<h2>잠시 멈춤</h2>${lists()}<details><summary>조작법</summary>${HELP}</details><div class="row"><button data-a="resume" data-focus class="main">계속하기</button><button data-a="quit">이 판 포기하기</button></div><p class="hint">나가면 이번 방 처음부터 다시 이어진다.</p>`); else ui.hide(); },
  over(win, quit) {
    ui.hud(false); ui.show(`<h2>${win ? '날이 밝았다' : quit ? '여기서 돌아섰다' : '밤길에 쓰러졌다'}</h2><p class="lead">${win ? `도깨비 대장을 쓰러뜨렸다. ${mmss(run.time)}, 처치 ${run.kills}` : `${run.room + 1}번째 방${quit ? '까지 갔다' : `, 마지막 한 방은 ${ENAME[run.by] || '도깨비'}`}. ${mmss(run.time)}, 처치 ${run.kills}`}</p>${lists()}<div class="row"><button data-a="new" class="main">다시 떠나기</button><button data-a="title">처음 화면</button></div>`);
  },
  hud(v) { $('hud').hidden = !v; $('pad').classList.toggle('live', v); document.body.classList.toggle('playing', v); touch.clear(); touch.seen = ''; last = {}; },
  hurt() { const h = $('hp'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); },
  tick() {
    if (mode !== 'play') return; const set = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } }, m = maxHp(), boss = E.find(e => e.type === 'boss');
    set('hp', Math.ceil(P.hp), v => { $('hpf').style.width = v / m * 100 + '%'; $('hpt').textContent = `${v} / ${m}`; });
    set('tal', P.tal + '/' + maxTal(), () => { $('tals').innerHTML = Array.from({ length: maxTal() }, (_, i) => `<i class="${i < P.tal ? 'on' : ''}"></i>`).join(''); $('tals').setAttribute('aria-label', `부적 ${P.tal}장`); });
    set('spin', Math.ceil(P.spinCd), v => { $('kq').textContent = v ? `Q ${v}` : 'Q'; $('kq').classList.toggle('on', !v); });
    set('par', P.parCd > 0, v => $('kv').classList.toggle('on', !v));
    set('ult', run.ult || 0, v => { $('kr').style.setProperty('--p', v / ULT_MAX * 100 + '%'); $('kr').classList.toggle('on', v >= ULT_MAX); });
    set('room', run.room + ':' + room.wi, () => $('rm').textContent = `${run.room + 1} / ${ROOMS} 방`);
    set('ban', banner > 0, v => { $('ban').textContent = run.room === 6 ? '도깨비 대장' : ['해 질 녘 고갯길','등불 거리','빈 장터','장승이 선 마을','안개 낀 골목','도깨비 소굴 앞'][run.room]; if (run.room === 1) $('ban').insertAdjacentHTML('beforeend', '<small>붉은 <b>✕</b>는 패링으로 못 막는다. 대시로 피할 것</small>'); if (run.room === 0) $('ban').insertAdjacentHTML('beforeend', '<small class="tc">왼쪽을 밀어 이동, 칼은 누르고 있으면 이어서 벤다</small>'); $('ban').classList.toggle('on', v); });
    set('boss', boss ? Math.ceil(boss.hp / boss.max * 200) : -1, v => { $('boss').hidden = v < 0; $('bossf').style.width = v / 2 + '%'; });
  } };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]')?.dataset.a; if (!c && !a) return;
  if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {}
  if (c) return ui.pick(+c.dataset.c);
  ({ new() { touch.full(); newRun(); mode = 'draft'; ui.draft(); }, cont() { touch.full(); run = load(); calcF(); if (run.drafts <= run.room) { mode = 'draft'; ui.draft(); } else ui.go(); }, help: ui.help, cards: ui.cards, title: ui.title, resume() { ui.pause(false); }, quit() { endRun(false, true); }, pause() { ui.pause(!paused); }, mute() { muted = !muted; try { localStorage.dkMute = muted ? '1' : '0'; } catch (x) {} mutel(); } })[a]?.();
});
function mutel() { $('mute').textContent = muted ? '소리 켜기' : '소리 끄기'; } mutel();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'draft' && /^(Digit|Numpad)[123]$/.test(e.code)) return ui.pick(+e.code.slice(-1) - 1);
  if (mode === 'draft' || (mode !== 'play' || paused)) { if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'play') return ui.pause(false); const bs = [...document.querySelectorAll('#over button')], i = bs.indexOf(document.activeElement); if (/Arrow(Left|Right)/.test(e.code) && bs.length) { bs[(i + (e.code === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length].focus(); e.preventDefault(); } return; }
  if (e.code === 'KeyP' || e.code === 'Escape') return ui.pause(true);
  const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); if (!e.repeat) press[k] = true; keys[k] = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; ui.pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) ui.pause(true); });
$('stage').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && mode === 'play' && !paused && !e.target.closest('button')) { if (e.button === 0) press.atk = true; if (e.button === 2) press.parry = true; } });
$('stage').addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });
let acc = 0, prev = performance.now();
function frame(t) { pace(t - prev); acc += Math.min(.1, (t - prev) / 1000); prev = t; touch.tick(); while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } draw(); ui.tick(); requestAnimationFrame(frame); }
