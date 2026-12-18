# Webアプリケーション開発 仕様書

- **ソースコードリポジトリ**: https://github.com/iotaish/webpro
- **対象サーバファイル**: `app5.js`

## 対象アプリケーション一覧

| No. | アプリケーション名 | ベースURL | 概要 |
| --- | --- | --- | --- |
| 1 | 授業・時間割管理 | `/classes` | 履修授業（科目名・曜日・時限・教室・担当教員・単位数・メモ）の一覧・検索・CRUD 管理 |
| 2 | 積みゲー・積読リスト | `/backlog` | 積んでいるゲーム・書籍（種別・媒体・積み年数・想定所要時間・ステータス・メモ）の一覧・絞り込み・CRUD 管理 |
| 3 | AIサブスク・API従量コスト監査 | `/ai-audit` | サブスクリプション定額料金と API 従量利用時の理論額をモデル単価マスタ（`ai_models`）と `JOIN` して比較・クロス集計・CRUD 管理 |

---

## 第1部 利用者向け仕様

本仕様書では、3つのアプリケーションのうち操作体系が共通している代表的なシステムとして「授業・時間割管理（`/classes`）」を例に利用手順を示す。

### 1.1. 利用前の準備

ブラウザ（Chrome / Safari / Edge / Firefox 等のモダンブラウザ）からサーバの URL（ローカル環境では `http://localhost:8080`）へアクセスする。

### 1.2. 画面URL一覧

| 種別 | URL | 備考 |
| --- | --- | --- |
| 一覧・絞り込み画面 | `GET /classes` | クエリ `?day=...&q=...` で絞り込み可能 |
| 新規追加画面 | `GET /classes/create` | `/public/classes_add.html` へリダイレクト |
| 詳細画面 | `GET /classes/:id` | 存在しない ID 指定時は HTTP `404` 表示 |
| 編集画面 | `GET /classes/edit/:id` | 既存値を初期入力したフォームを表示 |
| 削除確認画面 | `GET /classes/delete/:id` | 削除対象を確認後に削除を実行 |

### 1.3. 基本操作手順

#### 1.3.1. 一覧表示・サマリ確認・絞り込み

1. 一覧画面 URL（`/classes`）を開く。
2. 画面上部のサマリバーに表示中の件数および合計単位数が表示され、その下に登録データが表形式で一覧表示される。
3. 曜日セレクト（`すべて` / `月`〜`土`）やキーワード検索欄（科目名・教室・担当教員・メモの部分一致）を入力して「絞り込み」ボタンを押すと、条件に一致するデータのみが表示される。「条件クリア」リンクで絞り込みを解除できる。

#### 1.3.2. 詳細表示

1. 一覧画面のテーブルにある科目名リンク、または「詳細」ボタンをクリックする。
2. 選択した授業の全項目が詳細画面のテーブルに表示される。
3. 一覧へ戻りたい場合は「授業一覧に戻る」リンクをクリックする。

#### 1.3.3. 新規追加

1. 一覧画面上部の「＋ 新しい授業を追加する」ボタンをクリックして登録画面へ移動する。
2. フォームに各項目を入力・選択し、「登録」ボタンをクリックする。
3. 入力内容が正しい場合はデータが追加され、一覧画面へ自動的に戻る。
4. 必須項目が未入力、選択肢以外、または数値範囲外の場合は HTTP `400` のエラーメッセージが表示される。

#### 1.3.4. データの変更（更新）

1. 一覧画面または詳細画面の「編集」ボタンをクリックし、編集画面を開く。
2. 変更したい項目を書き換えて「変更を保存」ボタンをクリックすると内容が保存され、詳細画面へ戻る。
3. 入力内容が不正な場合は編集画面上に赤色のエラーメッセージが表示される。

#### 1.3.5. データの削除

1. 一覧画面または詳細画面の「削除」ボタンをクリックし、削除確認画面を開く。
2. 削除対象の内容を確認し、「削除する」ボタンをクリックすると削除が実行され、一覧画面へ戻る（取りやめる場合は「キャンセル」をクリックする）。

### 1.4. 入力項目と制限（授業・時間割管理）

| 項目名 | フィールド名 | 必須 | 型 / 入力形式 | 制限・初期値 |
| --- | --- | --- | --- | --- |
| 科目名 | `course` | 必須 | テキスト | 前後空白除去後に空文字不可 |
| 曜日 | `day` | 必須 | セレクト | `月` / `火` / `水` / `木` / `金` / `土` のみ許可（新規フォーム初期値: `金`） |
| 時限 | `period` | 必須 | テキスト | 前後空白除去後に空文字不可（例: `2-3限`） |
| 教室 | `room` | 必須 | テキスト | 前後空白除去後に空文字不可（例: `7104`） |
| 担当教員 | `teacher` | 任意 | テキスト | 未入力時は空文字 |
| 単位数 | `credits` | 任意（実質整数） | 数値 | `1`〜`10` の整数（未指定・空文字時は初期値 `2`） |
| メモ | `memo` | 任意 | テキストエリア | 講義概要・自由記述 |

---

## 第2部 管理者向け仕様

### 2.1. 動作環境と依存関係

