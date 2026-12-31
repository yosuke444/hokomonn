// 絵の部品。輪郭線(stroke)は一切使わず、塗りの面だけで描く。
let uid = 0;
export const nid = p => p + (++uid).toString(36);
const n = v => Math.round(v * 10) / 10;

export const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
export const G = (s, t = '', x = '') => `<g${t ? ` transform="${t}"` : ''} ${x}>${s}</g>`;
export const mirror = s => s + `<g transform="translate(400 0) scale(-1 1)">${s}</g>`;
export const ell = (x, y, rx, ry = rx) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
export const E = (x, y, rx, ry, fill, x2 = '') => P(ell(x, y, rx, ry), fill, x2);
export const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(h - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(2 * r - w)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(2 * r - h)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}Z`; };
export const R = (x, y, w, h, r, fill, x2 = '') => P(rr(x, y, w, h, r), fill, x2);
// 角の丸い多角形
export function poly(pts, r = 8) {
  const L = pts.length; let d = '';
  for (let i = 0; i < L; i++) {
    const [px, py] = pts[(i + L - 1) % L], [x, y, rr2] = pts[i], [qx, qy] = pts[(i + 1) % L];
    const a = Math.hypot(px - x, py - y) || 1, b = Math.hypot(qx - x, qy - y) || 1, k = Math.min(rr2 ?? r, a / 2, b / 2);
    d += `${i ? 'L' : 'M'}${n(x + (px - x) / a * k)} ${n(y + (py - y) / a * k)}Q${n(x)} ${n(y)} ${n(x + (qx - x) / b * k)} ${n(y + (qy - y) / b * k)}`;
  }
  return d + 'Z';
}
// 両端の太さが違うカプセル(腕・脚など)
export function cap(x1, y1, r1, x2, y2, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1), D = Math.hypot(x2 - x1, y2 - y1), b = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / D)));
  const p = (x, y, r, t) => `${n(x + r * Math.cos(t))} ${n(y + r * Math.sin(t))}`;
  return `M${p(x1, y1, r1, a + b)}A${r1} ${r1} 0 1 1 ${p(x1, y1, r1, a - b)}L${p(x2, y2, r2, a - b)}A${r2} ${r2} 0 0 1 ${p(x2, y2, r2, a + b)}Z`;
}
// 花・雲のような「こぶ」のある輪
export function lobes(x, y, r, k, bump, rot = 0) {
  let d = '';
  const c = (i) => { const t = rot + i / k * Math.PI * 2; return [n(x + r * Math.cos(t)), n(y + r * Math.sin(t))]; };
  const rad = n(2 * r * Math.sin(Math.PI / k) / 2 * bump);
  for (let i = 0; i <= k; i++) { const [a, b] = c(i); d += i ? `A${rad} ${rad} 0 0 1 ${a} ${b}` : `M${a} ${b}`; }
  return d + 'Z';
}
export function burst(x, y, k, r1, r2, rot = -Math.PI / 2, round = 0) {
  const pts = []; for (let i = 0; i < k * 2; i++) { const t = rot + i * Math.PI / k, r = i % 2 ? r2 : r1; pts.push([x + r * Math.cos(t), y + r * Math.sin(t)]); }
  return poly(pts, round);
}

// 色の計算
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const dark = (c, t = .25) => mix(c, '#1c0a4a', t);
export const light = (c, t = .35) => mix(c, '#ffffff', t);
export const lum = h => { const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 255000; };

// 面に模様・影・光をのせる。影は「少しずらした同じ形」を抜いた三日月なので線にならない。
export function S(d, fill, o = {}) {
  const id = nid('c'), { inner = '', dx = -9, dy = -8, k = .17, hi } = o;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${fill}"/>${inner}`
    + `<path transform="translate(${dx} ${dy})" d="M-600-600H1200V1200H-600Z${d}" fill-rule="evenodd" fill="#1c0a4a" opacity="${k}"/>`
    + (hi ? `<ellipse cx="${hi[0]}" cy="${hi[1]}" rx="${hi[2]}" ry="${hi[3]}" fill="#fff" opacity="${hi[4] ?? .28}" transform="rotate(${hi[5] ?? -20} ${hi[0]} ${hi[1]})"/>` : '') + '</g>';
}

