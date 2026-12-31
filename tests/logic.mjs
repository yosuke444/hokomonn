// 歩数判定・レベル・購入・ルート計算の検査: node tests/logic.mjs
import assert from 'node:assert/strict';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
const { StepDetector } = await import('../js/steps.js');
const st = await import('../js/state.js');
const { itemsOf, unlocksAt, getItem } = await import('../js/catalog.js');
const { decode6, onRoute, dist } = await import('../js/places.js');

const walk = (hz, sec, amp, noise = .3) => { let n = 0; const d = new StepDetector(k => n += k); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - .5;
  for (let t = 0; t < sec * 1000; t += 16.7) d.feed(9.81 + amp * Math.sin(2 * Math.PI * hz * t / 1000) + amp * .35 * Math.sin(4 * Math.PI * hz * t / 1000 + .6) + rnd() * noise, t); return n; };
for (const [hz, amp] of [[1.6, 2.5], [1.9, 3], [2.2, 4], [2.8, 7]]) { const n = walk(hz, 60, amp), want = hz * 60; console.log(`歩調${hz}/秒 60秒: 検出${n} 正解${want}`); assert(Math.abs(n - want) <= want * .04 + 2); }
assert.equal(walk(0, 60, 0, .5), 0, '静止で数えない'); assert.equal(walk(1.5, 2, 3), 0, '3歩だけの揺れは数えない');

st.load(); assert.equal(st.level(), 1);
let ups = 0; st.on('levelup', () => ups++);
st.addSteps(4999); assert.equal(st.level(), 1); assert.equal(ups, 0);
st.addSteps(1); assert.equal(st.level(), 2); assert.equal(ups, 1); assert.equal(st.S.coins, 7000, '5000歩+レベルアップ2000'); assert.equal(st.S.steps, 5000);
const shop = itemsOf('hat')[0], lock = unlocksAt(3)[0], u2 = unlocksAt(2);
assert.equal(st.statusOf(shop), 'buy'); assert.equal(st.statusOf(lock), 'lock'); u2.forEach(i => assert.equal(st.statusOf(i), 'buy'));
assert.equal(st.wear('hat', shop.id), false); assert(st.buy(shop)); assert.equal(st.S.coins, 4000); st.S.coins = 2999; assert(st.wear('hat', shop.id));
assert.equal(st.buy(u2[0]), false, 'コイン不足'); assert.equal(st.buy(lock), false);
const m30 = unlocksAt(30).find(i => i.cat === 'monster'); assert.equal(st.statusOf(m30), 'lock'); st.S.xp = 29 * 5000; assert.equal(st.statusOf(m30), 'owned');
assert(st.wear('monster', null)); st.setSlot(-1); assert.equal(st.S.slot, 9); st.setSlot(10); assert.equal(st.S.slot, 0);
st.S.day = '2000-01-01'; st.rollDay(); assert.equal(st.S.steps, 0);
{ const c = st.S.coins, l = st.level(); st.addSteps(10000); assert.equal(st.level(), l + 2); assert.equal(st.S.coins, c + 10000 + 4000, '2レベルぶん'); }
st.save(); const xp = st.S.xp; st.load(); assert.equal(st.S.xp, xp); assert.equal(st.statusOf(shop), 'owned');

// ショートカット連携
const { parseHealth } = await import('../js/health.js');
const D = k => { const d = new Date(); d.setDate(d.getDate() - k); return st.today(d); }, enc = s => '#steps=' + encodeURIComponent(s);
assert.equal(parseHealth(''), null); assert.equal(parseHealth('#x'), null);
assert.deepEqual(parseHealth(enc('2026/12/30 0:00\n2026/12/31 0:00;8123\n5,000 歩')).error, undefined);
{ const [y, m, d] = D(0).split('-'), p = parseHealth(enc(`${y}年${+m}月${+d}日 0:00\n${y}/${+m}/${+d} 9:12;120.6\n1,000 count`)); assert.deepEqual(p.days, { [D(0)]: 1120 }); }
assert(parseHealth(enc('2026/12/30;1\n2')).error); assert(parseHealth('#steps=8000').error); assert(parseHealth(enc('Dec 30;1')).error); assert.deepEqual(parseHealth(enc(';')).days, {});
{ st.reset(); st.walk(300); let x = st.S.xp;
  let r = st.importHealth({ [D(1)]: 9000, [D(0)]: 2000 }); assert.deepEqual(r, { first: true, total: 0 }); assert.equal(st.S.xp, x, 'つなぐ前は数えない');
  r = st.importHealth({ [D(1)]: 9000, [D(0)]: 2500 }); assert.equal(r.total, 500); assert.equal(st.S.steps, 800);
  assert.equal(st.importHealth({ [D(0)]: 2500 }).total, 0, '同じ歩数を二度渡さない');
  st.walk(100); assert.equal(st.importHealth({ [D(0)]: 2600 }).total, 0, '画面で数えたぶんと重複しない'); assert.equal(st.importHealth({ [D(0)]: 2700 }).total, 100);
  st.S.linked = D(5); const t = st.S.steps, c = st.S.coins; r = st.importHealth({ [D(3)]: 6000, [D(2)]: 7000, [D(0)]: 2800, [D(6)]: 9999, [D(-1)]: 5000 });
  assert.equal(r.total, 13100); assert.equal(st.S.steps, t + 100, '過去の日は今日の歩数に入れない'); assert.equal(st.S.coins, c + 13100 + 2 * 2000);
  st.save(); st.load(); assert.equal(st.importHealth({ [D(3)]: 6000, [D(2)]: 7000 }).total, 0, '再読み込み後も二度渡さない'); }

assert.deepEqual(decode6('_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI'), [[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
const o = onRoute({ lat: 35, lng: 139.0005 }, [[139, 35], [139.001, 35], [139.001, 35.001]]); assert(o.off < .1); assert(Math.abs(o.left - 156) < 3);
assert(Math.abs(dist({ lat: 35, lng: 139 }, { lat: 35.001, lng: 139 }) - 111.2) < .2);
console.log('OK');