| 項目 | 仕様 |
| --- | --- |
| 実行ランタイム | Node.js（標準組み込み `node:sqlite` を利用） |
| モジュール方式 | CommonJS（`package.json` の `"type": "commonjs"`） |
| 依存パッケージ | `express` (`^4.21.2`), `ejs` (`^3.1.10`), `@malloydata/malloy` (`^0.0.437`), `@malloydata/db-duckdb` (`^0.0.437`) |
| 待ち受けポート | `8080`（`http://localhost:8080`、環境変数 `PORT` で上書き可） |

### 2.2. 起動・停止手順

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

### 2.3. データ管理と永続化に関する仕様

- **変更の経緯**: 初期実装ではメモリ内配列で管理していたが、サーバ再起動時に登録・編集・削除内容が失われるため、ファイルベースの永続化（SQLite）へ仕様変更した。
- **授業・時間割管理（`/classes`）**:
   - `node:sqlite`（`DatabaseSync`）を用いて `data/timetable.db`（環境変数 `TIMETABLE_DB_PATH` でパス変更可）の `classes` テーブルに永続化する。
   - 旧スキーマ（`teacher` / `credits` / `memo` 列なし）の既存 DB を読み込んだ場合は、`ALTER TABLE ... ADD COLUMN` により安全に列を拡張する。
- **積みゲー・積読リスト（`/backlog`）**:
   - アプリ 1 での永続化方針を踏まえ、当初から `node:sqlite`（`DatabaseSync`）を用いて `data/backlog.db`（環境変数 `BACKLOG_DB_PATH` でパス変更可）の `backlog` テーブルに永続化する。
- **AIサブスク・API従量コスト監査（`/ai-audit`）**:
   - OLTP（永続化・CRUD）には `node:sqlite`（`DatabaseSync`）を用いて `data/ai_audit.db`（環境変数 `AI_AUDIT_DB_PATH` でパス変更可）にモデル単価マスタ（`ai_models`）および監査対象データ（`ai_audits`）を永続化する。
   - OLAP（プロバイダ × モデル階級クロス集計）には常駐インメモリ DuckDB（`:memory:`、ディスク非保存）と Malloy（`malloy/ai_audit.malloy`）を用い、更新時は変更 ID のみをバックグラウンドで差分同期する。
- **既存 DB 非初期化ルール（共通）**:
   - 起動時に `.db` ファイルが**存在しない場合のみ**、テーブルの作成と初期データ（`classes` 7 件、`backlog` 5 件、`ai_audits` 13 件、`ai_models` 28 件）の投入を行う。
   - すでに `.db` ファイルが存在する場合は、レコード件数が 0 件（全件削除済み）であっても再初期化や初期データの再投入を行わず、既存データをそのまま読み込む。

### 2.4. 運用監視とトラブルシューティング

- **ポート競合エラー（`EADDRINUSE`）**:
   - すでに別のプロセスがポート `8080` を使用している場合、起動に失敗する。
   - `lsof -i :8080` で占有プロセスを確認して停止するか、環境変数 `PORT` で別ポートを指定する。
- **不正な入力による `400 Bad Request`**:
   - 必須項目の欠落・重複・許容範囲外の値が送信された場合、HTTP ステータス `400` とエラーメッセージを返す（新規登録時は `views/error.ejs`、更新時は編集画面を再描画）。
- **存在しない ID へのアクセス（`404 Not Found`）**:
   - 削除済みまたは未登録の ID、あるいは正の整数でない ID が指定された場合、HTML 画面ルートではステータス `404` のテンプレートを返す。
- **サーバ内部エラー（`500 Internal Server Error`）**:
   - 予期しない例外発生時は末尾の共通エラーハンドラで捕捉し、`views/error.ejs` を返す。

### 2.5. 既知の制約事項・留意点

- **絞り込み状態の非引き継ぎ**: 一覧画面で絞り込み（クエリパラメータ）を指定した状態から詳細・編集・削除を実行し、処理後に一覧へリダイレクトした場合は、初期一覧（絞り込み解除状態 `/<resource>`）が表示される。
- **新規登録フォームのモデル選択肢（`/ai-audit`）**: `public/ai_audit_add.html` は静的 HTML のため、利用モデル選択肢は初期マスタ（`ai_models` の 28 件）と同期している（編集画面 `views/ai_audit_edit.ejs` は DB の `ai_models` から動的に描画する）。
- **OLAP クロス集計のメモリ保持（`/ai-audit`）**: 常駐 DuckDB は `:memory:` で動作するため永続化されず、サーバ起動時および登録・更新・削除のたびに SQLite からインメモリへ同期する。

---

## 第3部 開発者向け仕様

### 3.1. リポジトリ全体構成と共通設計方針

```text
.
├── app5.js                         # メインサーバ（EJS SSR ルーティング・フォーム処理）
├── package.json                    # 依存パッケージおよび起動スクリプト（npm start）
├── spec.md                         # 本仕様書
├── data/                           # SQLite データベース保存先（*.db, Git 管理対象外）
├── sql/                            # 外部 SQL クエリ定義（-- name: 区切り）
│   └── <resource>.sql              # 各アプリ用のテーブル定義・CRUD・検索クエリ
├── malloy/                         # OLAP セマンティックモデル定義
│   └── ai_audit.malloy             # /ai-audit 用クロス集計モデル
├── public/                         # 静的ファイル（新規追加フォーム HTML・CSS）
│   ├── app.css                     # 全アプリ共通スタイルシート
│   └── <resource>_add.html         # 各アプリの新規追加フォーム
└── views/                          # EJS テンプレート（SSR 描画・400/500/404 応答）
    ├── _nav.ejs                    # 全アプリ共通ナビゲーションヘッダ
    ├── error.ejs                   # 400 / 500 共通エラーテンプレート（戻るリンク付き）
    ├── <resource>.ejs              # 一覧画面テンプレート
    ├── <resource>_detail.ejs       # 詳細画面テンプレート
    ├── <resource>_edit.ejs         # 編集画面テンプレート
    └── <resource>_delete.ejs       # 削除確認画面テンプレート
```

