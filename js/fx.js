// 粒の演出エンジンとレベルアップ演出。形はすべて塗り。【仮】
import { CFG } from './config.js';
import { ICON } from './icons.js';
import { S, level } from './state.js';
import { unlocksAt, itemName, CATS } from './catalog.js';
import { figure, thumb } from './art.js';
import { sfx, buzz } from './sound.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COL = ['#FFCB1F', '#FF4F6D', '#45C4F2', '#8D45CF', '#33C97B', '#FF9CC8', '#FFFFFF'];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const starP = new Path2D('M0-10L2.9-3.6L10-3.1L4.6 1.6L6.2 8.4L0 4.7L-6.2 8.4L-4.6 1.6L-10-3.1L-2.9-3.6Z');

class Layer {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.p = []; this.on = false; }
  size() { const d = Math.min(2, devicePixelRatio || 1), r = this.cv.getBoundingClientRect(); this.w = r.width; this.h = r.height; const W = r.width * d | 0, H = r.height * d | 0; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.d = d; }
  add(o) { if (this.p.length > 1400) return; this.p.push({ vx: 0, vy: 0, g: 0, drag: 1, r: 0, vr: 0, s: 6, life: 1, t: 0, k: 'c', ...o }); if (!this.on) { this.on = true; this.size(); this.last = performance.now(); requestAnimationFrame(t => this.tick(t)); } }
  tick(now) {
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; const g = this.g, d = this.d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.w, this.h);
    this.p = this.p.filter(p => {
      p.t += dt; if (p.t < 0) return true; if (p.t > p.life) { p.end?.(p); return false; }
      const u = p.t / p.life;
      if (p.to) { const e = u * u * u; p.x = p.x0 + (p.to[0] - p.x0) * e + Math.sin(u * 6 + p.r) * 26 * (1 - e); p.y = p.y0 + (p.to[1] - p.y0) * e + Math.cos(u * 5 + p.r) * 26 * (1 - e); }
      else { const k = Math.pow(p.drag, dt * 60); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      p.r += p.vr * dt; p.trail?.(p);
      const f = p.k === 'ring' ? 1 - u : u > .65 ? (1 - u) / .35 : 1; g.globalAlpha = Math.max(0, f) * (p.o ?? 1); g.fillStyle = p.c;
      if (p.k === 'c') { g.beginPath(); g.arc(p.x, p.y, p.s * (p.shrink ? 1 - u * .8 : 1), 0, 7); g.fill(); }
      else if (p.k === 'ring') { const R = p.s * (1 - (1 - u) ** 3), w = R * .24 * (1 - u); g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.arc(p.x, p.y, Math.max(0, R - w), 0, 7, true); g.fill(); }
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.r); if (p.k === 'paper') { g.scale(1, Math.cos(p.t * p.sp)); g.fillRect(-p.s, -p.s * .55, p.s * 2, p.s * 1.1); } else if (p.k === 'coin') { g.scale(Math.cos(p.t * p.sp), 1); g.beginPath(); g.arc(0, 0, p.s, 0, 7); g.fill(); g.fillStyle = '#FFF0A8'; g.beginPath(); g.arc(0, 0, p.s * .62, 0, 7); g.fill(); g.fillStyle = '#F0A400'; g.fillRect(-p.s * .13, -p.s * .38, p.s * .26, p.s * .76); } else { const z = p.s / 10 * (p.shrink ? 1 - u * .7 : 1); g.scale(z, z); g.fill(starP); } g.restore(); }
      return true;
    });
    g.globalAlpha = 1;
    if (this.p.length) requestAnimationFrame(t => this.tick(t)); else this.on = false;
  }
  burst(x, y, n, sp, o = {}) { if (calm) n = n / 4 | 0; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = sp * Math.sqrt(rnd(.08, 1)); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(o.cols || COL), k: pick(o.kinds || ['c', 's', 's']), s: rnd(4, 11), life: rnd(.5, 1.3), drag: .94, g: 160, vr: rnd(-6, 6), sp: rnd(6, 14), shrink: 1, ...o.set }); } }
  ring(x, y, s, c, t = 0) { this.add({ k: 'ring', x, y, s, c, life: .8, t: -t }); }
  // 花火: 玉が尾を引いて昇り、二重の輪で開いて垂れる
  firework(x, y) {
    const c1 = pick(COL), c2 = pick(COL), sx = x + rnd(-60, 60); sfx('shot');
    this.add({ x: sx, y: this.h + 10, x0: sx, y0: this.h + 10, vx: (x - sx) / .7, vy: (y - this.h) / .7, c: '#fff', s: 4, life: .7, trail: p => { if (Math.random() < .7) this.add({ x: p.x, y: p.y, c: '#FFE08A', s: rnd(1.5, 3.5), life: .4, vy: 30, shrink: 1 }); },
      end: () => { sfx('pop'); this.ring(x, y, 150, c1); this.add({ x, y, c: '#fff', s: 46, life: .18, o: .85 }); const n = calm ? 14 : 46;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283; for (const [v, c, k] of [[330, c1, 'c'], [190, c2, 's']]) this.add({ x, y, vx: Math.cos(a) * v * rnd(.94, 1.06), vy: Math.sin(a) * v * rnd(.94, 1.06), c, k, s: k === 's' ? 7 : 4.5, g: 120, drag: .955, life: rnd(1, 1.6), shrink: 1, vr: 5 }); } } });
  }
  cannon(x, y, dir, n = 60) { if (calm) n = 12; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + dir * rnd(.08, .75), v = rnd(500, 1250); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: .965, c: pick(COL), k: pick(['paper', 'paper', 's']), s: rnd(5, 11), sp: rnd(7, 16), vr: rnd(-7, 7), r: rnd(0, 6), life: rnd(2, 3.8) }); } }
}
let top, back;
export function initFx() { top = new Layer(document.getElementById('fx')); }
const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
// 歩くたび: コイン欄から小さく1枚はねる
export function coinPop(e, n) { const [x, y] = mid(e); for (let i = 0; i < Math.min(n, 5); i++) top.add({ x: x + rnd(-8, 8), y, vx: rnd(-60, 60), vy: rnd(-260, -190), g: 640, k: 'coin', c: '#FFB800', s: 8, sp: 12, life: .75, t: -i * .06 }); sfx('coin'); }
export function buyBurst(e) { const [x, y] = mid(e); top.ring(x, y, 260, '#FFCB1F'); top.ring(x, y, 180, '#FF4F6D', .1); top.burst(x, y, 70, 620); for (let i = 0; i < 26; i++) top.add({ x, y, vx: rnd(-330, 330), vy: rnd(-680, -200), g: 1150, k: 'coin', c: '#FFB800', s: rnd(8, 13), sp: rnd(8, 16), life: rnd(1, 1.6) }); sfx('buy'); buzz([20, 30, 60]); }
export function wearPuff(e) { const [x, y] = mid(e), r = e.getBoundingClientRect().height * .34; top.ring(x, y, r * 1.5, '#FFFFFF'); for (let i = 0; i < (calm ? 6 : 26); i++) { const a = i / 26 * 6.283; top.add({ x: x + Math.cos(a) * r * .55, y: y + Math.sin(a) * r * .75, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, k: i % 2 ? 's' : 'c', c: pick(COL), s: rnd(5, 10), drag: .93, life: rnd(.4, .8), shrink: 1, vr: 6 }); } sfx('wear'); }
export function destBurst(x, y) { top.ring(x, y, 130, '#FF4F6D', .28); top.ring(x, y, 80, '#FFCB1F', .36); setTimeout(() => top.burst(x, y, 34, 330), 290); sfx('dest'); buzz([0, 280, 40]); }

