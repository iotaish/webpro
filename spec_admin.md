# 管理者向け仕様書

- **ソースコードリポジトリ**: https://github.com/iotaish/webpro
- **対象サーバファイル**: `app.js`
- **入口URL**: `http://localhost:8080/`（アクセス時は `/classes` へリダイレクト）
- **関連文書**: [利用者向け仕様書][spec-user] / [開発者向け仕様書][spec-dev]

本ドキュメントは、3つのアプリ（`/classes`・`/backlog`・`/ai-audit`）を1つのサーバで導入・運用する管理者向けの仕様書である。

## 目次 <!-- omit in toc -->

- [1. 動作環境と依存関係](#1-動作環境と依存関係)
- [2. インストール・設定・起動・停止](#2-インストール設定起動停止)
- [3. データ管理と永続化](#3-データ管理と永続化)
- [4. 運用監視とトラブルシューティング](#4-運用監視とトラブルシューティング)
- [5. 既知の制約事項・留意点](#5-既知の制約事項留意点)
- [6. 参考文献](#6-参考文献)

## 1. 動作環境と依存関係

| 項目 | 仕様 |
| --- | --- |
| 実行ランタイム | Node.js `v22.13` 以上（標準組み込み `node:sqlite` を利用、動作確認済み: `v26.12.1`） |
| モジュール方式 | CommonJS（`package.json` の `"type": "commonjs"`） |
| 依存パッケージ | `express`, `ejs`, `@malloydata/malloy`, `@malloydata/db-duckdb`（バージョンは `package.json` 参照） |
| 待ち受けポート | `8080`（`http://localhost:8080`、環境変数 `PORT` で上書き可） |

## 2. インストール・設定・起動・停止

1. リポジトリを取得し、ディレクトリへ移動する。

   ```sh
   git clone https://github.com/iotaish/webpro.git
   cd webpro
   ```

2. 依存パッケージをインストールする（初回または依存更新時）。

   ```sh
   npm install
   ```

3. 以下のコマンドでサーバを起動する（内部で `node app.js` を実行）。

   ```sh
   npm start
   ```

4. コンソールに `Example app listening on port 8080!`（`PORT` 変更時はそのポート番号）が表示されたら起動完了となる。ブラウザで `http://localhost:8080/`（または `/classes`・`/backlog`・`/ai-audit`）を開いて確認する。
5. 停止時は起動中のターミナルで `Ctrl + C` を押下する（`SIGINT` / `SIGTERM` を捕捉し、HTTP サーバと DuckDB 接続を閉じて終了する。SQLite 接続はプロセス終了時に閉じられ、keep-alive 接続が残る場合は完了まで待機することがある）。

### 2.1. 主な設定（環境変数・静的アセット）

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `PORT` | `8080` | 待ち受けポート番号 |
| `TIMETABLE_DB_PATH` | `data/timetable.db` | `/classes` 用 SQLite ファイルパス |
| `BACKLOG_DB_PATH` | `data/backlog.db` | `/backlog` 用 SQLite ファイルパス |
| `AI_AUDIT_DB_PATH` | `data/ai_audit.db` | `/ai-audit` 用 SQLite ファイルパス |
| 静的アセット | `public/` | `/public/...` で配信（CSS・各新規追加フォーム HTML） |

## 3. データ管理と永続化

- **授業・時間割管理（`/classes`）**: `node:sqlite`（`DatabaseSync`）で `data/timetable.db` の `classes` テーブルに永続化する。
- **積みゲー・積読リスト（`/backlog`）**: `node:sqlite`（`DatabaseSync`）で `data/backlog.db` の `backlog` テーブルに永続化する。
- **AIサブスク・API従量コスト監査（`/ai-audit`）**:
   - OLTP（永続化・CRUD）は `node:sqlite` で `data/ai_audit.db`（`ai_models`・`ai_audits`）に永続化する。
   - OLAP（一覧・多軸絞り込み・並び替え・詳細・サマリ・クロス集計）はインメモリ DuckDB（`:memory:`、SQLite 拡張経由で `ai_audit.db` を読み取り専用 `ATTACH`）と Malloy（`malloy/ai_audit.malloy`）で実行する。DuckDB 接続と `sqlite` 拡張の確認は **`/ai-audit` への初回アクセス時（遅延初期化）** に行われ、未導入の場合は自動インストールを試みる。
- **DB 初期化ルール（共通）**:
   - 親ディレクトリが存在しない場合は自動作成される。
   - `.db` ファイルが**存在しない場合のみ**、テーブル作成と初期データ投入を行う。既存ファイルがある場合は 0 件でも再初期化しない。
- **バックアップと初期化**:
   - バックアップはサーバ停止後に `data/` 配下の `.db` ファイルをコピーする。
   - 初期状態に戻したい場合は、サーバ停止後に該当の `.db` ファイルを削除して再起動する。

## 4. 運用監視とトラブルシューティング

### 4.1. 起動できない・アクセスできない場合

| 表示・症状 | 原因と対応 |
| --- | --- |
| `ERR_UNKNOWN_BUILTIN_MODULE: No such built-in module: node:sqlite` | Node.js のバージョンが古い。`node -v` で確認し、`v22.13` 以上へ更新する（動作確認済み: `v26.12.1`）。 |
| `Error: Cannot find module 'express'` など | 依存パッケージが未導入。リポジトリルートで `npm install` を実行する。 |
| `Error: listen EADDRINUSE: address already in use :::8080` | ポート `8080` を別プロセスが占有している。`lsof -i :8080` で確認・停止するか、環境変数 `PORT` で別ポートを指定する。 |
| 起動済みだがブラウザで開けない | `https://` ではなく `http://localhost:8080/` で開いているか、サーバと同じ端末からアクセスしているか確認する。 |

### 4.2. HTTP エラー応答

- **`400 Bad Request`**: 必須項目欠落・重複・範囲外の値など不正な入力時に返す（新規登録時は `views/error.ejs`、更新時は編集画面を再描画）。不正エンコードされた URL など Express / ミドルウェアが `4xx` として送出する不正リクエストも、`app.js` 末尾のエラーハンドラで `views/error.ejs` を返す。
- **`404 Not Found`**:
   - 不正形式または未登録・削除済みの ID 指定時は、各テンプレート（`views/*_{detail,edit,delete}.ejs`）の `!data` 分岐で `404` を返す。
   - 未定義 URL へのアクセス時は、`app.js` 末尾のミドルウェアが `views/error.ejs` で `404` を返す（`/classes`・`/backlog`・`/ai-audit` 配下なら一覧リンクを表示）。
- **`413 Payload Too Large`**: リクエストボディが上限（`express.urlencoded` の既定 100KB）を超えた場合、`app.js` 末尾のエラーハンドラが `views/error.ejs` で `413` を返す。
- **`500 Internal Server Error`**: 予期しない例外時は共通エラーハンドラで捕捉し、`views/error.ejs` を返す。

## 5. 既知の制約事項・留意点

- **新規登録フォームのモデル選択肢（`/ai-audit`）**: `public/ai_audit_add.html` は静的 HTML のため、`ai_models` 初期マスタと手動同期している（編集画面 `views/ai_audit_edit.ejs` は DB から動的に描画する）。
- **DuckDB `sqlite` 拡張の初回取得（`/ai-audit`）**: ローカル環境に未導入の場合、`/ai-audit` 初回アクセス時の自動インストール（`INSTALL sqlite;`）にはネットワーク接続が必要となる（完全オフライン環境では `/ai-audit` が `500` エラーになる場合がある。遅延初期化のため、`/classes`・`/backlog` はオフラインでも影響を受けない）。
- **OLAP 取得件数上限（`/ai-audit`）**: Malloy の各ビュー・実行設定により上限 `10,000` 件で動作する。
- **絞り込みパラメータの検証（`/ai-audit`）**: `sort` は不正値を `id_asc` へフォールバックするが、その他の絞り込み項目は許可リスト検証を行わずそのまま検索条件に渡し、該当 0 件として表示される。

## 6. 参考文献

- [Node.js SQLite (`node:sqlite`) 公式ドキュメント](https://nodejs.org/api/sqlite.html)
- [Express 公式サイト](https://expressjs.com/)
- [EJS 公式サイト](https://ejs.co/)
- [Malloy ドキュメント](https://docs.malloydata.dev/)
- [DuckDB ドキュメント](https://duckdb.org/docs/)

[spec-user]: spec_user.md
[spec-dev]: spec_dev.md
