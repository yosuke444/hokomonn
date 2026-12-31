import { CFG } from './config.js';
import { S, DEBUG, load, save, saveSoon, flush, reload, reset, on, level, progress, addSteps, walk, importHealth, rollDay, slot } from './state.js';
import { startSteps, startHeading } from './steps.js';
import { GameMap } from './map.js';
import { nearby, searchWord, route, onRoute, dist, fmtDist } from './places.js';
import { figure } from './art.js';
import { itemsOf } from './catalog.js';
import { parseHealth } from './health.js';
import { initFx, playLevelUps, coinPop, destBurst, welcomeSteps } from './fx.js';
import { initSound, sfx, buzz } from './sound.js';
import { initDress, close as closeSheet, render as renderDress } from './dress.js';
import { ICON } from './icons.js';

const $ = s => document.querySelector(s);
let gm, pos = null, posAt = 0, line = null, routing = false, lastRoute = 0, mode = 'map', gpsHead = null, compass = false, motionAlive = false, searchNo = 0;

// お知らせは重ねず順番に出す。次が待っているときは早めに切り上げる
const toasts = []; let toastAt = 0, toastT = 0;
function toast(t, ms = 4200) { if (toasts.some(x => x.t === t)) return; toasts.push({ t, ms }); toasts.length === 1 ? showToast() : armToast(); }
function showToast() { const e = $('#toast'), x = toasts[0]; if (!x) return e.classList.remove('on'); e.textContent = x.t; e.classList.add('on'); toastAt = Date.now(); armToast(); }
function armToast() { clearTimeout(toastT); toastT = setTimeout(() => { toasts.shift(); showToast(); }, Math.max(0, toastAt + (toasts.length > 1 ? 2400 : toasts[0].ms) - Date.now())); }
document.querySelectorAll('[data-i]').forEach(e => { e.insertAdjacentHTML('afterbegin', ICON[e.dataset.i]); });

// ---- 画面下の表示 ----
function hud() {
  const p = progress(); $('#lv').textContent = level().toLocaleString(); $('#bar i').style.width = p.rate * 100 + '%';
  $('#xp').textContent = `あと ${(p.need - p.cur).toLocaleString()} 歩`; $('#coins').textContent = S.coins.toLocaleString(); $('#steps').textContent = S.steps.toLocaleString();
  for (const e of [$('#coins'), $('#steps')]) e.style.fontSize = Math.min(20, 138 / e.textContent.length) + 'px'; // 桁が増えても切れない
  $('#bar').setAttribute('aria-valuenow', Math.floor(p.rate * 100));
}
const hudMon = () => { $('#hud-mon').innerHTML = figure(slot().wear, { live: true }) + '<span></span>'; $('#hud-mon span').textContent = slot().name; };
function setMode(m) {
  if (m === mode) return; mode = m; sfx('mode'); document.body.dataset.mode = m;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  const w = $('#wipe'); w.className = ''; void w.offsetWidth; w.className = m;
  if (m === 'map') { closeSheet(); gm?.resize(); if (gm) inset(); } else { endPick(); renderDress(); }
}
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setMode(b.dataset.mode));

// ---- 歩数: 家から離れているときだけ数える ----
function walked(n) {
  if (!S.home || !pos || Date.now() - posAt > CFG.GPS_MAX_AGE_MS) return;
  if (dist(pos, S.home) <= CFG.HOME_RADIUS_M) return;
  walk(n);
}
// ---- ショートカットから届いた歩数。場所は分からないので「家から離れているとき」の条件はかけない ----
let holding = false, inbox = null, started = false;
function readHash() { const h = parseHealth(location.hash); if (!h) return; history.replaceState(null, '', location.pathname + location.search); inbox = h; if (started) takeHealth(); }
async function takeHealth() {
  const h = inbox; inbox = null; if (!h || holding) return;
  if (h.error) return toast('ショートカットの歩数を読めませんでした。日付と歩数の設定を確認してください。', 9000);
  holding = true; const r = importHealth(h.days); // 先に記録してから演出する
  if (r.total) await welcomeSteps(r.total); else toast(r.first ? 'ヘルスケアとつながりました。次からは、とじている間の歩数も入ります。' : '新しい歩数はありませんでした', 6000);
  holding = false; if (level() > S.shownLevel) playLevelUps(); if (inbox) takeHealth();
}
readHash(); addEventListener('hashchange', readHash);
on('steps', n => { if (!holding && mode === 'map' && $('#levelup').hidden) coinPop($('#coins'), n); });
on('change', hud); on('outfit', hudMon); on('levelup', () => { if (!holding) playLevelUps(); });
document.addEventListener('levelshown', saveSoon);
on('savefail', () => toast('この端末ではセーブできません。閉じると記録が消えます。', 9000));

