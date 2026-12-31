// 施設の検索(OpenStreetMap)と徒歩ルート
import { CFG } from './config.js';

export function dist(a, b) {
  const R = 6371008.8, r = Math.PI / 180, dy = (b.lat - a.lat) * r, dx = (b.lng - a.lng) * r;
  const h = Math.sin(dy / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dx / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const fmtDist = m => m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`;

// 施設の種類: [呼び名, OSMのタグ, 検索で同じ意味に扱う単語]
const GENRES = [
  ['コンビニ', 'shop=convenience', 'コンビニエンスストア'], ['スーパー', 'shop=supermarket', 'スーパーマーケット'], ['カフェ', 'amenity=cafe', '喫茶店 コーヒー'],
  ['レストラン', 'amenity=restaurant', '飲食店 ごはん 食事'], ['ファストフード', 'amenity=fast_food', 'ハンバーガー'], ['居酒屋', 'amenity=pub', ''], ['バー', 'amenity=bar', ''],
  ['駅', 'railway=station', '電車'], ['公園', 'leisure=park', ''], ['トイレ', 'amenity=toilets', 'お手洗い'], ['薬局', 'amenity=pharmacy', 'くすり'], ['ドラッグストア', 'shop=chemist', ''],
  ['病院', 'amenity=hospital', ''], ['クリニック', 'amenity=clinic', '医院'], ['歯医者', 'amenity=dentist', '歯科'], ['銀行', 'amenity=bank', ''], ['ATM', 'amenity=atm', ''],
  ['郵便局', 'amenity=post_office', ''], ['図書館', 'amenity=library', ''], ['学校', 'amenity=school', ''], ['神社・お寺', 'amenity=place_of_worship', '神社 お寺 寺 教会'],
  ['ホテル', 'tourism=hotel', '旅館'], ['美術館・博物館', 'tourism=museum', '美術館 博物館'], ['観光名所', 'tourism=attraction', '観光'], ['展望台', 'tourism=viewpoint', ''],
  ['映画館', 'amenity=cinema', '映画'], ['パン屋', 'shop=bakery', 'パン'], ['本屋', 'shop=books', '書店'], ['服屋', 'shop=clothes', '洋服'], ['花屋', 'shop=florist', ''], ['美容院', 'shop=hairdresser', '床屋 美容室'],
  ['ショッピングモール', 'shop=mall', 'モール'], ['100円ショップ', 'shop=variety_store', '100均'], ['ガソリンスタンド', 'amenity=fuel', ''], ['駐車場', 'amenity=parking', ''], ['ジム', 'leisure=fitness_centre', ''],
  ['交番・警察', 'amenity=police', '交番 警察'], ['役所', 'amenity=townhall', '市役所 区役所 役場'], ['銭湯・温泉', 'amenity=public_bath', '銭湯 温泉'], ['カラオケ', 'amenity=karaoke_box', ''], ['遊び場', 'leisure=playground', ''],
];
const TAG2NAME = new Map(GENRES.map(g => [g[1], g[0]]));
export function genreOf(t = {}) {
  for (const k of ['railway', 'amenity', 'shop', 'leisure', 'tourism']) { const n = t[k] && TAG2NAME.get(`${k}=${t[k]}`); if (n) return n; }
  return t.shop ? 'お店' : t.tourism ? '観光' : t.leisure ? 'レジャー' : t.historic ? '史跡' : '施設';
}
const genresForWord = w => GENRES.filter(([n, , s]) => n.split('・').includes(w) || n === w || s.split(' ').includes(w));
// 地図データの施設は種類が値だけ(cafe など)で入っている
const VALUE2NAME = new Map(GENRES.map(g => [g[1].split('=')[1], g[0]]));
export const genreOfValue = (...v) => v.map(x => VALUE2NAME.get(x)).find(Boolean) || '施設';

async function getJSON(url, ms, opt = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { ...opt, signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
async function overpass(q) {
  let err;
  for (const u of OVERPASS) { try { return (await getJSON(u, 16000, { method: 'POST', body: new URLSearchParams({ data: q }) })).elements || []; } catch (e) { err = e; } }
  throw err;
}
function tidy(list, me) {
  const seen = new Set();
  return list.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng)).map(p => ({ ...p, d: dist(me, p) })).sort((a, b) => a.d - b.d)
    .filter(p => { const k = p.name + '|' + p.lat.toFixed(3) + p.lng.toFixed(3); return !seen.has(k) && seen.add(k); }).slice(0, CFG.SEARCH_LIMIT);
}
const fromOSM = e => ({ name: e.tags?.['name:ja'] || e.tags?.name || e.tags?.brand || genreOf(e.tags), genre: genreOf(e.tags), lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon });

// local = いま読み込み済みの地図に載っている施設。十分あれば通信せずに済ませる
export async function nearby(me, local) {
  const here = tidy(local.filter(p => dist(me, p) < CFG.SEARCH_RADIUS_M * 3), me);
  if (here.length >= CFG.LOCAL_ENOUGH) return here;
  let list = [];
  try {
  // 近い輪から探し、少なければ広げる
  for (const r of [CFG.SEARCH_RADIUS_M / 3 | 0, CFG.SEARCH_RADIUS_M, CFG.SEARCH_RADIUS_M * 3]) {
    const a = `(around:${r},${me.lat},${me.lng})`;
    list = await overpass(`[out:json][timeout:15];(nwr${a}[name][shop];nwr${a}[name][amenity];nwr${a}[name][leisure];nwr${a}[name][tourism];nwr${a}[name][historic];node${a}[name][railway=station];);out tags center 400;`);
    if (list.length >= CFG.LOCAL_ENOUGH) break;
  }
  } catch (e) { if (!here.length) throw e; }
  return tidy([...here, ...list.map(fromOSM)], me);
}
export async function searchWord(word, center, me, local) {
  const genres = genresForWord(word), names = new Set(genres.map(g => g[0])), lw = word.toLowerCase();
  const here = local.filter(p => names.has(p.genre) || p.name.toLowerCase().includes(lw));
  const a = `(around:${CFG.SEARCH_WORD_RADIUS_M},${center.lat},${center.lng})`;
  const re = word.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, ' ');
  let list = [], failed = null;
  try {
    const tags = genres.map(([, t]) => { const [k, v] = t.split('='); return `nwr${a}[${k}=${v}];`; }).join('');
    const named = ['shop', 'amenity', 'leisure', 'tourism', 'historic', 'railway', 'office', 'building'].map(k => `nwr${a}[${k}][name~"${re}",i];`).join('');
    list = (await overpass(`[out:json][timeout:15];(${tags}${named});out tags center 400;`)).map(fromOSM);
  } catch (e) { failed = e; }
  if (list.length) return tidy([...here, ...list], me);
  // 住所・地名など、上で見つからないものは地名検索へ
  const dy = CFG.SEARCH_WORD_RADIUS_M / 111000, dx = dy / Math.cos(center.lat * Math.PI / 180);
  try {
    const r = await getJSON('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q: word, format: 'jsonv2', limit: 40, bounded: 1, 'accept-language': 'ja', viewbox: [center.lng - dx, center.lat + dy, center.lng + dx, center.lat - dy].join(',') }), 12000);
    return tidy([...here, ...r.map(p => ({ name: p.name || p.display_name.split(',')[0], genre: genreOf({ [p.category]: p.type }), lat: +p.lat, lng: +p.lon }))], me);
  } catch (e) { if (here.length) return tidy(here, me); throw failed || e; }
}

export function decode6(str) {
  const out = []; let i = 0, la = 0, lo = 0;
  const next = () => { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < str.length) { la += next(); lo += next(); out.push([lo / 1e6, la / 1e6]); }
  return out;
}
// 徒歩ルート。{ line:[[lng,lat]...], meters, seconds }
export async function route(a, b) {
  try {
    const r = await getJSON(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`, 12000);
    const x = r.routes?.[0]; if (!x) throw new Error('no route');
    return { line: x.geometry.coordinates, meters: x.distance, seconds: x.duration };
  } catch {
    const q = { locations: [{ lat: a.lat, lon: a.lng }, { lat: b.lat, lon: b.lng }], costing: 'pedestrian', units: 'kilometers' };
    const r = await getJSON('https://valhalla1.openstreetmap.de/route?json=' + encodeURIComponent(JSON.stringify(q)), 12000);
    return { line: r.trip.legs.flatMap(l => decode6(l.shape)), meters: r.trip.summary.length * 1000, seconds: r.trip.summary.time };
  }
}
// 点からルートまでの最短距離(m)と、残りの道のり(m)
export function onRoute(p, line) {
  const kx = 111320 * Math.cos(p.lat * Math.PI / 180), ky = 110574; let best = Infinity, at = 0, frac = 0; const len = [];
  for (let i = 0; i < line.length - 1; i++) {
    const x1 = (line[i][0] - p.lng) * kx, y1 = (line[i][1] - p.lat) * ky, x2 = (line[i + 1][0] - p.lng) * kx, y2 = (line[i + 1][1] - p.lat) * ky;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), t = L ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / (L * L))) : 0, d = Math.hypot(x1 + dx * t, y1 + dy * t);
    len.push(L); if (d < best) { best = d; at = i; frac = t; }
  }
  return { off: best, left: (len[at] || 0) * (1 - frac) + len.slice(at + 1).reduce((s, v) => s + v, 0) };
}
