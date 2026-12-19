# bloxd_casino

Bloxd.io World Code 用「リアル3Dカジノゲーム集（5種＋キャッシャー）」。

## 使い方

1. `npm install` のあと `node build.js` を実行すると、次のファイルができます。
   - `dist_world_code.min.js` : カジノ + スマホ（おすすめ。圧縮版で約9万文字）
   - `dist_world_code.js` : 同じ内容のコメント付き版
   - `dist_casino_only.min.js` : カジノだけ
   - スマホだけは `node phone/build.js` → `phone/dist_world_code.min.js`
2. どちらか一方の中身を Bloxd.io の World Code にそのまま貼り付けます。
3. ゲーム内で次のコマンドを使います。

| コマンド | 内容 |
| --- | --- |
| `/place slot` `/place roulette` `/place bj` `/place highlow` `/place poker` `/place cashier` | 目の前に台を1基、プレイヤーの方を向けて設置（IDをチャットに表示） |
| `/remove <ID>` | 指定IDの台を撤去（例: `/remove slot_1`） |
| `/remove_near` | 一番近い台を撤去 |
| `/remove_all` | 全台を撤去 |
| `/casino_list` | 設置中の台とメッシュ数 |
| `/casino_floor` `/slot_row` | `PRESET_MACHINES` のレイアウトを、自分の位置・向きを基準に一括設置 |
| `/lang` (`/lang en` / `/lang jp`) | 表示言語の切替 |
| `/balance` | 所持 Coins / Chips |

操作はすべて台の上の3Dメッシュボタンを右クリック（またはタップ）します。

## ファイル構成

- `src/01_config.js` 設定、`PRESET_MACHINES` / `FIXED_MACHINES`、色、EN/JP 文字列
- `src/02_currency_cashier.js` Coins/Chips（`getPlayerDbValue` / `setPlayerDbValue` で永続化）、右HUD、キャッシャー
- `src/03_mesh_cards.js` メッシュ生成・台オブジェクト・ボタン判定・3Dトランプ
- `src/04_games_slot_roulette.js` スロット、ルーレット
- `src/05_games_cards.js` ブラックジャック、ハイ&ロー、ビデオポーカー
- `src/06_manager_main.js` `ACTIVE_MACHINES` 管理、設置/撤去、コマンド、エンジンコールバック
- `build.js` 結合 + 構文チェック + 絵文字チェック
- `test/sim_test.js` モックAPIで全ゲームを自動プレイする動作テスト
- `test/rtp_check.js` 払い戻し率の検証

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