1. **`"use strict";` の徹底**:
   - サーバ側 JS（`app5.js`）の先頭に `"use strict";` を記述し、厳格モードで実行する。
2. **授業例（`keiyo2`）と統一した操作設計**:
   - 一覧（`GET /:resource`）、新規追加フォーム（`GET /:resource/create` → `/public/:resource_add.html`）、新規登録処理（`POST /:resource`）、詳細（`GET /:resource/:id`）、編集フォーム（`GET /:resource/edit/:id`）、更新処理（`POST /:resource/update/:id`）、削除確認・実行（`GET /:resource/delete/:id`・`POST /:resource/delete/:id`）のリソース名とページ遷移を全アプリで統一している。
   - Express のルート照合順序に依存するため、`GET /:resource/create`、`GET /:resource/edit/:id`、`GET /:resource/delete/:id` を `GET /:resource/:id` より前に定義している。
   - `keiyo2` では `GET /keiyo2/delete/:number` で即時削除していたのに対し、自作アプリでは誤削除防止のため削除確認ページ（`GET /:resource/delete/:id`）を経由して `POST /:resource/delete/:id` で削除する構成としている。
3. **サーバ側バリデーションと統一 HTTP ステータス**:
   - 入力値の検証をサーバ側で一元化し、必須項目欠落・型不正・重複・範囲外は `400 Bad Request`（新規登録は `views/error.ejs`、更新は編集画面再描画）、対象 ID 不在は `404 Not Found`、予期しない内部例外は共通エラーハンドラで `500 Internal Server Error`（`views/error.ejs`）を返す。
4. **SQL の外部管理と OLTP / OLAP 分離**:
   - SQL 文を `sql/*.sql` に外出しし、起動時に `loadSqlQueries()` で読み込んで `db.prepare()` に位置パラメータを渡すことで、JS と SQL の責務分離および SQL インジェクション防止を両立している。
   - `/ai-audit` のクロス集計は `malloy/ai_audit.malloy` と常駐インメモリ DuckDB に分離し、登録・更新・削除時は変更 ID のみをバックグラウンドで差分同期している。
5. **共通のページ遷移トリガーと操作後の表示内容（PRG パターン）**:
   - 一覧画面からは、上部の追加ボタン（`GET /:resource/create`）、テーブル行内の名称リンクまたは「詳細」ボタン（`GET /:resource/:id`）、「編集」ボタン（`GET /:resource/edit/:id`）、「削除」ボタン（`GET /:resource/delete/:id`）をクリックして各画面へ遷移する。
   - 新規登録（`POST /:resource`）および削除実行（`POST /:resource/delete/:id`）の成功時は `302` リダイレクトで一覧画面（`/:resource`）へ遷移し、追加・削除が反映された最新の一覧テーブルとサマリバーを表示する。
   - 更新実行（`POST /:resource/update/:id`）の成功時は `302` リダイレクトで詳細画面（`/:resource/:id`）へ遷移し、更新後の全項目を表示する。一方で入力不正・重複エラー時は HTTP `400` で編集画面を再描画し、送信値を入力欄に保持したままエラーメッセージを表示する。

### 3.2. システム1：授業・時間割管理（`/classes`）

#### 3.2.1. 関連ファイル

- サーバ: `app5.js`（`/classes` 系ルート）
- SQL: `sql/classes.sql`
- テンプレート: `views/classes.ejs`, `views/classes_detail.ejs`, `views/classes_edit.ejs`, `views/classes_delete.ejs`, `views/error.ejs`
- 静的ファイル: `public/app.css`, `public/classes_add.html`

#### 3.2.2. データモデル（`ClassItem` / `classes` テーブル）

| フィールド | 型（SQLite 型） | 説明 |
| --- | --- | --- |
| `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | 正の整数の一意識別子（自動採番） |
| `course` | `string`（`TEXT NOT NULL`） | 科目名（必須） |
| `day` | `string`（`TEXT NOT NULL`） | 曜日（必須、`月` / `火` / `水` / `木` / `金` / `土`） |
| `period` | `string`（`TEXT NOT NULL`） | 時限（必須） |
| `room` | `string`（`TEXT NOT NULL`） | 教室（必須） |
| `teacher` | `string`（`TEXT NOT NULL DEFAULT ''`） | 担当教員（任意、既定値 `""`） |
| `credits` | `number`（`INTEGER NOT NULL DEFAULT 2`） | 単位数（`1`〜`10` の整数、未指定時 `2`） |
| `memo` | `string`（`TEXT NOT NULL DEFAULT ''`） | メモ（任意、既定値 `""`） |

- **一意制約**: `(course, day, period, room)` に複合 `UNIQUE` 制約を設定しており、同一科目名・曜日・時限・教室の重複登録は HTTP `400` エラーとなる。

#### 3.2.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /classes` | 一覧・絞り込み画面 | `?day=曜日&q=キーワード` | HTML（`views/classes.ejs`） |
| `GET /classes/create` | 新規追加フォーム誘導 | — | `/public/classes_add.html` へリダイレクト |
| `POST /classes` | 新規授業登録 | フォーム（`course`, `day`, `period`, `room`, `teacher?`, `credits?`, `memo?`） | 成功時 `/classes` へリダイレクト / 不正時 `400` |
| `GET /classes/:id` | 授業詳細画面 | パス `id`（正の整数） | HTML（`views/classes_detail.ejs` / 不在時 `404`） |
| `GET /classes/edit/:id` | 授業編集画面 | パス `id` | HTML（`views/classes_edit.ejs` / 不在時 `404`） |
| `POST /classes/update/:id` | 授業情報更新 | パス `id`、フォーム（同上） | 成功時 `/classes/:id` へリダイレクト / `400`, `404` |
| `GET /classes/delete/:id` | 授業削除確認画面 | パス `id` | HTML（`views/classes_delete.ejs` / 不在時 `404`） |
| `POST /classes/delete/:id` | 授業削除実行 | パス `id` | 成功時 `/classes` へリダイレクト / 不在時 `404` |

