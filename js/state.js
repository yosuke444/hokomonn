// セーブデータと、歩数→XP・コイン・レベルの計算
import { CFG } from './config.js';
import { CATS, getItem, itemsOf } from './catalog.js';

export const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
const KEY = DEBUG ? 'hokomon-debug-v1' : 'hokomon-v1'; // 確認用モードは本番のセーブを触らない
const bus = new EventTarget();
export const on = (t, f) => bus.addEventListener(t, e => f(e.detail));
export const emit = (t, d) => bus.dispatchEvent(new CustomEvent(t, { detail: d }));

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const emptyWear = () => Object.fromEntries(CATS.map(c => [c.id, null]));
function fresh() {
  const slots = Array.from({ length: CFG.SLOTS }, (_, i) => ({ name: '', wear: emptyWear() }));
  // 【仮】最初の3スロットは初期モンスター3匹が初期の服・ズボン・靴を着た状態、4〜10は空
  for (let i = 0; i < 3; i++) for (const c of ['monster', 'cloth', 'pants', 'shoes']) slots[i].wear[c] = itemsOf(c)[i].id;
  return { v: 1, home: null, xp: 0, coins: 0, day: today(), steps: 0, bought: [], slots, slot: 0, dest: null, shownLevel: 1 };
}
export let S = fresh();
let bought = new Set(), timer = 0, broken = false;

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { broken = true; }
  if (raw) {
    try {
      const d = JSON.parse(raw), f = fresh();
      S = { ...f, ...d, slots: f.slots.map((s, i) => ({ name: d.slots?.[i]?.name ?? s.name, wear: { ...s.wear, ...d.slots?.[i]?.wear } })) };
    } catch { try { localStorage.setItem(KEY + '-broken', raw); } catch {} } // 読めないデータは消さずに退避
  }
  bought = new Set(S.bought);
  rollDay();
  return !broken;
}
export function save() {
  clearTimeout(timer); timer = 0;
  S.bought = [...bought];
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { if (!broken) { broken = true; emit('savefail'); } }
}
export const saveSoon = () => { timer ||= setTimeout(save, 800); };
export function reset() { S = fresh(); bought = new Set(); save(); }

export const levelOf = xp => Math.floor(xp / (CFG.STEPS_PER_LEVEL * CFG.XP_PER_STEP)) + 1;
export const level = () => levelOf(S.xp);
export function progress() { const need = CFG.STEPS_PER_LEVEL * CFG.XP_PER_STEP, cur = S.xp % need; return { cur, need, rate: cur / need }; }

export function rollDay() { const d = today(); if (S.day !== d) { S.day = d; S.steps = 0; emit('change'); } }

export function addSteps(n) {
  rollDay();
  const before = level();
  S.steps += n; S.xp += n * CFG.XP_PER_STEP; S.coins += n * CFG.COIN_PER_STEP;
  S.coins += (level() - before) * CFG.LEVELUP_COINS; // 演出の途中で閉じても失わないよう、到達した瞬間に渡す
  emit('steps', n); emit('change'); saveSoon();
  if (level() > S.shownLevel) emit('levelup');
}

// owned=持っている / buy=買える / lock=レベル不足
export function statusOf(it) {
  if (it.kind === 'initial' || bought.has(it.id)) return 'owned';
  if (it.level > level()) return 'lock';
  return it.price === 0 ? 'owned' : 'buy'; // モンスターは無料なので、レベルに届いた時点で使える
}
export function buy(it) {
  if (statusOf(it) !== 'buy' || S.coins < it.price) return false;
  S.coins -= it.price; bought.add(it.id); save(); emit('change'); return true;
}
export const slot = () => S.slots[S.slot];
export function wear(cat, id) {
  if (id && (getItem(id)?.cat !== cat || statusOf(getItem(id)) !== 'owned')) return false;
  slot().wear[cat] = id; saveSoon(); emit('outfit'); return true;
}
export function setSlot(i) { S.slot = (i + CFG.SLOTS) % CFG.SLOTS; saveSoon(); emit('outfit'); }