// 閉じていた間の歩数が入るとき: 数字が駆け上がり、コインが噴き出す【仮】
export async function welcomeSteps(n) {
  const e = document.getElementById('welcome'), b = e.querySelector('b'); e.hidden = false; e.classList.remove('bye'); b.textContent = '+0'; sfx('mode');
  const [x, y] = mid(e.querySelector('div')), T = calm ? 1 : 1300, t0 = performance.now(); let last = 0;
  await new Promise(r => { const f = t => { const u = Math.min(1, (t - t0) / T), v = Math.round(n * (1 - (1 - u) ** 3)); b.textContent = '+' + v.toLocaleString(); if (t - last > 90) { last = t; sfx('coin'); if (!calm) for (let i = 0; i < 6; i++) top.add({ x: x + rnd(-90, 90), y, vx: rnd(-330, 330), vy: rnd(-820, -380), g: 1150, k: 'coin', c: '#FFB800', s: rnd(8, 14), sp: rnd(8, 16), life: rnd(1, 1.6) }); } u < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  sfx('buy'); buzz([20, 30, 60]); top.ring(x, y, 300, '#FFCB1F'); top.ring(x, y, 210, '#FF4F6D', .1); top.burst(x, y, 70, 640);
  await wait(1300); e.classList.add('bye'); await wait(260); e.hidden = true;
}

const wait = ms => new Promise(r => setTimeout(r, ms));
let playing = false;
export async function playLevelUps() {
  if (playing) return; playing = true;
  try { while (S.shownLevel < level()) { const lv = S.shownLevel + 1; await levelUp(lv); S.shownLevel = lv; document.dispatchEvent(new Event('levelshown')); } } finally { playing = false; }
}
async function levelUp(lv) {
  const box = document.getElementById('levelup'), items = unlocksAt(lv), mon = items.find(i => i.cat === 'monster'), list = items.filter(i => i !== mon);
  document.getElementById('ask').close?.();
  const cat = i => CATS.find(c => c.id === i.cat).name;
  box.innerHTML = `<div class="rays"></div><div class="rays two"></div><canvas></canvas><div class="lv-in">
    <div class="lv-word" aria-label="レベルアップ">${[...'レベルアップ!'].map((c, i) => `<b style="--i:${i}">${c}</b>`).join('')}</div>
    <div class="lv-num"><span class="from">Lv.${(lv - 1).toLocaleString()}</span><span class="to">Lv.${lv.toLocaleString()}</span></div>
    <div class="lv-coin">${ICON.coin}<span>+${CFG.LEVELUP_COINS.toLocaleString()} コイン</span></div>
    <div class="lv-fig"><i class="glow"></i>${figure(S.slots[S.slot].wear, { live: true })}</div>
    <div class="lv-items ${mon ? 'with-mon' : ''}">${mon ? `<div class="lv-mon"><i class="glow"></i><div class="mon-art">${thumb(mon)}</div><p>新しいモンスター</p></div>` : ''}
      ${list.length ? `<p class="lv-cap">購入できるアイテムがふえた!</p><div class="lv-row">${list.map(i => `<div class="lv-card"><div class="art">${thumb(i)}</div><small>${cat(i)}</small><span>${itemName(i)}</span></div>`).join('')}</div>` : ''}</div>
    <button class="lv-close" type="button">とじる</button></div><div class="flash"></div>`;
  box.hidden = false; document.body.classList.add('leveling');
  back = new Layer(box.querySelector('canvas')); back.size();
  const W = back.w, H = back.h, fig = box.querySelector('.lv-fig'), stage = async (c, ms) => { box.classList.add(c); await wait(calm ? Math.min(ms, 300) : ms); };
  // 1. ため: 光がモンスターへ吸い込まれ、だんだん激しく震える
  await wait(60); const [cx, cy] = mid(fig); sfx('charge'); buzz([30, 120, 30, 90, 40, 60, 50, 40, 60, 30, 70, 20, 80, 20, 90]);
  if (!calm) for (let i = 0; i < 170; i++) { const a = rnd(0, 6.283), r = rnd(.5, 1) * Math.max(W, H) * .75, x0 = cx + Math.cos(a) * r, y0 = cy + Math.sin(a) * r; back.add({ x: x0, y: y0, x0, y0, to: [cx, cy], r: a, t: -rnd(0, .95), life: .62, c: pick(COL), k: pick(['c', 's']), s: rnd(4, 11) }); }
  await stage('charge', 1560);
  // 2. 爆発
  sfx('bang'); buzz(260); box.classList.remove('charge'); box.classList.add('bang');
  [['#FFFFFF', 1.3, 0], ['#FFCB1F', 1.05, .08], ['#FF4F6D', .85, .17], ['#45C4F2', .65, .26]].forEach(([c, k, t]) => back.ring(cx, cy, Math.max(W, H) * k, c, t));
  back.burst(cx, cy, 190, 1250, { set: { g: 260, s: 11, life: 1.7 } });
  await wait(260); sfx('fanfare');
  // 3. 文字が1つずつ叩きつけられ、数字が入れ替わる
  box.classList.add('word'); for (let i = 0; i < 3; i++) setTimeout(() => { back.cannon(-10, H * .9, 1); back.cannon(W + 10, H * .9, -1); }, 200 + i * 620);
  await wait(calm ? 200 : 950); box.classList.add('num'); sfx('stamp'); buzz(90); const [nx, ny] = mid(box.querySelector('.lv-num')); back.ring(nx, ny, 260, '#FFFFFF'); back.burst(nx, ny, 60, 620, { cols: ['#FFCB1F', '#FFFFFF'] });
  // もらえるコインがはじけ出る
  await wait(calm ? 100 : 480); box.classList.add('coin'); sfx('buy'); buzz([20, 30, 60]); const [kx, ky] = mid(box.querySelector('.lv-coin')); back.ring(kx, ky, 220, '#FFCB1F');
  for (let i = 0; i < (calm ? 8 : 46); i++) back.add({ x: kx, y: ky, vx: rnd(-520, 520), vy: rnd(-760, -160), g: 1150, k: 'coin', c: '#FFB800', s: rnd(8, 14), sp: rnd(8, 16), life: rnd(1.1, 1.9) });
  // コインの雨と花火は閉じるまで続く
  let alive = true;
  (async () => { while (alive) { if (!document.hidden) { back.firework(rnd(.1, .9) * W, rnd(.08, .5) * H); if (!calm) for (let i = 0; i < 7; i++) back.add({ x: rnd(0, W), y: -20, vy: rnd(120, 260), g: 240, k: pick(['coin', 'paper', 's']), c: pick(COL), s: rnd(6, 11), sp: rnd(5, 12), vr: rnd(-4, 4), life: 3.6, t: -rnd(0, .5) }); } await wait(calm ? 1600 : rnd(330, 620)); } })();
  await wait(calm ? 300 : 1250);
  // 4. 解禁アイテムを1つずつ開く(30レベルごとのモンスターは影から正体が出る)
  box.classList.add('items'); await wait(calm ? 100 : 380);
  if (mon) { const m = box.querySelector('.lv-mon'); m.classList.add('sil'); sfx('roar'); buzz([200, 60, 300]); await wait(calm ? 300 : 1150); m.classList.add('open'); sfx('bang'); const [a, b] = mid(m); back.ring(a, b, 420, '#FFFFFF'); back.ring(a, b, 320, '#FF4F6D', .1); back.burst(a, b, 120, 900); await wait(700); }
  let i = 0; for (const c of box.querySelectorAll('.lv-card')) { c.classList.add('open'); sfx('reveal', i++); buzz(35); const [a, b] = mid(c); setTimeout(() => { back.ring(a, b, 130, pick(COL)); back.burst(a, b, 26, 420); }, 210); await wait(calm ? 120 : 430); }
  box.classList.add('done'); const btn = box.querySelector('.lv-close'); btn.focus({ preventScroll: true });
  await new Promise(r => btn.addEventListener('click', r, { once: true }));
  alive = false; sfx('tap'); box.classList.add('bye'); await wait(320);
  box.hidden = true; box.className = ''; box.innerHTML = ''; document.body.classList.remove('leveling');
}
