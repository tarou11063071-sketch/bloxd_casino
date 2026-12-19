# Bloxd.io 自分専用3Dスマホ

開いた本人にだけ見える3Dスマホ（他のプレイヤーには非表示）。

- `node build.js` → `dist_world_code.js`（と短い版 `dist_world_code.min.js`）を World Code に貼り付け
- `npm test` → ビルド・構文チェック・模擬APIでの動作テスト

## 操作
| コマンド | 内容 |
| --- | --- |
| `/phone` | スマホを開く / 閉じる（`/phone bank` のようにアプリ指定も可） |
| `/phone_item` | `Smartphone` という名前のアイテムをもらう（持って右クリックで開閉）。初回参加時にも1個配られます |
| `/phone_reset` | インストール済みアプリと壁紙を初期状態に戻す |
| `/phone_errors` | 内部エラーと残っているメッシュ数を表示 |

4ブロック以上移動すると自動で閉じます。

## アプリの追加方法
`src/04_apps_store_extra.js` などで `registerApp({ id, name, iconColor, defaultInstalled: false, price, render, onClick })` を呼ぶだけで、ストアに並びます。

## ファイル
- `src/01_config_data.js` 設定・マップの地点・プレイヤーデータ・サーバー共有データ
- `src/02_phone_os.js` アプリ登録、本人だけに見えるメッシュ、開閉・描画、クリック判定、HUD
- `src/03_apps_core.js` マップ / 銀行 / カジノ / 掲示板
- `src/04_apps_store_extra.js` ストア / 電卓 / テーマ
- `src/05_main.js` コマンドとエンジンのコールバック
