# bloxd_casino

Bloxd.io World Code 用「リアル3Dカジノゲーム集（5種＋キャッシャー）」。

## 使い方

1. `npm install` のあと `node build.js` を実行すると、次のファイルができます。
   - `dist_world_code.min.js` : カジノ + スマホ（おすすめ。圧縮版で約9万文字）
   - `dist_world_code.js` : 同じ内容のコメント付き版
   - `dist_casino_only.min.js` : カジノだけ
   - スマホだけは `node phone/build.js` → `phone/dist_world_code.min.js`
   - カジノ建築だけは `node building/build.js` → `building/dist_world_code.min.js`（約1.5万文字。メッシュを使わない。コマンドは `/build_casino [here]` `/clear_casino` `/build_status` `/lang`）
2. どちらか一方の中身を Bloxd.io の World Code にそのまま貼り付けます。
3. ゲーム内で次のコマンドを使います。

| コマンド | 内容 |
| --- | --- |
| `/place bslot` | ブロック式スロット（リール3x3が本物のブロックで回る。メッシュはボタンの6個だけ。配当はメッシュ版と同じ） |
| `/place slot` `/place roulette` `/place bj` `/place highlow` `/place poker` `/place cashier` | 目の前に台を1基、プレイヤーの方を向けて設置（IDをチャットに表示） |
| `/remove <ID>` | 指定IDの台を撤去（例: `/remove slot_1`） |
| `/remove_near` | 一番近い台を撤去 |
| `/remove_all` | 全台を撤去 |
| `/casino_list` | 設置中の台とメッシュ数 |
| `/casino_floor` `/slot_row` `/slot_mix` | `PRESET_MACHINES` のレイアウトを、自分の位置・向きを基準に一括設置 |
| `/lang` (`/lang en` / `/lang jp`) | 表示言語の切替 |
| `/balance` | 所持 Coins / Chips |
| `/place_dealer` | 一番近いテーブルにディーラー（キャッシャーは店員）を立たせる（標準は NPC モブ）。メッシュのスロットには置けない、ブロックスロットには置ける |
| `/remove_dealer` | 一番近いテーブルのディーラーを外す（台を撤去すると一緒に消える） |
| `/dealer_all` | ディーラーのいない全テーブルに置く（メッシュ上限まで） |
| `/dealer_mode mesh` / `/dealer_mode mob <モブ名>` | ディーラーの作り方。mesh = メッシュ9個の人形（確実）、mob = ゲームのモブ（標準: `NPC`、メッシュ不要。出せないときはエラー表示。`MESH_FALLBACK: true` で mesh に切替） |
| `/dealer_test <モブ名>` | そのモブが出せるか目の前で試す |
| `/build_casino` | `CASINO_ORIGIN`（初期値 x0 y20 z0）に2階建て + 地下VIPのカジノ（幅45 x 奥行45 x 高さ16、地下8）を建築。1ティック400ブロックずつ置き、25% / 50% / 75% / 100% をチャットで通知 |
| `/build_casino here` | 自分の足元を基準に建築（自分が正面広場の中央、入口が目の前） |
| `/clear_casino` | 建築したブロックを Air に戻し、中の台も撤去 |
| `/setup_casino_tables` | キャッシャーと全ゲーム台を建物内の決まった場所へ自動配置（もう一度打つと置き直し。カジノ入りのコードだけ） |
| `/build_status` | 建築・撤去の進み具合 |

操作はすべて台の上の3Dメッシュボタンを右クリック（またはタップ）します。

## ファイル構成

- `src/01_config.js` 設定、`PRESET_MACHINES` / `FIXED_MACHINES`、色、EN/JP 文字列
- `src/02_currency_cashier.js` Coins/Chips（`getPlayerDbValue` / `setPlayerDbValue` で永続化）、右HUD、キャッシャー
- `src/03_mesh_cards.js` メッシュ生成・台オブジェクト・ボタン判定・3Dトランプ
- `src/04_games_slot_roulette.js` スロット、ルーレット
- `src/05_games_cards.js` ブラックジャック、ハイ&ロー、ビデオポーカー
- `src/06_manager_main.js` `ACTIVE_MACHINES` 管理、設置/撤去、コマンド、エンジンコールバック
- `building/src/01_building.js` カジノ建築（設計図、`BUILD_QUEUE`、`/build_casino` `/clear_casino`）。単体でも、カジノのコードに入れても動く
- `glue/building_only.js` 建築だけの単体コード用のつなぎ
- `src/06_dealer.js` ディーラーNPC（`DEALER_CONFIG`、立つ位置 `DEALER_SPOTS`、`AUTO: true` で台を置くと自動で立つ）
- `src/07_casino_setup.js` `/setup_casino_tables` と配置場所 `CASINO_TABLE_SPOTS`
- `build.js` 結合 + 構文チェック + 絵文字チェック
- `test/sim_test.js` モックAPIで全ゲームを自動プレイする動作テスト
- `test/rtp_check.js` 払い戻し率の検証
- `test/build_test.js` 建築・自動配置・撤去の動作テスト（1ティック400ブロック以内、進捗通知、主要な場所のブロック）

## カジノ建築の中身

