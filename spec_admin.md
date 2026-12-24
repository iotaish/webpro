# Webアプリケーション開発 仕様書（第2部：管理者向け仕様）

- **ソースコードリポジトリ**: https://github.com/iotaish/webpro
- **対象サーバファイル**: `app5.js`
- **仕様書全体**: [仕様書トップ（目次・対象アプリ一覧）][spec-top]
- **関連文書**: [第1部：利用者向け仕様][spec-user] / [第3部：開発者向け仕様][spec-dev]

## 2.1. 動作環境と依存関係

| 項目 | 仕様 |
| --- | --- |
| 実行ランタイム | Node.js（標準組み込み `node:sqlite` を利用） |
| モジュール方式 | CommonJS（`package.json` の `"type": "commonjs"`） |
| 依存パッケージ | `express` (`^4.21.2`), `ejs` (`^3.1.10`), `@malloydata/malloy` (`^0.0.437`), `@malloydata/db-duckdb` (`^0.0.437`) |
| 待ち受けポート | `8080`（`http://localhost:8080`、環境変数 `PORT` で上書き可） |

## 2.2. 起動・停止手順

1. 初回または依存更新時はリポジトリルートで依存パッケージをインストールする。

   ```sh
   npm install
   ```

2. 以下のコマンドでサーバを起動する（内部で `node app5.js` を実行）。

   ```sh
   npm start
   ```

3. コンソールに `Example app listening on port 8080!` が表示されたら起動完了となる。
4. 停止する場合は起動中のターミナルで `Ctrl + C` を押下する。

## 2.3. データ管理と永続化に関する仕様

- **変更の経緯**: 初期実装ではメモリ内配列で管理していたが、サーバ再起動時に登録・編集・削除内容が失われるため、ファイルベースの永続化（SQLite）へ仕様変更した。
- **授業・時間割管理（`/classes`）**:
  - `node:sqlite`（`DatabaseSync`）を用いて `data/timetable.db`（環境変数 `TIMETABLE_DB_PATH` でパス変更可）の `classes` テーブルに永続化する。
  - 旧スキーマ（`teacher` / `credits` / `memo` 列なし）の既存 DB を読み込んだ場合は、`ALTER TABLE ... ADD COLUMN` により安全に列を拡張する。
- **積みゲー・積読リスト（`/backlog`）**:
  - アプリ 1 での永続化方針を踏まえ、当初から `node:sqlite`（`DatabaseSync`）を用いて `data/backlog.db`（環境変数 `BACKLOG_DB_PATH` でパス変更可）の `backlog` テーブルに永続化する。
- **AIサブスク・API従量コスト監査（`/ai-audit`）**:
  - OLTP（永続化・CRUD）には `node:sqlite`（`DatabaseSync`）を用いて `data/ai_audit.db`（環境変数 `AI_AUDIT_DB_PATH` でパス変更可）にモデル単価マスタ（`ai_models`）および監査対象データ（`ai_audits`）を永続化する。
  - OLAP（一覧・詳細・サマリ・プロバイダ × モデル階級クロス集計）には常駐インメモリ DuckDB（`:memory:`、ディスク非保存）と Malloy（`malloy/ai_audit.malloy`）を用い、更新時は変更 ID のみをバックグラウンドで差分同期する。
- **既存 DB 非初期化ルール（共通）**:
  - 起動時に `.db` ファイルが**存在しない場合のみ**、テーブルの作成と初期データ（`classes` 7 件、`backlog` 5 件、`ai_audits` 13 件、`ai_models` 28 件）の投入を行う。
  - すでに `.db` ファイルが存在する場合は、レコード件数が 0 件（全件削除済み）であっても再初期化や初期データの再投入を行わず、既存データをそのまま読み込む。

## 2.4. 運用監視とトラブルシューティング

- **ポート競合エラー（`EADDRINUSE`）**:
  - すでに別のプロセスがポート `8080` を使用している場合、起動に失敗する。
  - `lsof -i :8080` で占有プロセスを確認して停止するか、環境変数 `PORT` で別ポートを指定する。
- **不正な入力による `400 Bad Request`**:
  - 必須項目の欠落・重複・許容範囲外の値が送信された場合、HTTP ステータス `400` とエラーメッセージを返す（新規登録時は `views/error.ejs`、更新時は編集画面を再描画）。
- **存在しない ID へのアクセス（`404 Not Found`）**:
  - 削除済みまたは未登録の ID、あるいは正の整数でない ID が指定された場合、HTML 画面ルートではステータス `404` のテンプレートを返す。
- **サーバ内部エラー（`500 Internal Server Error`）**:
  - 予期しない例外発生時は末尾の共通エラーハンドラで捕捉し、`views/error.ejs` を返す。

## 2.5. 既知の制約事項・留意点

- **絞り込み状態の非引き継ぎ**: 一覧画面で絞り込み（クエリパラメータ）を指定した状態から詳細・編集・削除を実行し、処理後に一覧へリダイレクトした場合は、初期一覧（絞り込み解除状態 `/<resource>`）が表示される。
- **新規登録フォームのモデル選択肢（`/ai-audit`）**: `public/ai_audit_add.html` は静的 HTML のため、利用モデル選択肢は初期マスタ（`ai_models` の 28 件）と同期している（編集画面 `views/ai_audit_edit.ejs` は DB の `ai_models` から動的に描画する）。
- **OLAP 参照・集計のメモリ保持（`/ai-audit`）**: 常駐 DuckDB は `:memory:` で動作するため永続化されず、サーバ起動時および登録・更新・削除のたびに SQLite からインメモリへ同期する。

[spec-top]: spec.md
[spec-user]: spec_user.md
[spec-dev]: spec_dev.md
