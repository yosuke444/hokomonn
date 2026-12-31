// iPhoneの「ショートカット」から渡された歩数を読む。
// 受け取る形: #steps=<日付のリスト>;<歩数のリスト> (どちらも改行区切り。同じ日が何度出てきてもよい)
import { today } from './state.js';

export function parseHealth(hash) {
  const m = /[#&]steps=([^&]*)/.exec(hash || ''); if (!m) return null;
  let t; try { t = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch { t = m[1]; }
  t = t.normalize('NFKC');
  const cut = t.indexOf(';'); if (cut < 0) return { error: true };
  const days = t.slice(0, cut).split(/\n/).map(s => s.trim()).filter(Boolean).map(s => { const d = /(\d{4})\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})/.exec(s); return d && `${d[1]}-${d[2].padStart(2, '0')}-${d[3].padStart(2, '0')}`; });
  const vals = t.slice(cut + 1).split(/\n/).map(s => s.trim()).filter(Boolean).map(s => { const v = /\d[\d,]*(\.\d+)?/.exec(s); return v && parseFloat(v[0].replace(/,/g, '')); });
  if (!days.length && !vals.length) return { days: {} }; // 歩数の記録がない
  if (days.length !== vals.length || days.some(d => !d) || vals.some(v => !Number.isFinite(v))) return { error: true };
  const out = {}; days.forEach((d, i) => { out[d] = (out[d] || 0) + vals[i]; });
  for (const d in out) { out[d] = Math.floor(out[d] + 1e-6); if (d > today()) delete out[d]; }
  return { days: out };
}