- 外観: 黒 x 赤 x 金の外壁、2本の金のライン、ネオンライン（`Dim Lamp On`）、ガラス窓、ガラスアーチの入口と金の柱のひさし、正面広場のレッドカーペット、屋上の金枠「CASINO」看板
- 1階: 入口左に金とガラスのキャッシャーカウンター、2階まで吹き抜けの中央に金・ランプ・ガラスの5段シャンデリア（屋根に天窓）、黒 x 赤 x 金のひし形模様の床、中央に4つのテーブル区画（赤床 + 金の縁 + 角にランプ）、左右の壁沿いにスロットエリア
- 2階ラウンジ: 奥の左右に広がるレッドカーペットの大階段、吹き抜けを見下ろすガラス手すり、左右2か所のラウンジルーム（赤カーペット + 金の縁）、バーカウンター（棚 + スツール）、ソファー席
- 地下VIP（B1、床 = 基準の8ブロック下）: 1階奥（2階の床の下）の金のアーチから階段で降りる。黒 x 金の格子の床、金の柱4本、ハイリミット用テーブル区画2つ、中央のメダリオンと小シャンデリア、左右の壁沿いのスロット区画、VIPバー、奥の角のソファー席2つ、奥の壁の金の装飾。周りの壁で地形をせき止めます
- ブロック名は `BUILD_CONFIG.B` にまとめてあります。ゲームに無い名前があると、建築後にチャットで名前が表示されます
- 看板の文字が裏返って見える場合は `BUILD_CONFIG.SIGN_MIRROR` を `true` にします
- メッシュ上限（400、スマホと合わせた版はカジノ側360）のため、`/setup_casino_tables` で置けるのは各ゲーム1台ずつ（キャッシャー + 5種）です。`CASINO_TABLE_SPOTS` の残りの場所（地下VIP、追加のスロット）は、上限に空きがあるときだけ使われます

`npm test` でビルド・構文チェック・動作テスト・RTP 検証をまとめて実行します。

## 払い戻し率（RTP）

| ゲーム | RTP | 根拠 |
| --- | --- | --- |
| スロット | 96.4% | 全組み合わせの厳密計算 |
| ルーレット | 97.3% | ヨーロピアン（0が1つ） |
| ブラックジャック | 約99.1% | 6デッキ、S17、BJ 3:2、ダブルあり、スプリットなし。ベーシックストラテジーで40万ハンドのシミュレーション |
| ハイ&ロー | 96.0%（1回目）〜 91.8%（10連続） | 1回ごとの期待値が厳密に 0.96 / 0.995 |
| ビデオポーカー | 約98.2% | 9/6 ジャックス・オア・ベター（ロイヤル250倍）の公表値 |

## 実機で合わせる設定（`CONFIG`）

API の細かい挙動は環境で違うことがあるため、次の値で調整できます。

- `MESH_ANCHOR` : `setPosition` がメッシュの中心を指すなら `"center"`、底面なら `"bottom"`
- `COLOR_FORMAT` : 色指定が `"#rrggbb"` なら `"hex"`、`[r,g,b]`（0〜1）なら `"rgb01"`、0〜255 なら `"rgb255"`
- `ADMIN_NAMES` : 空なら誰でも `/place` `/remove` 可。名前を入れるとその人だけ

## 台の見た目（ブロック併用）

- 大きい部品（土台・筐体）は本物のブロック、ボタン・リール・カード・ホイールなど動く部分と細部だけメッシュ
- 台の周りに本物のブロックで家具を置きます（メッシュ0）: テーブル手前のスツールとカーペット、スロット手前のカーペット、キャッシャー両脇のランプ付き金の柱。台を撤去すると一緒に消えます
- ブラックジャックは手前が丸いテーブル（カーブしたレール）、チップトレー付き。ルーレットはディーラー側にチップラック、スロットは段付きの上飾りとコイン受け
- 家具のブロック名は `CONFIG.FURN`、家具をやめるときは `CONFIG.FURNITURE: false`

## スポーツ（卓球・ビリヤード） `sports/`

カジノとは別の World Code です。`sports/dist_world_code.js`（または `.min.js`）を貼り付けて使います。
台はすべて通常ブロックで作り、3Dボタンはありません。メッシュは動く玉だけ（卓球1個、ビリヤード7個）です。

| コマンド | 内容 |
| --- | --- |
| `/pingpong` | 目の前に卓球台（青ブロック＋白ネット）と玉を設置し、ラケット（`Wood Shovel`）を配布 |
| `/billiards` | 目の前にビリヤード台（木枠＋緑フェルト＋ポケット6つ）と球7個を設置し、キュー（`Stick`）を配布 |
| `/remove_sport` | 自分の台を撤去（ブロックは元に戻し、玉メッシュは削除） |
| `/billiards_reset` | 近くのビリヤード台の球を並べ直す |
| `/sport_help` `/sport_list` `/sport_errors` `/lang` | ヘルプ / 設置一覧 / エラー表示 / 言語切替 |

- 卓球: ラケットを持ってクリック（左右どちらでも）でサーブ、自分の側でバウンドした玉が来たらクリックで打ち返し。左右を向くと打つ方向が変わる。ラリーが続くほど速くなる。1人なら CPU 戦（5点先取）、反対側の端に別のプレイヤーが立つと 1v1。
- ビリヤード: キューを持って右クリックで、向いた方向に手球を打つ。左クリックかしゃがみでパワー `WEAK -> MID -> POWER`。的球が入ると +1点、手球が入るとスクラッチで初期位置へ。6個全部でクリア（ショット数を記録、ベストは保存）。
- 台のブロックはプレイヤーが壊せません。設置したプレイヤーが抜けると台は撤去されます。
- 設定: `sports/src/01_core.js`（`SP_CONFIG`）、`02_pingpong.js`（`PP_CONFIG`）、`03_billiards.js`（`BL_CONFIG`）。新しいスポーツは `SP_TYPES` に登録して追加します。