#### 3.2.4. リソースごとの機能詳細・ページ構造

- **一覧・絞り込み（`GET /classes`）**:
   - **画面構造**: 上部にサマリバー（表示件数・合計単位数）、「＋ 新しい授業を追加する」ボタン、絞り込みフォーム（曜日セレクト `day`・検索欄 `q`・「絞り込み」ボタン・「条件クリア」リンク）、一覧テーブル（ID・科目名・曜日・時限・教室・単位・操作）を配置する。
   - **検索仕様**: 曜日の一致判定および `LOWER(course / room / teacher / memo) LIKE ?` による大文字小文字を区別しない部分一致を行い、`id` 昇順で取得する。
- **新規追加（`GET /classes/create`, `POST /classes`）**:
   - `GET /classes/create` は `public/classes_add.html` へリダイレクトし、初期値（曜日 `金`、単位数 `2`）付きフォームを表示する。「登録」ボタン送信後はサーバ側バリデーションと複合 `UNIQUE` 制約検証を行い、成功時は `/classes` へリダイレクトして登録済みデータを含む最新一覧を表示する。不正・重複時は `400` で `views/error.ejs` を表示する。
- **詳細表示（`GET /classes/:id`）**:
   - 一覧の科目名リンクまたは「詳細」ボタンから遷移し、ID を含む全 8 項目を表形式で表示する。下部に「編集」「削除」「授業一覧に戻る」を配置する。正の整数以外または未登録 ID の場合は `404` 画面を表示する。
- **編集・更新（`GET /classes/edit/:id`, `POST /classes/update/:id`）**:
   - 一覧または詳細の「編集」ボタンから遷移し、既存値を初期入力したフォームを表示する。「変更を保存」ボタン送信後、成功時は `/classes/:id` へリダイレクトして更新後の詳細画面を表示する。不正・重複時は `400` でエラーメッセージ付きのまま編集画面を再描画する。
- **削除確認・実行（`GET /classes/delete/:id`, `POST /classes/delete/:id`）**:
   - 一覧または詳細の「削除」ボタンから遷移し、対象授業の ID・科目名・曜日・時限・教室を確認表示する。「削除する」ボタン送信後に DB から削除し、`/classes` へリダイレクトして削除後の最新一覧を表示する（「キャンセル」で `/classes/:id` へ戻る）。

#### 3.2.5. 画面遷移図

```mermaid
flowchart LR
  list["一覧・絞り込み<br/>GET /classes"]
  detail["詳細表示<br/>GET /classes/:id"]
  create["新規登録<br/>GET /classes/create"]
  create_proc(["新規登録処理<br/>POST /classes"])
  edit["編集<br/>GET /classes/edit/:id"]
  update_proc(["更新処理<br/>POST /classes/update/:id"])
  del_confirm["削除確認<br/>GET /classes/delete/:id"]
  del_proc(["削除処理<br/>POST /classes/delete/:id"])
  err400["400 エラー<br/>views/error.ejs"]
  notfound["404 画面"]

  list -->|"絞り込みボタン / 条件クリア"| list
  list -->|"＋ 新しい授業を追加する"| create
  create -->|"授業一覧に戻る"| list
  create -->|"登録ボタン"| create_proc
  create_proc -.->|"302 最新一覧表示"| list
  create_proc -->|"400 入力不正・重複"| err400

  list -->|"科目名リンク / 詳細ボタン"| detail
  detail -->|"授業一覧に戻る"| list

  list -->|"編集ボタン"| edit
  detail -->|"編集ボタン"| edit
  edit -->|"詳細に戻る"| detail
  edit -->|"授業一覧に戻る"| list
  edit -->|"変更を保存ボタン"| update_proc
  update_proc -->|"400 再描画"| edit
  update_proc -.->|"302 更新後詳細表示"| detail

  list -->|"削除ボタン"| del_confirm
  detail -->|"削除ボタン"| del_confirm
  del_confirm -->|"キャンセル"| detail
  del_confirm -->|"削除するボタン"| del_proc
  del_proc -.->|"302 削除後一覧表示"| list

  detail -->|"404"| notfound
  edit -->|"404"| notfound
  del_confirm -->|"404"| notfound
  update_proc -->|"404"| notfound
  del_proc -->|"404"| notfound
  notfound -->|"授業一覧に戻る"| list
```

