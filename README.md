# Webプログラミング レポート：Webアプリケーション開発

一覧表示をベースとした 3 つの Web アプリケーションを、Express + EJS（SSR / MPA）で統一的に実装したリポジトリである。

## 対象アプリケーション

| No. | アプリケーション名 | URL | 概要 |
| --- | --- | --- | --- |
| 1 | 授業・時間割管理 | `/classes` | 履修授業の一覧・絞り込み・CRUD 管理（`http://localhost:8080/` からリダイレクト） |
| 2 | 積みゲー・積読リスト | `/backlog` | 積みゲーム・書籍の一覧・絞り込み・CRUD 管理 |
| 3 | AIサブスク・API従量コスト監査 | `/ai-audit` | 定額サブスクと API 従量理論額の比較・クロス集計・CRUD 管理（Malloy + DuckDB） |

## 起動方法

Node.js `v22.5` 以上（`node:sqlite` 利用、動作確認済み: `v26.12.1`）が必要である。

```sh
git clone https://github.com/iotaish/webpro.git
cd webpro
npm install
npm start
```

起動後に `http://localhost:8080/` を開く。停止は `Ctrl + C`。

## 主なファイル構成

- `app.js`: エントリポイント（Express 設定・ルーター登録・起動/停止）
- `routes/`: アプリ別ルーター（`classes.js`, `backlog.js`, `ai_audit.js`）
- `lib/`: 共通処理・OLAP 接続・初期データ（`db.js`, `olap.js`, `seeds.js`）
- `sql/`, `malloy/`: 外部 SQL / Malloy 定義
- `views/`, `public/`: EJS テンプレート・静的 HTML / CSS

## ドキュメント

- [仕様書トップ（目次・対象アプリ一覧）](spec.md)
   - [第1部：利用者向け仕様](spec_user.md)
   - [第2部：管理者向け仕様](spec_admin.md)
   - [第3部：開発者向け仕様](spec_dev.md)
- [タスクリスト](tasks.md)
