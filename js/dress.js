// 着せ替え画面
import { CFG } from './config.js';
import { S, on, slot, setSlot, wear, buy, statusOf, saveSoon } from './state.js';
import { CATS, itemsOf, getItem, itemName } from './catalog.js';
import { figure, thumb } from './art.js';
import { sfx, buzz } from './sound.js';
import { buyBurst, wearPuff } from './fx.js';
import { ICON } from './icons.js';

const $ = s => document.querySelector(s), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let cat = null, cols = 4, rowH = 0, cells = new Map(), sheet, grid, inner, closeTimer;
const cost = n => `<span class="cost">${ICON.coin}${n.toLocaleString()}</span>`;
const chain = '<svg class="chain" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><use href="#chain"/></svg>';

export function initDress() {
  sheet = $('#sheet'); grid = $('#grid'); inner = $('#grid-in');
  const btn = c => `<button type="button" class="cat" data-cat="${c.id}"><span class="ic"></span><b>${c.name}</b></button>`;
  $('#cats-l').innerHTML = CATS.slice(0, 5).map(btn).join(''); $('#cats-r').innerHTML = CATS.slice(5).map(btn).join('');
  document.querySelectorAll('.cat').forEach(b => b.onclick = () => { sfx('tap'); cat === b.dataset.cat ? close() : open(b.dataset.cat); });
  $('#sheet-x').onclick = () => { sfx('tap'); close(); };
  $('#prev').onclick = () => move(-1); $('#next').onclick = () => move(1);
  const n = $('#name'); n.maxLength = CFG.NAME_MAX;
  n.oninput = () => { slot().name = n.value; saveSoon(); }; n.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) n.blur(); };
  grid.addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
  inner.onclick = e => { const b = e.target.closest('.cell'); if (b) tap(b); };
  addEventListener('resize', () => cat && layout());
  on('outfit', render); on('change', () => { if (cat) { $('#sheet-coin').innerHTML = cost(S.coins); refresh(); } });
  render();
}
function move(d) { sfx('slot'); setSlot(S.slot + d); const s = $('#stage-fig'); s.classList.remove('from-l', 'from-r'); void s.offsetWidth; s.classList.add(d > 0 ? 'from-r' : 'from-l'); }
export function render() {
  const s = slot(); $('#stage-fig').innerHTML = figure(s.wear, { live: true });
  if (document.activeElement !== $('#name')) $('#name').value = s.name;
  $('#slot-no').innerHTML = S.slots.map((_, i) => `<i class="${i === S.slot ? 'on' : ''}"></i>`).join(''); $('#slot-t').textContent = `${S.slot + 1} / ${CFG.SLOTS}`;
  document.querySelectorAll('.cat').forEach(b => { const it = s.wear[b.dataset.cat] && getItem(s.wear[b.dataset.cat]); b.querySelector('.ic').innerHTML = it ? thumb(it) : ICON.none; b.classList.toggle('sel', b.dataset.cat === cat); });
  if (cat) refresh();
}
function open(c) {
  clearTimeout(closeTimer); cat = c; sheet.hidden = false; $('#dress').classList.add('open'); void sheet.offsetWidth; sheet.classList.add('up');
  $('#sheet-t').textContent = CATS.find(x => x.id === c).name; $('#sheet-coin').innerHTML = cost(S.coins);
  grid.scrollTop = 0; layout(); render();
  const w = slot().wear[c]; if (w) grid.scrollTop = Math.max(0, Math.floor((getItem(w).idx + 1) / cols) * rowH - rowH);
  draw();
}
export function close() { if (!cat) return; cat = null; sheet.classList.remove('up'); $('#dress').classList.remove('open'); closeTimer = setTimeout(() => { sheet.hidden = true; inner.innerHTML = ''; cells.clear(); }, 260); render(); }
function layout() { const w = inner.clientWidth; cols = Math.max(3, Math.min(9, Math.floor(w / 92))); rowH = w / cols * 1.12; inner.style.height = Math.ceil((itemsOf(cat).length + 1) / cols) * rowH + 'px'; inner.innerHTML = ''; cells.clear(); draw(); }
// 3千点以上あるので、見えている行だけを作る
function draw() {
  if (!cat) return; const L = itemsOf(cat), a = Math.max(0, Math.floor(grid.scrollTop / rowH) - 1), b = Math.ceil((grid.scrollTop + grid.clientHeight) / rowH) + 1;
  for (const [i, e] of cells) if (i < a * cols || i >= b * cols) { e.remove(); cells.delete(i); }
  for (let i = a * cols; i < Math.min(b * cols, L.length + 1); i++) if (!cells.has(i)) {
    const e = document.createElement('button'), it = L[i - 1]; e.type = 'button'; e.dataset.i = i; e.style.cssText = `left:${i % cols * 100 / cols}%;top:${Math.floor(i / cols) * rowH}px;width:${100 / cols}%;height:${rowH}px`;
    e.innerHTML = `<span class="in"><span class="th">${it ? thumb(it) : ICON.none}</span><span class="ov"></span></span>`; mark(e, it); cells.set(i, e); inner.append(e);
  }
}
function mark(e, it) {
  const st = it ? statusOf(it) : 'owned', wearing = slot().wear[cat] === (it?.id ?? null), key = st + wearing; if (e.dataset.k === key) return; e.dataset.k = key;
  e.className = `cell ${st} ${wearing ? 'wearing' : ''}`;
  e.querySelector('.ov').innerHTML = st === 'lock' ? `${chain}<b class="lv">Lv.${it.level.toLocaleString()}</b>` : st === 'buy' ? cost(it.price) : it ? '' : '<b class="nashi">なし</b>';
  e.setAttribute('aria-label', !it ? 'なし' : itemName(it) + (st === 'lock' ? ` レベル${it.level}で解禁` : st === 'buy' ? ` ${it.price}コイン` : '')); e.setAttribute('aria-pressed', wearing);
}
const refresh = () => cells.forEach((e, i) => mark(e, itemsOf(cat)[i - 1]));
const shake = e => { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); };
function tap(e) {
  const it = itemsOf(cat)[e.dataset.i - 1], st = it ? statusOf(it) : 'owned';
  if (st === 'lock') { sfx('chain'); buzz([25, 25, 25]); return shake(e); }
  if (st === 'buy') { if (S.coins < it.price) { sfx('nope'); shake(e); return ask(it, false); } sfx('tap'); return ask(it, true); }
  if (slot().wear[cat] === (it?.id ?? null)) return;
  wear(cat, it?.id ?? null); wearPuff($('#stage-fig')); bounce();
}
function bounce() { const s = $('#stage-fig'); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); }
function ask(it, ok) {
  const d = $('#ask');
  d.innerHTML = `<div class="ask-in"><div class="ask-art"><i class="glow"></i>${thumb(it)}</div><h2>${esc(itemName(it))}</h2>${cost(it.price)}
    <p>${ok ? '買いますか？' : `コインが足りません<br><small>あと ${(it.price - S.coins).toLocaleString()} コイン</small>`}</p>
    <div class="ask-b">${ok ? '<button type="button" class="no">やめる</button><button type="button" class="yes">買う</button>' : '<button type="button" class="no">とじる</button>'}</div></div>`;
  d.showModal(); const c = cat;
  d.querySelector('.no').onclick = () => { sfx('tap'); d.close(); };
  if (ok) d.querySelector('.yes').onclick = ev => {
    ev.currentTarget.disabled = true; if (!buy(it)) return d.close();
    d.classList.add('sold'); buyBurst(d.querySelector('.ask-art'));
    setTimeout(() => { d.close(); d.classList.remove('sold'); wear(c, it.id); wearPuff($('#stage-fig')); bounce(); }, 780); // 【仮】買ったらそのまま着る
  };
}
