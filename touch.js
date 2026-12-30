// 휴대폰 조작. 왼쪽은 손댄 자리에 생기는 조이스틱, 오른쪽은 버튼 다섯 개(신명은 찼을 때만).
const touch = { on: matchMedia('(pointer:coarse)').matches, stick: null, held: new Map(), art: '', dn: false };
const setTouch = v => { touch.on = v; document.body.classList.toggle('touch', v); if (!v) touch.clear(); };
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch.on) setTouch(true); }, true);
addEventListener('keydown', e => { if (touch.on && KEYMAP[e.code]) setTouch(false); });
const REACH = 46, DEAD = 11; // 조이스틱 반지름과 가운데 빈 구간(px)
touch.clear = () => { touch.stick = null; touch.held.clear(); touch.dn = false; for (const k of ['left', 'right', 'down', 'jump']) keys[k] = false; $('stick').className = ''; $('stick').style.cssText = ''; $('knob').style.transform = ''; for (const b of $('btns').children) b.classList.remove('dn'); };
{
  const zone = $('zone'), st = $('stick'), knob = $('knob'), box = $('btns');
  const place = () => { const r = zone.getBoundingClientRect(); st.style.left = touch.stick.x - r.left + 'px'; st.style.top = touch.stick.y - r.top + 'px'; };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); if (touch.stick) return; try { zone.setPointerCapture(e.pointerId); } catch (x) {} touch.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; st.className = 'on'; place(); });
  zone.addEventListener('pointermove', e => {
    const s = touch.stick; if (!s || s.id !== e.pointerId) return; let dx = e.clientX - s.x, dy = e.clientY - s.y; const d = Math.hypot(dx, dy);
    if (d > REACH) { const k = (d - REACH) / d; s.x += dx * k; s.y += dy * k; dx -= dx * k; dy -= dy * k; place(); } // 멀리 밀면 바탕이 따라와서 되돌리기가 빠르다
    knob.style.transform = `translate(${dx}px,${dy}px)`; const down = dy > REACH * .55 && dy > Math.abs(dx) * 1.2;
    keys.left = dx < -DEAD && !down; keys.right = dx > DEAD && !down;
    if (down && !keys.down && P && P.on && P.onG) press.jump = true; // 발판에서 아래로 밀면 바로 내려간다
    keys.down = down;
  });
  const endStick = e => { if (!touch.stick || touch.stick.id !== e.pointerId) return; touch.stick = null; keys.left = keys.right = keys.down = false; st.className = ''; st.style.cssText = ''; knob.style.transform = ''; };
  for (const t of ['pointerup', 'pointercancel']) zone.addEventListener(t, endStick);
  // 버튼은 가장 가까운 것을 고르고, 손가락을 떼지 않고 옆 버튼으로 미끄러뜨려도 된다
  const pick = e => { let best = null, bd = 1.35; for (const b of box.children) { if (b.hidden) continue; const r = b.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2); if (d < bd) { bd = d; best = b; } } return best; };
  const set = (id, b) => { const o = touch.held.get(id); if (o === b) return; if (o) { touch.held.delete(id); if (![...touch.held.values()].includes(o)) { o.classList.remove('dn'); if (o.dataset.b === 'jump') keys.jump = false; } } if (!b) return; touch.held.set(id, b); b.classList.add('dn'); const k = b.dataset.b; if (k === 'art') { if (touch.art) press[touch.art] = true; } else press[k] = true; if (k === 'jump') keys.jump = true; };
  box.addEventListener('pointerdown', e => { e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (x) {} touch.held.set(e.pointerId, null); set(e.pointerId, pick(e)); });
  box.addEventListener('pointermove', e => { if (touch.held.has(e.pointerId)) { const b = pick(e); if (b) set(e.pointerId, b); } });
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, e => { set(e.pointerId, null); touch.held.delete(e.pointerId); });
  for (const el of [zone, box]) { el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); }
}
// 매 프레임: 칼은 누르고 있으면 이어 베고, 기술 버튼은 적이 회오리에 닿을 거리면 회오리, 아니면 부적
touch.tick = () => {
  if (!touch.on || mode !== 'play' || paused || !P) return; for (const b of touch.held.values()) if (b && b.dataset.b === 'atk') press.atk = true;
  const pad = touch.art === 'spin' ? 8 : 0, near = P.spinCd <= 0 && E.some(e => e.st !== 'spawn' && e.st !== 'vanish' && Math.abs(e.x - P.x) < 40 + e.w / 2 + pad && Math.abs(e.y - e.h / 2 - P.y + 14) < 34 + e.h / 2 + pad), a = near ? 'spin' : P.tal > 0 ? 'tal' : P.spinCd <= 0 ? 'spin' : '', full = (run.ult || 0) >= ULT_MAX;
  touch.art = a; const s = a + P.tal + full + (P.parCd > 0) + (run.ult || 0); if (s === touch.seen) return; touch.seen = s;
  const art = $('bart'); art.textContent = a === 'spin' ? '회오리' : `부적 ${P.tal}`; art.classList.toggle('off', !a); art.classList.toggle('spin', a === 'spin'); $('bult').hidden = !full; $('bpar').classList.toggle('off', P.parCd > 0); $('batk').style.setProperty('--p', Math.min(100, (run.ult || 0) / ULT_MAX * 100) + '%');
};
// 휴대폰에서는 시작할 때 전체 화면과 가로 고정을 시도한다(아이폰처럼 안 되는 곳은 그냥 지나간다)
touch.full = () => { const d = document.documentElement; if (!touch.on || document.fullscreenElement || !d.requestFullscreen) return; try { d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch (e) {} };
setTouch(touch.on);
ui.loaded();