// モチーフ: -50〜50 の箱に収まる塗り図形。[主の形, 差し色の形]
const M = {
  star: [burst(0, 3, 5, 50, 25, -Math.PI / 2, 7)],
  heart: ['M0 44C-60 4-50-40-24-40C-10-40-2-31 0-22C2-31 10-40 24-40C50-40 60 4 0 44Z'],
  moon: ['M14-48A48 48 0 1 0 46 22A40 40 0 0 1 14-48Z'],
  flower: [lobes(0, 0, 32, 5, 1.12, -Math.PI / 2), ell(0, 0, 14)],
  skull: ['M0-46C-30-46-46-26-46-2C-46 14-38 22-28 26V38Q-28 46-20 46H20Q28 46 28 38V26C38 22 46 14 46-2C46-26 30-46 0-46Z', ell(-18, 0, 12, 14) + ell(18, 0, 12, 14) + 'M0 14L8 27H-8ZM-9 34H-3V46H-9ZM3 34H9V46H3Z'],
  bolt: [poly([[12, -50], [-34, 8], [-5, 8], [-14, 50], [34, -12], [5, -12]], 4)],
  drop: ['M0-50C10-28 36-6 36 16A36 34 0 0 1-36 16C-36-6-10-28 0-50Z', 'M-20 14A20 20 0 0 0 0 36A28 28 0 0 1-20 14Z'],
  leaf: ['M-40 42C-52-14-10-50 44-44C50 10 14 50-26 34L-34 48Z', 'M-34 40C-14 10 6-10 30-30C10-4-8 18-26 38Z'],
  crown: [poly([[-46, -26], [-22, -4], [0, -42], [22, -4], [46, -26], [38, 34], [-38, 34]], 5), ell(0, 16, 9) + ell(-22, 18, 6) + ell(22, 18, 6)],
  gem: [poly([[-28, -36], [28, -36], [48, -8], [0, 46], [-48, -8]], 5), 'M-14-36L0-8L-46-8L-28-36ZM0-8L18-8L0 42Z'],
  paw: ['M0-4C22-4 36 18 32 32C28 46 12 38 0 38C-12 38-28 46-32 32C-36 18-22-4 0-4Z' + ell(-37, -8, 11, 14) + ell(37, -8, 11, 14) + ell(-15, -30, 12, 16) + ell(15, -30, 12, 16)],
  note: ['M-14-44L40-50V22A17 14 0 1 1 26 9V-22L0-18V34A17 14 0 1 1-14 21Z'],
  fish: ['M-48 0C-30-32 8-34 26-6L48-26Q42 0 48 26L26 6C8 34-30 32-48 0Z', ell(-24, -6, 6)],
  flame: ['M4-50C10-26 38-12 36 16C34 38 18 48 0 48C-22 48-38 34-36 12C-35-2-26-10-22-24C-12-18-10-8-10-2C2-14 6-30 4-50Z', 'M4-6C6 8 18 14 17 28C16 40 8 46 0 46C-12 46-18 38-17 28C-16 18 2 12 4-6Z'],
  snow: [Array.from({ length: 6 }, (_, i) => { const t = i * Math.PI / 3, c = Math.cos(t), s = Math.sin(t), p = (x, y) => [x * c - y * s, x * s + y * c]; return poly([p(0, -6), p(26, -5), p(36, -16), p(41, -11), p(35, -3), p(50, 0), p(35, 3), p(41, 11), p(36, 16), p(26, 5), p(0, 6)], 1); }).join('')],
  key: ['M-22-46A26 26 0 0 0-10 3V46L4 50L10 40L4 32L12 26L4 18V3A26 26 0 0 0-22-46Z', ell(-6, -24, 9)],
  bell: ['M0-48A9 9 0 0 1 8-36C28-32 34-12 34 6Q36 22 46 30H-46Q-36 22-34 6C-34-12-28-32-8-36A9 9 0 0 1 0-48Z', 'M-14 34A14 14 0 0 0 14 34Z'],
  candy: [ell(0, 0, 27) + 'M-22-8L-48-24Q-42 0-48 24L-22 8ZM22-8L48-24Q42 0 48 24L22 8Z', 'M-6-26A27 27 0 0 1 12-24C2-8 2 8 10 25A27 27 0 0 1-8 26C-14 8-14-8-6-26Z'],
  cat: ['M-40-44L-16-28Q0-32 16-28L40-44Q48-14 42 6C38 30 20 42 0 42C-20 42-38 30-42 6Q-48-14-40-44Z', ell(-18, 2, 6, 9) + ell(18, 2, 6, 9) + 'M-6 16H6L0 23Z'],
  bone: ['M-24-12A15 15 0 1 0-42 0A15 15 0 1 0-24 12H24A15 15 0 1 0 42 0A15 15 0 1 0 24-12Z'],
  clover: ['M0 0C-34 8-50-8-42-24C-34-36-18-32-12-26C-14-40-4-50 0-50C4-50 14-40 12-26C18-32 34-36 42-24C50-8 34 8 0 0ZM-4-4H6Q4 26 20 42L8 48Q-6 28-4-4Z', ell(0, -10, 7)],
  butterfly: ['M-4-10C-20-46-50-42-46-14C-44 2-30 6-22 6C-40 14-34 42-18 40C-8 38-4 22-4 10ZM4-10C20-46 50-42 46-14C44 2 30 6 22 6C40 14 34 42 18 40C8 38 4 22 4 10Z', rr(-5, -26, 10, 56, 5)],
  mushroom: ['M0-44C-34-44-50-18-48 0Q-46 8-36 8H36Q46 8 48 0C50-18 34-44 0-44Z', 'M-16 8H16Q14 26 20 38Q20 46 0 46Q-20 46-20 38Q-14 26-16 8Z' + ell(-20, -14, 9) + ell(12, -24, 8) + ell(28, -6, 6)],
  planet: [ell(0, 0, 30), 'M-50 18C-54 8-30-6 0-14C30-22 52-22 50-14C52-6 30 8 0 16C-28 23-48 24-50 18Z'],
};
export const motif = (name, x, y, s, c, c2, rot = 0, extra = '') => {
  const [a, b] = M[name], k = n(s / 100 * 100) / 100;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${k})" ${extra}><path d="${a}" fill="${c}"/>${b && c2 ? `<path d="${b}" fill="${c2}"/>` : ''}</g>`;
};

