# ホコモンウォーク

歩いてレベルとコインをため、モンスターを着せ替えるブラウザゲーム。ビルド不要の静的サイト。

- 位置情報とモーションセンサーを使うため、**HTTPS** で配信してスマートフォンで開く(`localhost` なら PC でも可)
- 手元で開く: `python3 -m http.server 8000` → `http://localhost:8000/`
- `?debug` を付けて開くと、歩数やレベルを進める確認用ボタンが出る(セーブは本番と別)

| 場所 | 内容 |
|---|---|
| `js/config.js` | ゲームの数値。企画書の値と【仮】の値を分けてある |
| `js/catalog.js` | 解禁表・色・形と柄の一覧。並びがセーブデータのIDになるので、公開後に順番を変えない |
| `js/art-monster.js` `js/art-items.js` | 絵(塗りの面だけで描き、線は使わない) |
| `js/fx.js` `js/sound.js` | 演出と効果音 |
| `js/places.js` `js/map.js` | 施設検索・徒歩ルート・地図 |

検査: `node tests/catalog.mjs && node tests/logic.mjs`

外部サービス: 地図 OpenFreeMap / 検索 地図データ内の施設 → Overpass → Nominatim / ルート FOSSGIS OSRM・Valhalla(すべて OpenStreetMap のデータ)。いずれも無料の公共サーバーで、大量アクセスには向かない。地図の描画は MapLibre GL JS(`vendor/`)。

## iPhoneの「ショートカット」から歩数を受け取る

ブラウザは閉じている間の歩数を数えられないため、ショートカットがヘルスケアの歩数をURLに載せてゲームを開く。

- 形式: `https://yosuke444.github.io/hokomonn/#steps=<日付を改行区切り>;<歩数を改行区切り>`(`#` 以降をURLエンコード。サーバーには送られない)
- 日ごとに「もう渡した歩数」を控え、増えたぶんだけを加える(`js/state.js` の `importHealth`)
- 初回は基準を記録するだけ。つなぐ前の歩数は入らない
- 場所が分からないので「家から数m離れているとき」の条件はかからない
- 記録はブラウザごとに別。Safariとホーム画面に追加したアプリでは共有されない
