// ゲーム全体の数値。企画書に書かれている値と、【仮】の値を分けて置く。
export const CFG = {
  // ---- 企画書で決まっている値 ----
  STEPS_PER_LEVEL: 5000,
  COIN_PER_STEP: 1,
  LEVELUP_COINS: 2000,
  ITEM_PRICE: 3000,
  MONSTER_PRICE: 0,
  MAX_CONTENT_LEVEL: 10000, // アイテム追加の上限。レベル自体に上限はない
  ITEMS_PER_LEVEL: 3,
  MONSTER_EVERY: 30,
  INITIAL_MONSTERS: 3,
  INITIAL_OWNED: { cloth: 3, pants: 3, shoes: 3 },
  INITIAL_SHOP: 4,
  SLOTS: 10,

  // ---- 【仮】企画書に数値がないもの ----
  XP_PER_STEP: 1,             // 【仮】1歩で入るXP(次レベルまで5000歩になる値)
  HOME_RADIUS_M: 5,           // 【仮】「家から数m」の距離
  GPS_MAX_AGE_MS: 60000,      // 【仮】これより古い位置しか無いときは歩数を数えない
  STEP_THRESHOLD: 1.1,        // 【仮】1歩とみなす揺れの強さ(m/s^2)
  STEP_MIN_MS: 260,           // 【仮】1歩の最短間隔
  STEP_MAX_MS: 1600,          // 【仮】これ以上あくと歩行が途切れたとみなす
  STEP_WARMUP: 5,             // 【仮】連続でこの歩数を検出したら歩行と認める(検出分はさかのぼって加算)
  HEALTH_DAYS: 10,            // 【仮】ショートカットから受け取る歩数を、何日前まで認めるか
  SEARCH_RADIUS_M: 1000,      // 【仮】単語なしで周辺を探す半径
  SEARCH_WORD_RADIUS_M: 5000, // 【仮】単語検索の半径
  LOCAL_ENOUGH: 15,           // 【仮】地図に載っている施設がこれだけあれば、追加の検索をしない
  SEARCH_LIMIT: 60,           // 【仮】一度に出す施設の数
  REROUTE_M: 40,              // 【仮】ルートからこれだけ外れたら引き直す
  REROUTE_MIN_MS: 20000,      // 【仮】引き直しの最短間隔
  MAP_ZOOM: 16.5,             // 【仮】初期の拡大率
  NAME_MAX: 12,               // 【仮】名前の最大文字数
};
