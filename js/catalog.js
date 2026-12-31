// アイテムとモンスターの一覧を「規則」で作る。並びはセーブデータのIDに使うので、公開後は変えないこと。
import { CFG } from './config.js';

export const CATS = [
  { id: 'monster', name: 'モンスター' },
  { id: 'hat', name: '帽子' },
  { id: 'hair', name: '頭飾り' },
  { id: 'cloth', name: '服' },
  { id: 'clothAcc', name: '服飾り' },
  { id: 'pants', name: 'ズボン' },
  { id: 'pantsAcc', name: 'ズボン飾り' },
  { id: 'shoes', name: '靴' },
  { id: 'aura', name: '覇気' },
];
export const ITEM_CATS = CATS.slice(1).map(c => c.id);

// 【仮】色は、互いに似ていない10色だけ(tests/catalog.mjs が色差を検査する)
// m=主色 a=差し色 t=小物の色
export const COLORS = [
  { id: 'red',    name: 'あか',   m: '#E5323B', a: '#FFE9C7', t: '#FFC42E' },
  { id: 'cyan',   name: 'みずいろ', m: '#45C4F2', a: '#FFFFFF', t: '#FF6B8B' },
  { id: 'yellow', name: 'きいろ',  m: '#FFCB1F', a: '#E5323B', t: '#3A2A7A' },
  { id: 'navy',   name: 'こん',   m: '#26347F', a: '#FFCB1F', t: '#F5F2FA' },
  { id: 'pink',   name: 'ピンク',  m: '#FF9CC8', a: '#FFFFFF', t: '#8D45CF' },
  { id: 'green',  name: 'みどり',  m: '#1F9E5C', a: '#FFE36B', t: '#F7F3E8' },
  { id: 'white',  name: 'しろ',   m: '#F7F5FB', a: '#4B7BE8', t: '#FF6B8B' },
  { id: 'purple', name: 'むらさき', m: '#8D45CF', a: '#8FF0D2', t: '#FFCB1F' },
  { id: 'brown',  name: 'ちゃいろ', m: '#8B5534', a: '#FFD9A0', t: '#45C4F2' },
  { id: 'black',  name: 'くろ',   m: '#2C2A33', a: '#FF4F6D', t: '#C9C6D6' },
];

// 【仮】形
export const BASES = {
  hat: ['キャップ','ニット帽','シルクハット','魔女帽','麦わら帽','ベレー帽','王冠','パーティー帽','ツノかぶと','コック帽','バケットハット','カウボーイハット','ナイトキャップ','騎士のかぶと','海賊帽','キノコ帽'],
  hair: ['リボン','ヘアピン','めがね','ヘッドホン','触角カチューシャ','花輪','イヤリング','眼帯','ひたい飾り','ほっぺペイント','ゴーグル','後光','かんざし','マスク','お面','ポンポン'],
  cloth: ['Tシャツ','パーカー','ジャケット','着物','ワンピース','よろい','セーター','コート','タンクトップ','セーラー','ベスト','ポンチョ','軍服','ダウン','スタジャン','ローブ'],
  clothAcc: ['ペンダント','ちょうネクタイ','ネクタイ','マフラー','マント','メダル','つばさ','バッジ','ショルダーバッグ','リュック','たすき','ひだえり','肩あて','胸リボン','レイ','よだれかけ'],
  pants: ['ハーフパンツ','長ズボン','ワイドパンツ','ミニスカート','はかま','サルエル','ベルボトム','カーゴ','レギンス','チュチュ','ロールアップ','プリーツスカート','ロングスカート','かぼちゃパンツ','よろいばき','花びらスカート'],
  pantsAcc: ['ベルト','ウォレットチェーン','腰リボン','ひざあて','腰チャーム','ポーチ','チャンピオンベルト','ダブルベルト','前だれ','フリル','ホルスター','ガーター','すそ飾り','キーホルダー','腰ひも','しっぽ飾り'],
  shoes: ['スニーカー','ブーツ','ロングブーツ','長ぐつ','ローファー','げた','サンダル','ヒール','ローラースケート','スリッパ','鉄ぐつ','とんがりぐつ','バレエシューズ','ハイカット','サボ','つばさぐつ'],
  aura: ['炎','軌道','きらめき','後光線','泡','いなずま','けむり','うず','花ふぶき','光輪','光柱','大波','残像','王気','破片','星座'],
};
// 【仮】模様(服・ズボン・帽子・靴)
export const PATTERNS = ['無地','よこじま','たてじま','ななめじま','水玉','チェック','ひし形','ギザギザ','切り替え','うろこ','星','ハート','月','花','ドクロ','いなずま','しずく','葉っぱ','宝石','肉球','音符','炎','雪','ちょうちょ'];
// 【仮】モチーフ(飾りと覇気)
export const MOTIFS = ['star','heart','moon','flower','skull','bolt','drop','leaf','crown','gem','paw','note','fish','flame','snow','key','bell','candy','cat','bone','clover','butterfly','mushroom','planet'];
export const MOTIF_NAMES = ['星','ハート','月','花','ドクロ','いなずま','しずく','葉っぱ','王冠','宝石','肉球','音符','さかな','炎','雪','かぎ','鈴','キャンディ','ねこ','ほね','クローバー','ちょうちょ','キノコ','わくせい'];
const USES_PATTERN = new Set(['hat', 'cloth', 'pants', 'shoes']);
export const N_BASE = 16, N_DECO = 24, N_DESIGN = N_BASE * N_DECO;