※ 全画面に共通ヘッダ（`views/_nav.ejs`）を配置しており、各システムの一覧画面（`/classes`・`/backlog`・`/ai-audit`）へ常時遷移できる（視認性のため本図では省略）。

### 3.3. システム2：積みゲー・積読リスト（`/backlog`）

#### 3.3.1. 関連ファイル

- サーバ: `app5.js`（`/backlog` 系ルート）
- SQL: `sql/backlog.sql`
- テンプレート: `views/backlog.ejs`, `views/backlog_detail.ejs`, `views/backlog_edit.ejs`, `views/backlog_delete.ejs`, `views/error.ejs`
- 静的ファイル: `public/app.css`, `public/backlog_add.html`

#### 3.3.2. データモデル（`BacklogItem` / `backlog` テーブル）

| フィールド | 型（SQLite 型） | 説明 |
| --- | --- | --- |
| `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | 正の整数の一意識別子（自動採番） |
| `title` | `string`（`TEXT NOT NULL`） | タイトル（必須） |
| `type` | `string`（`TEXT NOT NULL`） | 種別（必須、`ゲーム` / `書籍`） |
| `platform` | `string`（`TEXT NOT NULL`） | 媒体・プラットフォーム（必須） |
| `yearsStacked` | `number`（`INTEGER NOT NULL DEFAULT 0`） | 積み年数（`0`〜`50` の整数、未指定時 `0`） |
| `estimatedHours` | `number`（`INTEGER NOT NULL DEFAULT 10`） | 想定所要時間（`1`〜`1000` の整数、未指定時 `10`） |
| `status` | `string`（`TEXT NOT NULL DEFAULT '未着手'`） | ステータス（`未着手` / `進行中` / `完了` / `断念`） |
| `memo` | `string`（`TEXT NOT NULL DEFAULT ''`） | メモ（任意、既定値 `""`） |

- **一意制約**: `(title, type, platform)` に複合 `UNIQUE` 制約を設定しており、同一タイトル・種別・媒体の重複登録は HTTP `400` エラーとなる。

#### 3.3.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /backlog` | 一覧・絞り込み画面 | `?type=種別&status=状態&q=キーワード` | HTML（`views/backlog.ejs`） |
| `GET /backlog/create` | 新規追加フォーム誘導 | — | `/public/backlog_add.html` へリダイレクト |
| `POST /backlog` | 新規アイテム登録 | フォーム（`title`, `type`, `platform`, `yearsStacked?`, `estimatedHours?`, `status?`, `memo?`） | 成功時 `/backlog` へリダイレクト / 不正時 `400` |
| `GET /backlog/:id` | アイテム詳細画面 | パス `id`（正の整数） | HTML（`views/backlog_detail.ejs` / 不在時 `404`） |
| `GET /backlog/edit/:id` | アイテム編集画面 | パス `id` | HTML（`views/backlog_edit.ejs` / 不在時 `404`） |
| `POST /backlog/update/:id` | アイテム更新 | パス `id`、フォーム（同上） | 成功時 `/backlog/:id` へリダイレクト / `400`, `404` |
| `GET /backlog/delete/:id` | アイテム削除確認画面 | パス `id` | HTML（`views/backlog_delete.ejs` / 不在時 `404`） |
| `POST /backlog/delete/:id` | アイテム削除実行 | パス `id` | 成功時 `/backlog` へリダイレクト / 不在時 `404` |

#### 3.3.4. リソースごとの機能詳細・ページ構造

- **一覧・絞り込み（`GET /backlog`）**:
   - **画面構造**: 上部にサマリバー（表示件数・未消化の想定時間合計）、「＋ 新しいアイテムを追加する」ボタン、絞り込みフォーム（種別セレクト `type`・ステータスセレクト `status`・検索欄 `q`・「絞り込み」ボタン・「条件クリア」リンク）、一覧テーブル（ID・タイトル・種別・媒体・積み年数・想定時間・ステータス・操作）を配置する。
   - **集計・検索仕様**: サマリの「未消化の想定時間」はステータスが `未着手` または `進行中` のレコードのみを合算する。検索時は種別・ステータスの一致判定に加え、`LOWER(title / platform / memo) LIKE ?` で部分一致検索し、`id` 昇順で取得する。
- **新規追加（`GET /backlog/create`, `POST /backlog`）**:
   - `GET /backlog/create` は `public/backlog_add.html` へリダイレクトし、初期値（種別 `ゲーム`、積み年数 `0`、想定所要時間 `10`、ステータス `未着手`）付きフォームを表示する。「登録」ボタン送信後はサーバ側バリデーションと複合 `UNIQUE` 制約検証を行い、成功時は `/backlog` へリダイレクトして最新一覧とサマリを表示する。不正・重複時は `400` で `views/error.ejs` を表示する。
- **詳細表示（`GET /backlog/:id`）**:
   - 一覧のタイトルリンクまたは「詳細」ボタンから遷移し、ID を含む全 8 項目を表形式で表示する。下部に「編集」「削除」「一覧に戻る」を配置する。存在しない ID や不正 ID の場合は `404` 画面を表示する。
- **編集・更新（`GET /backlog/edit/:id`, `POST /backlog/update/:id`）**:
   - 一覧または詳細の「編集」ボタンから遷移し、既存値を初期入力したフォームを表示する。「変更を保存」ボタン送信後、成功時は `/backlog/:id` へリダイレクトして更新後の詳細画面を表示する。不正・重複時は `400` でエラーメッセージ付きのまま編集画面を再描画する。
