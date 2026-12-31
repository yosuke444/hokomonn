// 層を正しい前後関係で重ねて、1体の絵 / アイテム単体の絵にする
import { getItem } from './catalog.js';
import { monsterLayers } from './art-monster.js';
import { itemLayers } from './art-items.js';
import { E } from './art-base.js';

const VIEW = { monster: '20 -30 360 500', hat: '40 -56 320 216', hair: '50 -30 300 300', cloth: '56 198 288 240', clothAcc: '40 196 320 250', pants: '88 328 224 126', pantsAcc: '100 322 260 130', shoes: '90 356 220 116', aura: '-10 -60 420 536' };
// 小物は小さすぎて見えないので、形ごとに寄る [中心x, 中心y, 幅]
const NEAR = {
  hair: [[270,118,150],[266,124,120],[200,170,240],[200,140,300],[200,70,260],[200,100,250],[200,228,270],[200,166,240],[200,120,230],[200,206,240],[200,128,240],[200,150,330],[282,120,140],[200,212,210],[230,100,250],[200,108,280]],
  clothAcc: [[200,296,150],[200,263,130],[200,310,170],[206,302,190],[200,336,310],[177,292,130],[200,254,390],[206,294,130],[216,312,210],[200,296,230],[211,312,190],[200,264,190],[200,268,250],[200,310,140],[200,288,190],[200,284,150]],
  pantsAcc: [[200,364,160],[234,394,130],[216,384,190],[200,398,160],[176,384,150],[180,376,160],[200,370,170],[200,368,160],[200,392,170],[200,370,170],[214,382,170],[232,392,90],[200,424,170],[250,388,110],[190,390,160],[246,366,240]],
};
const viewOf = it => { const v = NEAR[it.cat]?.[it.look?.base]; return v ? `${v[0] - v[2] / 2} ${v[1] - v[2] / 2} ${v[2]} ${v[2]}` : VIEW[it.cat]; };
const FULL = '-10 -70 420 550';

// outfit = { monster, hat, hair, cloth, ... } (値はID または null)
export function figure(outfit, { live = false, cls = '', shadow = true } = {}) {
  const m = outfit.monster && getItem(outfit.monster), L = m ? monsterLayers(m.idx) : {};
  const o = {}; for (const k of ['hat', 'hair', 'cloth', 'clothAcc', 'pants', 'pantsAcc', 'shoes', 'aura']) { const it = outfit[k] && getItem(outfit[k]); o[k] = it ? itemLayers(it) : {}; }
  const g = (k, p) => o[k][p] || '', b = k => L[k] || '';
  // 服のすそはズボンの上に重ねる
  const s = g('aura', 'back')
    + `<g class="bob">`
    + b('back') + g('hair', 'back') + g('clothAcc', 'back') + g('pantsAcc', 'back') + g('cloth', 'back')
    + b('legs') + b('body') + g('shoes', 'main') + g('pants', 'main') + g('cloth', 'main') + g('pantsAcc', 'front')
    + b('arms') + g('cloth', 'sleeve') + g('clothAcc', 'front')
    + `<g class="hd">` + b('ears') + b('head') + b('face') + g('hair', 'main') + g('hat', 'main') + `</g></g>`
    + g('aura', 'front');
  return `<svg class="fig ${live ? 'live' : ''} ${cls}" viewBox="${FULL}" aria-hidden="true">${shadow ? E(200, 458, 92, 13, '#1c0a4a', 'opacity=".2"') : ''}${s}</svg>`;
}
export function thumb(it) {
  if (it.cat === 'monster') { const L = monsterLayers(it.idx); return `<svg viewBox="${VIEW.monster}" aria-hidden="true">${L.back + L.legs + L.body + L.arms + L.ears + L.head + L.face}</svg>`; }
  const l = itemLayers(it);
  return `<svg viewBox="${viewOf(it)}" aria-hidden="true">${(l.back || '') + (l.main || '') + (l.sleeve || '') + (l.front || '')}</svg>`;
}