const SHIFT = { cloth: 0, pants: 1, shoes: 2, hat: 3, hair: 4, clothAcc: 5, pantsAcc: 6, aura: 7 };
// カテゴリー内の通し番号 → 見た目。
// 384デザインを一巡してから次の色へ進むので、同じデザインの色ちがいは必ず遠く離れる。
export function lookOf(cat, idx) {
  const design = idx % N_DESIGN, lap = Math.floor(idx / N_DESIGN);
  const row = Math.floor(design / N_BASE);
  // 段ごとに形の並びをずらす(同じ順番の繰り返しに見せない)
  const base = (design % N_BASE * 5 + row * 3) % N_BASE;
  const c = SHIFT[cat]; // カテゴリーごとにずらし、同じレベルの3点が同じ色・同じ柄に揃うのを防ぐ
  const deco = (row + base * 7 + c * 5) % N_DECO;
  const color = (idx * 3 + lap * 7 + row + c * 3) % COLORS.length;
  return { base, deco, color };
}

// ---- 解禁表 ----
const itemById = new Map();
const byCat = Object.fromEntries(CATS.map(c => [c.id, []]));
const byLevel = new Map();
function add(cat, level, kind) {
  const list = byCat[cat], idx = list.length;
  const it = { id: `${cat}-${idx}`, cat, idx, level, kind, price: cat === 'monster' ? CFG.MONSTER_PRICE : CFG.ITEM_PRICE };
  if (cat !== 'monster') it.look = lookOf(cat, idx);
  list.push(it); itemById.set(it.id, it);
  if (kind === 'unlock') { if (!byLevel.has(level)) byLevel.set(level, []); byLevel.get(level).push(it); }
}
for (let i = 0; i < CFG.INITIAL_MONSTERS; i++) add('monster', 1, 'initial');
for (const c of ITEM_CATS) {
  for (let i = 0; i < (CFG.INITIAL_OWNED[c] || 0); i++) add(c, 1, 'initial');
  for (let i = 0; i < CFG.INITIAL_SHOP; i++) add(c, 1, 'shop');
}
let turn = 0;
for (let lv = 2; lv <= CFG.MAX_CONTENT_LEVEL; lv++) {
  for (let k = 0; k < CFG.ITEMS_PER_LEVEL; k++) add(ITEM_CATS[turn++ * 3 % ITEM_CATS.length], lv, 'unlock');
  if (lv % CFG.MONSTER_EVERY === 0) add('monster', lv, 'unlock');
}
export const itemsOf = cat => byCat[cat];
export const getItem = id => itemById.get(id) || null;
export const unlocksAt = lv => byLevel.get(lv) || [];

export function itemName(it) {
  if (it.cat === 'monster') return `モンスター No.${it.idx + 1}`;
  const { base, deco, color } = it.look;
  const b = BASES[it.cat][base], c = COLORS[color].name;
  if (USES_PATTERN.has(it.cat)) return deco === 0 ? `${c}の${b}` : `${c}の${PATTERNS[deco]}${deco >= 10 ? '柄' : ''}の${b}`;
  return `${c}の${MOTIF_NAMES[deco]}の${b}`;
}