// 模様: 範囲 [x,y,w,h] を埋める。必ず S() の inner として切り抜いて使う
const SCATTER = ['star','heart','moon','flower','skull','bolt','drop','leaf','gem','paw','note','flame','snow','butterfly'];
export function pattern(i, [x, y, w, h], c, u = 1) {
  const a = c.a, t = c.t; let s = '';
  if (i === 0) return '';
  if (i === 1) { for (let v = y + 10 * u; v < y + h; v += 26 * u) s += R(x, v, w, 12 * u, 0, a); return s; }
  if (i === 2) { for (let v = x + 5 * u; v < x + w; v += 24 * u) s += R(v, y, 10 * u, h, 0, a); return s; }
  if (i === 3) { for (let v = x - h; v < x + w; v += 32 * u) s += P(`M${v} ${y}h${13 * u}l${h} ${h}h${-13 * u}Z`, a); return s; }
  if (i === 4) { let r = 0; for (let v = y + 8 * u; v < y + h + 10; v += 19 * u, r++) for (let q = x + (r % 2 ? 11 : 0) * u; q < x + w + 9; q += 22 * u) s += E(q, v, 5.6 * u, 5.6 * u, a); return s; }
  if (i === 5) { for (let v = x; v < x + w; v += 28 * u) s += R(v, y, 14 * u, h, 0, a, 'opacity=".55"'); for (let v = y; v < y + h; v += 28 * u) s += R(x, v, w, 14 * u, 0, a, 'opacity=".55"'); return s; }
  if (i === 6) { let r = 0; for (let v = y; v < y + h + 20; v += 21 * u, r++) for (let q = x + (r % 2 ? 15 : 0) * u; q < x + w + 15; q += 30 * u) s += P(`M${q} ${v - 19 * u}L${q + 13 * u} ${v}L${q} ${v + 19 * u}L${q - 13 * u} ${v}Z`, r % 2 ? a : t); return s; }
  if (i === 7) { for (let v = y; v < y + h + 20; v += 34 * u) { let d = `M${x} ${v}`; for (let q = x, k = 0; q < x + w; q += 13 * u, k++) d += `l${13 * u} ${(k % 2 ? 13 : -13) * u}`; d += `v${14 * u}`; const cnt = Math.ceil(w / (13 * u)); for (let k = cnt - 1; k >= 0; k--) d += `l${-13 * u} ${(k % 2 ? -13 : 13) * u}`; s += P(d + 'Z', a); } return s; }
  if (i === 8) return R(200, y, w, h, 0, a);
  if (i === 9) { let r = 0; for (let v = y - 4; v < y + h + 20; v += 11 * u, r++) for (let q = x + (r % 2 ? 14 : 0) * u; q < x + w + 14; q += 28 * u) s += E(q, v + 12 * u, 14 * u, 14 * u, c.m) + E(q, v + 12 * u, 12 * u, 12 * u, a) + E(q, v + 13 * u, 8 * u, 8 * u, c.m) + E(q, v + 14 * u, 4 * u, 4 * u, t); return s; }
  const m = SCATTER[i - 10]; let r = 0;
  for (let v = y + 13 * u; v < y + h + 12 * u; v += 25 * u, r++) for (let q = x + (r % 2 ? 17 : 1) * u, k = 0; q < x + w + 14 * u; q += 32 * u, k++) s += motif(m, q, v, 21 * u, (r + k) % 3 === 2 ? t : a, c.m, (r * 40 + k * 25) % 50 - 25);
  return s;
}