- **削除確認・実行（`GET /backlog/delete/:id`, `POST /backlog/delete/:id`）**:
   - 一覧または詳細の「削除」ボタンから遷移し、対象アイテムの ID・タイトル・種別・媒体・ステータスを確認表示する。「削除する」ボタン送信後に DB から削除し、`/backlog` へリダイレクトして削除後の最新一覧を表示する（「キャンセル」で `/backlog/:id` へ戻る）。

#### 3.3.5. 画面遷移図

```mermaid
flowchart LR
  list["一覧・絞り込み<br/>GET /backlog"]
  detail["詳細表示<br/>GET /backlog/:id"]
  create["新規登録<br/>GET /backlog/create"]
  create_proc(["新規登録処理<br/>POST /backlog"])
  edit["編集<br/>GET /backlog/edit/:id"]
  update_proc(["更新処理<br/>POST /backlog/update/:id"])
  del_confirm["削除確認<br/>GET /backlog/delete/:id"]
  del_proc(["削除処理<br/>POST /backlog/delete/:id"])
  err400["400 エラー<br/>views/error.ejs"]
  notfound["404 画面"]

  list -->|"絞り込みボタン / 条件クリア"| list
  list -->|"＋ 新しいアイテムを追加する"| create
  create -->|"一覧に戻る"| list
  create -->|"登録ボタン"| create_proc
  create_proc -.->|"302 最新一覧表示"| list
  create_proc -->|"400 入力不正・重複"| err400

  list -->|"タイトルリンク / 詳細ボタン"| detail
  detail -->|"一覧に戻る"| list

  list -->|"編集ボタン"| edit
  detail -->|"編集ボタン"| edit
  edit -->|"詳細に戻る"| detail
  edit -->|"一覧に戻る"| list
  edit -->|"変更を保存ボタン"| update_proc
  update_proc -->|"400 再描画"| edit
  update_proc -.->|"302 更新後詳細表示"| detail

  list -->|"削除ボタン"| del_confirm
  detail -->|"削除ボタン"| del_confirm
  del_confirm -->|"キャンセル"| detail
  del_confirm -->|"削除するボタン"| del_proc
  del_proc -.->|"302 削除後一覧表示"| list

  detail -->|"404"| notfound
  edit -->|"404"| notfound
  del_confirm -->|"404"| notfound
  update_proc -->|"404"| notfound
  del_proc -->|"404"| notfound
  notfound -->|"一覧に戻る"| list
```

※ 全画面に共通ヘッダ（`views/_nav.ejs`）を配置しており、各システムの一覧画面（`/classes`・`/backlog`・`/ai-audit`）へ常時遷移できる（視認性のため本図では省略）。

### 3.4. システム3：AIサブスク・API従量コスト監査（`/ai-audit`）

#### 3.4.1. 関連ファイル

- サーバ: `app5.js`（`/ai-audit` 系ルート）
- SQL: `sql/ai_audit.sql`
- Malloy: `malloy/ai_audit.malloy`
- テンプレート: `views/ai_audit.ejs`, `views/ai_audit_detail.ejs`, `views/ai_audit_edit.ejs`, `views/ai_audit_delete.ejs`, `views/error.ejs`
- 静的ファイル: `public/app.css`, `public/ai_audit_add.html`

#### 3.4.2. データモデル（`ai_models` マスタ / `ai_audits` テーブル）

1. **`ai_models` テーブル（モデル単価マスタ）**:

   | フィールド | 型（SQLite 型） | 説明 |
   | --- | --- | --- |
   | `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | モデル ID（主キー） |
   | `provider` | `string`（`TEXT NOT NULL`） | プロバイダ（`OpenAI` / `Anthropic` / `Google` / `Mistral` / `Amazon` / `NVIDIA` / `Sakana AI` / `DeepSeek` / `Qwen` / `Zhipu` / `Meta`） |
   | `modelName` | `string`（`TEXT NOT NULL`） | モデル名（例: `GPT-6.2 Astra`, `Claude Sonnet 5.5`, `Mistral Large 4`, `Amazon Ergo`, `Nemotron 3 Ultra`, `Sakana Namazu`, `Muse Spark`） |
   | `grade` | `string`（`TEXT NOT NULL`） | モデル階級（`Frontier` / `Standard` / `Mini`） |
   | `inputPricePer1M` | `number`（`REAL NOT NULL`） | 入力単価（USD / 100万トークン） |
   | `outputPricePer1M` | `number`（`REAL NOT NULL`） | 出力単価（USD / 100万トークン） |

2. **`ai_audits` テーブル（サブスク契約・利用実績）**:

   | フィールド | 型（SQLite 型） | 説明 |
   | --- | --- | --- |
   | `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | 正の整数の一意識別子（自動採番） |
   | `serviceName` | `string`（`TEXT NOT NULL`） | サービス・プラン名（必須、例: `ChatGPT Plus`） |
   | `modelId` | `number`（`INTEGER NOT NULL`） | 利用モデル ID（必須、`ai_models.id` 参照） |
   | `billingCycle` | `string`（`TEXT NOT NULL`） | 契約周期（必須、`月額` / `年額` / `従量のみ`） |
   | `contractFeeUsd` | `number`（`REAL NOT NULL DEFAULT 0`） | 契約額 USD（`0`〜`10000` の数値、未指定時 `0`） |
   | `inputTokensM` | `number`（`REAL NOT NULL DEFAULT 0`） | 月間入力トークン数 100万トークン単位（`0`〜`10000`、未指定時 `0`） |
   | `outputTokensM` | `number`（`REAL NOT NULL DEFAULT 0`） | 月間出力トークン数 100万トークン単位（`0`〜`10000`、未指定時 `0`） |
   | `status` | `string`（`TEXT NOT NULL DEFAULT '継続中'`） | 監査ステータス（`継続中` / `要見直し` / `解約候補`） |
   | `memo` | `string`（`TEXT NOT NULL DEFAULT ''`） | メモ（任意、既定値 `""`） |

   - **一意制約・外部キー制約**: `FOREIGN KEY (modelId) REFERENCES ai_models(id)` および `(serviceName, modelId, billingCycle)` の複合 `UNIQUE` 制約を設定しており、存在しない `modelId` 指定や同一サービス・モデル・周期の重複登録は HTTP `400` エラーとなる。