// ---- 現在地 ----
function gotPos(g) {
  const c = g.coords; pos = { lat: c.latitude, lng: c.longitude }; posAt = Date.now();
  if (!S.home) { S.home = { ...pos }; save(); gm.setHome(S.home); toast('ここをホームにしました'); }
  gm.setMe(pos); if (!compass && c.heading != null && !Number.isNaN(c.heading) && c.speed > .5) gm.setHeading(gpsHead = c.heading);
  document.body.classList.add('located'); follow();
}
function lostPos(e) { if (!pos) toast(e.code === 1 ? '位置情報が許可されていません。ブラウザの設定で許可してください。' : '現在地を取得できません。空の見える場所で試してください。', 9000); }

// ---- 目的地 ----
const listEl = $('#places');
function showList(html) { listEl.innerHTML = html; }
function drawList(L) {
  gm.setPlaces(L); listEl.innerHTML = '';
  if (!L.length) return showList('<p class="msg">見つかりませんでした</p>');
  for (const p of L) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b></b><small></small><em></em>'; b.children[0].textContent = p.name; b.children[1].textContent = p.genre; b.children[2].textContent = fmtDist(p.d); b.onclick = () => choose(p); listEl.append(b); }
}
async function find(word) {
  if (!pos && !word) return showList('<p class="msg">現在地を待っています</p>');
  const n = ++searchNo; showList('<p class="msg wait"><i></i><i></i><i></i></p>');
  try { const c = gm.center(), L = word ? await searchWord(word, c, pos || c, gm.tilePlaces()) : await nearby(pos, gm.tilePlaces()); if (n !== searchNo || !gm.picking) return; drawList(L); if (word && L.length) gm.fit([...L.slice(0, 8).map(p => [p.lng, p.lat]), ...(pos ? [[pos.lng, pos.lat]] : [])], pad()); document.body.classList.toggle('panned', !gm.follow); }
  catch { if (n === searchNo) showList('<p class="msg">検索サーバーにつながりません。少し待ってからもう一度試してください。</p>'); }
}
const pad = () => ({ top: 110, left: 50, right: 50, bottom: 46 });
const inset = () => gm.m.setPadding({ top: 0, left: 0, right: 0, bottom: $('#bottom').offsetHeight }); // 下のUIに隠れない範囲の中央に自分を置く
function startPick() { sfx('tap'); gm.picking = true; document.body.classList.add('picking'); $('#word').value = ''; inset(); find(''); }
function endPick() { if (!gm?.picking) return; gm.picking = false; searchNo++; document.body.classList.remove('picking'); gm.setPlaces([]); $('#word').blur(); inset(); }
$('#go').onclick = startPick; $('#pick-x').onclick = () => { sfx('tap'); endPick(); };
$('#search').onsubmit = e => { e.preventDefault(); $('#word').blur(); sfx('tap'); find($('#word').value.trim()); };
$('#aim').onclick = () => { sfx('tap'); gm.recenter(); document.body.classList.remove('panned'); };
$('#dest-x').onclick = () => { sfx('tap'); S.dest = null; line = null; save(); gm.setDest(null); gm.setRoute(null); destBar(); };

function choose(p) {
  if (!p) return; endPick(); S.dest = { name: p.name, lat: p.lat, lng: p.lng }; line = null; save(); gm.setRoute(null); gm.setDest(S.dest); destBar();
  if (pos) { gm.fit([[pos.lng, pos.lat], [p.lng, p.lat]], pad()); document.body.classList.add('panned'); }
  gm.m.once('moveend', () => { const q = gm.m.project([p.lng, p.lat]); destBurst(q.x, q.y - 30); });
  draw(true);
}
function destBar(left, secs) {
  document.body.classList.toggle('has-dest', !!S.dest); if (!S.dest) return;
  $('#dest-n').textContent = S.dest.name; $('#dest-d').textContent = left == null ? (routing ? 'ルートをさがしています' : '') : `${fmtDist(left)}・${Math.max(1, Math.round(secs / 60))}分`;
}
let pace = .75;
async function draw(first) {
  if (!S.dest || !pos || routing) return; const d = S.dest; routing = true; lastRoute = Date.now(); destBar();
  try { const r = await route(pos, d); if (S.dest !== d) return; line = r.line; pace = r.seconds / Math.max(1, r.meters); gm.setRoute(line); if (first) gm.fit(line, pad()); routing = false; follow(); }
  catch { if (S.dest === d) { routing = false; destBar(); if (first) toast('ルートを取得できません。もう一度目的地を選んでください。'); } }
  finally { routing = false; if (S.dest && S.dest !== d) draw(true); }
}
function follow() {
  if (!S.dest || !pos) return; if (!line) { if (Date.now() - lastRoute > CFG.REROUTE_MIN_MS) draw(false); return; }
  const o = onRoute(pos, line); destBar(o.left, o.left * pace);
  if (o.off > CFG.REROUTE_M && Date.now() - lastRoute > CFG.REROUTE_MIN_MS) draw(false);
}

