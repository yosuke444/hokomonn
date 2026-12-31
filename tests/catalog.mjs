// 企画書のボリュームと「デザインが被らない」条件の検査: node tests/catalog.mjs
import assert from 'node:assert/strict';
import { CFG } from '../js/config.js';
import { CATS, ITEM_CATS, COLORS, BASES, PATTERNS, MOTIFS, N_DESIGN, itemsOf, unlocksAt } from '../js/catalog.js';
import { monsterLook } from '../js/art-monster.js';

assert.equal(CATS.length, 9);
assert.equal(PATTERNS.length, 24); assert.equal(MOTIFS.length, 24);
for (const c of ITEM_CATS) assert.equal(new Set(BASES[c]).size, 16, c);
for (let lv = 2; lv <= 10000; lv++) {
  const u = unlocksAt(lv);
  assert.equal(u.filter(i => i.cat !== 'monster').length, 3, 'Lv' + lv);
  assert.equal(u.filter(i => i.cat === 'monster').length, lv % 30 ? 0 : 1);
}
let same = 0;
for (let lv = 2; lv <= 10000; lv++) if (new Set(unlocksAt(lv).filter(i => i.look).map(i => i.look.color)).size === 1) same++;
assert.equal(same, 0, '同じレベルの3点が全部同じ色');
assert.equal(unlocksAt(10001).length, 0);
let minGap = Infinity, total = 0;
for (const c of ITEM_CATS) {
  const l = itemsOf(c); total += l.length;
  assert.equal(l.filter(i => i.kind === 'initial').length, CFG.INITIAL_OWNED[c] || 0);
  assert.equal(l.filter(i => i.kind === 'shop').length, 4);
  const seen = new Set(), last = new Map();
  for (const it of l) {
    const k = `${it.look.base}/${it.look.deco}`, full = k + '/' + it.look.color;
    assert(!seen.has(full), `重複 ${c} ${full}`); seen.add(full);
    if (last.has(k)) minGap = Math.min(minGap, it.level - last.get(k));
    last.set(k, it.level);
  }
  assert.equal(last.size, N_DESIGN);
}
const ms = itemsOf('monster'), sig = new Set(ms.map(m => { const k = monsterLook(m.idx); return k.head + '/' + k.ear; }));
assert.equal(sig.size, ms.length, 'モンスターの形が重複');

// CIEDE2000
const lab = h => { let [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92);
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const de = (p, q) => { const [L1, a1, b1] = lab(p), [L2, a2, b2] = lab(q), R = Math.PI / 180;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = .5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const A1 = a1 * (1 + G), A2 = a2 * (1 + G), C1 = Math.hypot(A1, b1), C2 = Math.hypot(A2, b2);
  const h = (b, a) => (Math.atan2(b, a) / R + 360) % 360, h1 = h(b1, A1), h2 = h(b2, A2);
  let dh = h2 - h1; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * R), Lm = (L1 + L2) / 2, C = (C1 + C2) / 2;
  let H = (h1 + h2) / 2; if (Math.abs(h1 - h2) > 180) H += H < 180 ? 180 : -180;
  const T = 1 - .17 * Math.cos((H - 30) * R) + .24 * Math.cos(2 * H * R) + .32 * Math.cos((3 * H + 6) * R) - .2 * Math.cos((4 * H - 63) * R);
  const SL = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + .045 * C, SH = 1 + .015 * C * T;
  const RT = -2 * Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * R);
  const l = (L2 - L1) / SL, c = (C2 - C1) / SC, k = dH / SH; return Math.sqrt(l * l + c * c + k * k + RT * c * k); };
let min = [Infinity];
for (let i = 0; i < COLORS.length; i++) for (let j = i + 1; j < COLORS.length; j++) { const d = de(COLORS[i].m, COLORS[j].m); if (d < min[0]) min = [d, COLORS[i].name, COLORS[j].name]; }
assert(min[0] > 20, '似た色 ' + min);
console.log(`OK アイテム${total}点 / モンスター${ms.length}匹 / 同デザイン色ちがいの最短間隔 ${minGap}レベル / 最も近い2色 ${min[1]}・${min[2]} 色差${min[0].toFixed(1)}`);