3. **正規化・損益計算・Malloy OLAP クロス集計仕様**:
   - **月額換算定額（`monthlySubCostUsd`）**: `billingCycle` が `年額` の場合は `contractFeeUsd / 12.0`、`月額` の場合は `contractFeeUsd`、`従量のみ` の場合は `0.0` として算出する。
   - **API 理論額（`apiEquivalentUsd`）**: `ai_audits` と `ai_models` を `modelId = ai_models.id` で結合し、`inputTokensM * inputPricePer1M + outputTokensM * outputPricePer1M` で算出する。
   - **定額 vs API 理論額の損益（`savingsUsd`）**: `apiEquivalentUsd - monthlySubCostUsd` とし、正値は定額プランの割安（元が取れている状態）、負値は API 従量より割高であることを示す。
   - **プロバイダ × モデル階級クロス集計（Malloy）**: `malloy/ai_audit.malloy`（`cross_summary` ビュー）を用い、常駐インメモリ DuckDB 上で絞り込み結果に対する件数・月額定額合計・API 理論額合計・差額合計を算出する。登録・更新・削除時は変更 ID のみをバックグラウンドで差分同期（`DELETE`＋`INSERT`）する。

#### 3.4.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /ai-audit` | 一覧・サマリ・クロス集計・絞り込み画面 | `?grade=階級&status=状態&q=キーワード` | HTML（`views/ai_audit.ejs`） |
| `GET /ai-audit/create` | 新規追加フォーム誘導 | — | `/public/ai_audit_add.html` へリダイレクト |
| `POST /ai-audit` | 新規監査レコード登録 | フォーム（`serviceName`, `modelId`, `billingCycle`, `contractFeeUsd?`, `inputTokensM?`, `outputTokensM?`, `status?`, `memo?`） | 成功時 `/ai-audit` へリダイレクト / 不正時 `400` |
| `GET /ai-audit/:id` | 監査レコード詳細画面 | パス `id`（正の整数） | HTML（`views/ai_audit_detail.ejs` / 不在時 `404`） |
| `GET /ai-audit/edit/:id` | 監査レコード編集画面 | パス `id` | HTML（`views/ai_audit_edit.ejs` / 不在時 `404`） |
| `POST /ai-audit/update/:id` | 監査レコード更新 | パス `id`、フォーム（同上） | 成功時 `/ai-audit/:id` へリダイレクト / `400`, `404` |
| `GET /ai-audit/delete/:id` | 監査レコード削除確認画面 | パス `id` | HTML（`views/ai_audit_delete.ejs` / 不在時 `404`） |
| `POST /ai-audit/delete/:id` | 監査レコード削除実行 | パス `id` | 成功時 `/ai-audit` へリダイレクト / 不在時 `404` |

#### 3.4.4. リソースごとの機能詳細・ページ構造

- **一覧・絞り込み・クロス集計（`GET /ai-audit`）**:
   - **画面構造**: 上部にサマリカード（表示件数・月額定額合計・API理論額合計・差額および損益判定）、「＋ 新しい監査項目を追加する」ボタン、絞り込みフォーム（モデル階級 `grade`・監査ステータス `status`・検索欄 `q`・「絞り込み」ボタン・「条件クリア」リンク）、一覧テーブル、その下部に「プロバイダ × モデル階級別 クロス集計」テーブルおよび折りたたみ式の「主要 AI プロバイダのプラン体系リファレンス」を配置する。
   - **集計・検索仕様**: 一覧は `ai_audits` と `ai_models` を `JOIN` し、条件指定時はモデル階級・ステータス一致と `LOWER(serviceName / modelName / provider / memo) LIKE ?` で絞り込む。クロス集計は同一フィルタ条件を Malloy クエリへ渡して常駐インメモリ DuckDB 上で実行する。
- **新規追加（`GET /ai-audit/create`, `POST /ai-audit`）**:
   - `GET /ai-audit/create` は `public/ai_audit_add.html` へリダイレクトし、初期値（`modelId=2`, 契約周期 `月額`, 契約額 `20`, トークン数 `0`, ステータス `継続中`）付きフォームを表示する。「登録」ボタン送信後は `ai_models` 存在チェック・数値範囲検証（`0`〜`10000`）・複合 `UNIQUE` 制約検証を行い、成功時は挿入 ID を DuckDB 差分同期キューへ追加した上で `/ai-audit` へリダイレクトし、最新一覧・サマリ・クロス集計を表示する。不正・重複時は `400` で `views/error.ejs` を表示する。