// ---- 起動 ----
const saved = load(); initFx(); hud(); hudMon(); initDress();
$('#title-mons').innerHTML = itemsOf('monster').slice(0, 3).map((m, i) => figure({ monster: m.id, cloth: itemsOf('cloth')[i].id, pants: itemsOf('pants')[i].id, shoes: itemsOf('shoes')[i].id }, { live: true })).join('');
if (!saved) toast('この端末ではセーブできません。閉じると記録が消えます。', 9000);
let lock = null; const keepAwake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };

$('#start').onclick = async () => {
  initSound(); sfx('mode'); $('#start').disabled = true;
  // 許可はタップ直後に求める(iPhoneの制約)
  const motion = startSteps(walked, () => { motionAlive = true; }), head = startHeading(h => { compass = true; gm?.setHeading(h); });
  document.body.classList.add('playing'); $('#title').classList.add('bye'); setTimeout(() => $('#title').remove(), 700);
  try {
    gm = new GameMap($('#map'), { onPick: choose, onPan: () => document.body.classList.add('panned') });
    inset(); addEventListener('resize', inset);
    gm.onFail = () => toast('地図を読み込めません。通信状態を確認してください。', 7000);
  } catch { toast('この端末では地図を表示できません(WebGLが使えません)。', 9000); started = true; takeHealth(); return; }
  if (S.home) { gm.setHome(S.home); gm.m.jumpTo({ center: [S.home.lng, S.home.lat] }); }
  if (S.dest) { gm.setDest(S.dest); destBar(); }
  started = true; if (inbox) takeHealth(); else if (level() > S.shownLevel) playLevelUps();
  if (DEBUG) globalThis.__game = { gm, S, addSteps, walked, choose, save };
  const m = await motion; await head;
  if (!navigator.geolocation) toast('この端末は位置情報に対応していません。', 9000);
  else navigator.geolocation.watchPosition(gotPos, lostPos, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
  if (m === 'denied') toast('歩数を数えるには「モーションと方向」の許可が必要です。', 9000);
  else setTimeout(() => { if (!motionAlive && !DEBUG) toast('この端末では歩数を数えられません。スマートフォンで開いてください。', 9000); }, 6000);
  keepAwake(); navigator.storage?.persist?.().catch(() => {});
};
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else { reload(); rollDay(); if (gm) keepAwake(); } });
addEventListener('pagehide', flush); setInterval(rollDay, 30000);

if (DEBUG) { // ?debug を付けて開いたときだけ出る確認用ボタン(セーブは本番と別)
  const d = document.createElement('div'); d.id = 'debug'; d.innerHTML = '<button data-a="t">確認用</button><button data-a="1">+1歩</button><button data-a="500">+500歩</button><button data-a="up">次のLvへ</button><button data-a="mon">次の30の倍数Lvへ</button><button data-a="coin">+3万コイン</button><button data-a="reset">最初から</button>'; document.body.append(d);
  d.onclick = e => { const a = e.target.dataset.a; if (!a) return; if (a === 't') return d.classList.toggle('on'); const need = CFG.STEPS_PER_LEVEL * CFG.XP_PER_STEP;
    if (a === 'reset') { reset(); location.reload(); } else if (a === 'coin') { S.coins += 30000; addSteps(0); } else if (a === 'up') addSteps(need - S.xp % need);
    else if (a === 'mon') { const t = Math.ceil((level() + 1) / CFG.MONSTER_EVERY) * CFG.MONSTER_EVERY; S.xp = (t - 1) * need - 1; S.shownLevel = t - 1; addSteps(1); } else addSteps(+a); };
}
