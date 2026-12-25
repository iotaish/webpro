# Webアプリケーション開発 仕様書（第2部：管理者向け仕様）

- **ソースコードリポジトリ**: https://github.com/iotaish/webpro
- **対象サーバファイル**: `app.js`
- **仕様書全体**: [仕様書トップ（目次・対象アプリ一覧）][spec-top]
- **関連文書**: [第1部：利用者向け仕様][spec-user] / [第3部：開発者向け仕様][spec-dev]

## 1. 動作環境と依存関係

| 項目 | 仕様 |
| --- | --- |
| 実行ランタイム | Node.js `v22.5` 以上（標準組み込み `node:sqlite` を利用、動作確認済み: `v26.12.1`） |
| モジュール方式 | CommonJS（`package.json` の `"type": "commonjs"`） |
| 依存パッケージ | `express`, `ejs`, `@malloydata/malloy`, `@malloydata/db-duckdb`（バージョンは `package.json` 参照） |
| 待ち受けポート | `8080`（`http://localhost:8080`、ルート `/` は `/classes` へリダイレクト、環境変数 `PORT` で上書き可） |

## 2. インストール・起動・停止手順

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

4. コンソールに `Example app listening on port 8080!` が表示されたら起動完了となる。ブラウザで `http://localhost:8080/`（または各アプリ URL `/classes`・`/backlog`・`/ai-audit`）を開いて動作を確認する。
5. 停止する場合は起動中のターミナルで `Ctrl + C` を押下する（`SIGINT` / `SIGTERM` を捕捉し、HTTP サーバと DuckDB 接続を閉じて終了する）。

## 3. データ管理と永続化に関する仕様

- **授業・時間割管理（`/classes`）**:
   - `node:sqlite`（`DatabaseSync`）を用いて `data/timetable.db`（環境変数 `TIMETABLE_DB_PATH` でパス変更可）の `classes` テーブルに永続化する。
- **積みゲー・積読リスト（`/backlog`）**:
   - `node:sqlite`（`DatabaseSync`）を用いて `data/backlog.db`（環境変数 `BACKLOG_DB_PATH` でパス変更可）の `backlog` テーブルに永続化する。
- **AIサブスク・API従量コスト監査（`/ai-audit`）**:
   - OLTP（永続化・CRUD）には `node:sqlite`（`DatabaseSync`）を用いて `data/ai_audit.db`（環境変数 `AI_AUDIT_DB_PATH` でパス変更可）にモデル単価マスタ（`ai_models`）および監査対象データ（`ai_audits`）を永続化する。
   - OLAP（一覧・多軸絞り込み・並び替え・詳細・サマリ・プロバイダ × モデル階級クロス集計）にはインメモリ DuckDB（`:memory:`、SQLite 拡張 `sqlite` 経由で `data/ai_audit.db` を読み取り専用 `ATTACH`）と Malloy（`malloy/ai_audit.malloy`）を用いる。初回起動時にローカルへ `sqlite` 拡張がない場合は自動インストールを試みる。
- **既存 DB 非初期化ルール（共通）**:
   - 起動時に `.db` ファイルが**存在しない場合のみ**、テーブルの作成と初期データの投入を行う。
   - すでに `.db` ファイルが存在する場合は、レコード件数が 0 件（全件削除済み）であっても再初期化や初期データの再投入を行わず、既存データをそのまま読み込む。
- **バックアップと初期化手順**:
   - バックアップはサーバ停止後に `data/` 配下の `.db` ファイルをコピーして保管する。
   - 初期状態へ戻したい場合は、サーバ停止後に該当する `.db` ファイル（例: `data/timetable.db`）を削除して再起動する。

## 4. 運用監視とトラブルシューティング

### 4.1. 起動できない・アクセスできない場合

| 表示・症状 | 原因と対応 |
| --- | --- |
| `ERR_UNKNOWN_BUILTIN_MODULE: No such built-in module: node:sqlite` | Node.js のバージョンが古い。`node -v` で確認し、Node.js `v22.5` 以上へ更新する（動作確認済み: `v26.12.1`）。 |
| `Error: Cannot find module 'express'` など | 依存パッケージが未導入。リポジトリルートで `npm install` を実行する。 |
| `Error: listen EADDRINUSE: address already in use :::8080` | ポート `8080` を別プロセスが占有している。`lsof -i :8080` で確認・停止するか、環境変数 `PORT` で別ポートを指定する。 |
| 起動済みだがブラウザで開けない | `https://` ではなく `http://localhost:8080/` でアクセスしているか、サーバと同じ端末で開いているか確認する。 |

### 4.2. HTTP エラー応答

- **不正な入力による `400 Bad Request`**:
   - 必須項目の欠落・重複・許容範囲外の値が送信された場合、HTTP ステータス `400` とエラーメッセージを返す（新規登録時は `views/error.ejs`、更新時は編集画面を再描画）。
- **存在しない ID へのアクセス（`404 Not Found`）**:
   - 削除済みまたは未登録の ID、あるいは正の整数形式でない ID が指定された場合、HTML 画面ルートではステータス `404` のテンプレートを返す。
- **サーバ内部エラー（`500 Internal Server Error`）**:
   - 予期しない例外発生時は末尾の共通エラーハンドラで捕捉し、`views/error.ejs` を返す。

## 5. 既知の制約事項・留意点

- **新規登録フォームのモデル選択肢（`/ai-audit`）**: `public/ai_audit_add.html` は静的 HTML のため、利用モデル選択肢は初期マスタ（`ai_models`）と手動同期している（編集画面 `views/ai_audit_edit.ejs` は DB の `ai_models` から動的に描画する）。
- **DuckDB `sqlite` 拡張の初回取得（`/ai-audit`）**: ローカル環境に DuckDB の `sqlite` 拡張が未導入の場合、初回起動時の自動インストール（`INSTALL sqlite;`）にはネットワーク接続が必要となる（完全オフライン環境では `/ai-audit` が `500` エラーになる場合がある）。

[spec-top]: spec.md
[spec-user]: spec_user.md
[spec-admin]: spec_admin.md
[spec-dev]: spec_dev.md