- **詳細表示（`GET /ai-audit/:id`）**:
   - 一覧のサービス名リンクまたは「詳細」ボタンから遷移し、`ai_models` と結合したモデル API 単価・月額換算定額・API理論額・差額を含む全項目を表示する。下部に「編集」「削除」「一覧に戻る」を配置する。存在しない ID や不正 ID の場合は `404` 画面を表示する。
- **編集・更新（`GET /ai-audit/edit/:id`, `POST /ai-audit/update/:id`）**:
   - 一覧または詳細の「編集」ボタンから遷移し、DB の `ai_models` 一覧を動的に反映した編集フォームを表示する。「変更を保存」ボタン送信後、成功時は対象 ID を DuckDB へ差分同期し `/ai-audit/:id` へリダイレクトして更新後の詳細画面を表示する。不正・重複時は `400` でエラーメッセージ付きのまま編集画面を再描画する。
- **削除確認・実行（`GET /ai-audit/delete/:id`, `POST /ai-audit/delete/:id`）**:
   - 一覧または詳細の「削除」ボタンから遷移し、対象データの ID・サービス名・利用モデル・月額換算定額・API理論額・監査ステータスを確認表示する。「削除する」ボタン送信後に DB から削除し、対象 ID を DuckDB へ差分同期した上で `/ai-audit` へリダイレクトし削除後の最新一覧と集計を表示する（「キャンセル」で `/ai-audit/:id` へ戻る）。

#### 3.4.5. 画面遷移図

```mermaid
flowchart LR
  list["一覧・クロス集計・絞り込み<br/>GET /ai-audit"]
  detail["詳細表示<br/>GET /ai-audit/:id"]
  create["新規登録<br/>GET /ai-audit/create"]
  create_proc(["新規登録処理<br/>POST /ai-audit"])
  edit["編集<br/>GET /ai-audit/edit/:id"]
  update_proc(["更新処理<br/>POST /ai-audit/update/:id"])
  del_confirm["削除確認<br/>GET /ai-audit/delete/:id"]
  del_proc(["削除処理<br/>POST /ai-audit/delete/:id"])
  err400["400 エラー<br/>views/error.ejs"]
  notfound["404 画面"]

  list -->|"絞り込みボタン / 条件クリア"| list
  list -->|"＋ 新しい監査項目を追加する"| create
  create -->|"一覧に戻る"| list
  create -->|"登録ボタン"| create_proc
  create_proc -.->|"302 最新一覧・集計表示"| list
  create_proc -->|"400 入力不正・重複"| err400

  list -->|"サービス名リンク / 詳細ボタン"| detail
  detail -->|"一覧に戻る"| list

  list -->|"編集ボタン"| edit
  detail -->|"編集ボタン"| edit
  edit -->|"詳細に戻る"| detail
  edit -->|"一覧に戻る"| list
  edit -->|"変更を保存ボタン"| update_proc
  update_proc -->|"400 再描画"| edit
  update_proc -.->|"302 更新後詳細表示"| detail

  list -->|"削除ボタン"| del_confirm
  detail -->|"削除ボタン"| del_confirm
  del_confirm -->|"キャンセル"| detail
  del_confirm -->|"削除するボタン"| del_proc
  del_proc -.->|"302 削除後一覧・集計表示"| list

  detail -->|"404"| notfound
  edit -->|"404"| notfound
  del_confirm -->|"404"| notfound
  update_proc -->|"404"| notfound
  del_proc -->|"404"| notfound
  notfound -->|"一覧に戻る"| list
```

※ 全画面に共通ヘッダ（`views/_nav.ejs`）を配置しており、各システムの一覧画面（`/classes`・`/backlog`・`/ai-audit`）へ常時遷移できる（視認性のため本図では省略）。

### 3.5. 授業で説明していない技術の概要と採用理由

| 技術名 | 概要 | 採用の理由 |
| --- | --- | --- |
| `node:sqlite`（`DatabaseSync`） | Node.js 標準組み込みの同期型 SQLite データベースモジュール | 追加の外部 npm パッケージやネイティブビルドを不要にしつつ、Node.js 標準機能だけでデータをファイル永続化（`.db`）できるため採用。 |
| SQL（`sql/*.sql` 外出し・プリペアドステートメント・`JOIN`） | リレーショナル DB に対するクエリ言語。`sql/*.sql` に `-- name:` 区切りで外出しし、`db.prepare()` でパラメータ化して実行する | 授業ではメモリ内配列のみ扱ったが、マスタ結合（`/ai-audit` の `JOIN`）や SQL インジェクション対策、および JS コードからの SQL 文字列分離による保守性向上のため採用。 |
| Malloy（`malloy/*.malloy` による OLAP 集計） | リレーション・計算ディメンション・メジャーを宣言的に記述し、バックエンド上で集計を実行する OLAP／セマンティッククエリ言語 | `/ai-audit` のプロバイダ × モデル階級クロス集計を SQL 手書きから切り離し、OLTP と OLAP の責務を明確に分離するため採用。 |
| DuckDB（`@malloydata/db-duckdb`） | 列指向・ベクトル化実行エンジンを備えた組み込み型 OLAP データベース（今回は `:memory:` で使用） | Malloy の実行バックエンドとして、ディスク保存を行わずに高速な多次元集計（OLAP）をプロセス内で完結させるため採用。 |
