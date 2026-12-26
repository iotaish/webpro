# 開発者向け仕様書

- **ソースコードリポジトリ**: https://github.com/iotaish/webpro
- **対象サーバファイル**: `app.js`
- **入口URL**: `http://localhost:8080/`（アクセス時は `/classes` へ `302` リダイレクト）
- **関連文書**: [利用者向け仕様書][spec-user] / [管理者向け仕様書][spec-admin]

仕様書は利用者向け・管理者向け・開発者向けの全 3 ファイル構成としている。開発者向け仕様書は 3 システムで共通設計が多いため、重複記述を避けて見通しを保つ目的で本書 1 ファイルに集約している。

## 目次 <!-- omit in toc -->

- [1. リポジトリ全体構成](#1-リポジトリ全体構成)
- [2. システム1：授業・時間割管理（`/classes`）](#2-システム1授業時間割管理classes)
- [3. システム2：積みゲー・積読リスト（`/backlog`）](#3-システム2積みゲー積読リストbacklog)
- [4. システム3：AIサブスク・API従量コスト監査（`/ai-audit`）](#4-システム3aiサブスクapi従量コスト監査ai-audit)
- [5. 共通操作方針（`keiyo2` との差異と理由）](#5-共通操作方針keiyo2-との差異と理由)
- [6. 授業で説明していない技術の概要と採用理由](#6-授業で説明していない技術の概要と採用理由)

## 1. リポジトリ全体構成

```text
.
├── app.js                          # エントリポイント（Express 設定・ルーター登録・404/500・起動/停止）
├── routes/                         # アプリ別の Express ルーター
│   ├── classes.js                  # /classes の CRUD・絞り込みルート
│   ├── backlog.js                  # /backlog の CRUD・絞り込みルート
│   └── ai_audit.js                 # /ai-audit の CRUD・多軸絞り込み・並び替えルート
├── lib/                            # 共通ユーティリティ・OLAP 接続・初期データ
│   ├── db.js                       # SQLite オープン・sql/*.sql 読込・ID パース
│   ├── olap.js                     # DuckDB ATTACH + Malloy クエリ実行（遅延初期化）
│   └── seeds.js                    # 初期データ配列
├── sql/                            # 外部 SQL クエリ定義（-- name: 区切り）
│   └── <resource>.sql              # 各アプリ用のテーブル定義・CRUD・検索クエリ
├── malloy/                         # OLAP セマンティックモデル定義
│   └── ai_audit.malloy             # /ai-audit 用セマンティックモデル
├── public/                         # 静的ファイル（/public で配信）
│   ├── app.css                     # 全アプリ共通スタイルシート
│   └── <resource>_add.html         # 各アプリの新規追加フォーム
├── views/                          # EJS テンプレート（SSR 描画・400/404/500 応答）
│   ├── _nav.ejs                    # 全アプリ共通ナビゲーションヘッダ（パーシャル）
│   ├── error.ejs                   # 400 / 404 / 500 共通エラーテンプレート
│   └── <resource>{,_detail,_edit,_delete}.ejs
├── images/                         # 利用者向け仕様書用スクリーンショット（*.png）
├── data/                           # SQLite DB 保存先（*.db、Git 管理対象外）
├── package.json                    # 依存パッケージ・npm start
├── README.md                       # リポジトリ概要・起動手順・仕様書リンク
├── tasks.md                        # レポート作成タスクリスト
├── spec_user.md                    # 利用者向け仕様書
├── spec_admin.md                   # 管理者向け仕様書
└── spec_dev.md                     # 本書（開発者向け仕様書）
```

- **共通設計**: `GET /` は `/classes` へ `302` リダイレクトする。全 `.js` ファイル先頭に `"use strict";` を記載し、CommonJS モジュール（`app.js` + `routes/` + `lib/`）へ分割している。
- **DB 分離**: 3 システムを独立した `.db` ファイル（`timetable.db` / `backlog.db` / `ai_audit.db`）に分け、アプリ間の独立性とバックアップ・初期化の切り離しを保つ。
- **開発用設定**: `malloy-config.json`（Git 管理外）はローカルのエディタ拡張用であり、`app.js` / `lib/olap.js` からは参照しない。

## 2. システム1：授業・時間割管理（`/classes`）

履修授業の時間割情報を SQLite に永続化し、一覧・曜日/キーワード絞り込み・合計単位数確認・CRUD 操作を提供する。

### 2.1. 関連ファイル

- サーバ / SQL: `app.js`, `routes/classes.js`, `lib/db.js`, `lib/seeds.js`, `sql/classes.sql`
- テンプレート / 静的: `views/_nav.ejs`, `views/classes.ejs`, `views/classes_detail.ejs`, `views/classes_edit.ejs`, `views/classes_delete.ejs`, `views/error.ejs`, `public/app.css`, `public/classes_add.html`

### 2.2. データモデル（`classes` テーブル）

| フィールド | 型（SQLite 型） | 説明 |
| --- | --- | --- |
| `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | 正の整数の一意識別子（自動採番） |
| `course` | `string`（`TEXT NOT NULL`） | 科目名（必須） |
| `day` | `string`（`TEXT NOT NULL`） | 曜日（必須、`月` / `火` / `水` / `木` / `金` / `土`） |
| `period` | `string`（`TEXT NOT NULL`） | 時限（必須） |
| `room` | `string`（`TEXT NOT NULL`） | 教室（必須） |
| `teacher` | `string`（`TEXT NOT NULL DEFAULT ''`） | 担当教員（任意、既定値 `""`） |
| `credits` | `number`（`INTEGER NOT NULL DEFAULT 2`） | 単位数（必須、`1`〜`10` の整数、未指定時 `2`） |
| `memo` | `string`（`TEXT NOT NULL DEFAULT ''`） | メモ（任意、既定値 `""`） |

- **一意制約**: `UNIQUE(course, day, period, room)` により、同一内容の重複登録・更新は HTTP `400` となる。

### 2.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /classes` | 一覧・絞り込み | `?day=曜日&q=キーワード` | `200`（`views/classes.ejs`） |
| `GET /classes/create` | 新規登録フォーム誘導 | — | `302` `/public/classes_add.html` |
| `POST /classes` | 新規登録 | `course`, `day`, `period`, `room`, `teacher?`, `credits?`, `memo?` | `302` `/classes` / `400` |
| `GET /classes/:id` | 詳細表示 | パス `id`（正の整数） | `200`（`views/classes_detail.ejs`） / `404` |
| `GET /classes/edit/:id` | 編集フォーム | パス `id` | `200`（`views/classes_edit.ejs`） / `404` |
| `POST /classes/update/:id` | 更新 | パス `id`、フォーム（同上） | `302` `/classes/:id` / `400`, `404` |
| `GET /classes/delete/:id` | 削除確認 | パス `id` | `200`（`views/classes_delete.ejs`） / `404` |
| `POST /classes/delete/:id` | 削除実行 | パス `id` | `302` `/classes` / `404` |

※ `/create`・`/edit/:id`・`/delete/:id` は Express のルート解決順のため `/:id` より前に定義する。

### 2.4. リソースごとの機能詳細

- **`GET /classes`**
   - サーバ: `day` と `q`（`escapeLike()` でエスケープ）を `SQL.list`（曜日一致 + `course`/`room`/`teacher`/`memo` の `ESCAPE '\'` 付き大文字小文字を区別しないリテラル部分一致、曜日・時限・`id` 昇順）へ渡して取得し、`classes.ejs` を描画する。
   - 画面: サマリ（件数・合計単位数）、絞り込みフォーム（`GET /classes`）、一覧テーブルを表示する。
- **`GET /classes/create` / `/public/classes_add.html`**
   - サーバ: `/classes/create` は静的 HTML へ `302` リダイレクトする。
   - 画面: 初期値（曜日 `金`・単位数 `2`）と `required` / `min="1"` / `max="10"` 付きフォームを表示し、`POST /classes` へ送信する。
- **`POST /classes`**
   - サーバ: `parseClassPayload()` で必須・曜日・単位数を検証して `SQL.insert` を実行する。成功時は `/classes` へ `302`、入力不正・`UNIQUE` 違反時は `400` で `views/error.ejs`（`backUrl: "/classes/create"`）を描画する。
- **`GET /classes/:id`**
   - サーバ: `parseId()` と `SQL.findById` で取得し、不正 ID・不在時は `404` で `classes_detail.ejs`（`data: null`）を返す。
   - 画面: 全 8 項目を `<dl>` で表示し、編集・削除・一覧へのリンクを配置する。
- **`GET /classes/edit/:id`**
   - サーバ: `parseId()` と `SQL.findById` で取得し、不在時は `404` を返す。
   - 画面: 既存値を入力済みフォームに表示し、`POST /classes/update/:id` へ送信する。
- **`POST /classes/update/:id`**
   - サーバ: 対象存在確認（不在時 `404`）後、`parseClassPayload()` と `SQL.update` を実行する。成功時は `/classes/:id` へ `302`、不正・`UNIQUE` 違反時は送信値と `id` を保って `400` で `classes_edit.ejs` を再描画する。
- **`GET /classes/delete/:id` / `POST /classes/delete/:id`**
   - サーバ: `GET` は対象確認表示（不在時 `404`）。`POST` は `SQL.deleteById` を実行し、`changes === 0` または不正 ID なら `404`、成功時は `/classes` へ `302` する。
   - 画面: ID・科目名・曜日・時限・教室を表示し、「削除する」（`POST`）と「キャンセル」（詳細画面へ戻る）を配置する。

### 2.5. 画面遷移図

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

  list -->|"絞り込み / 条件クリア"| list
  list -->|"＋ 新しい授業を追加する"| create
  create -->|"授業一覧に戻る"| list
  create -->|"登録"| create_proc
  create_proc -.->|"302"| list
  create_proc -->|"400 入力不正・重複"| err400
  err400 -->|"入力画面に戻る"| create
  err400 -->|"一覧に戻る"| list

  list -->|"科目名リンク / 詳細"| detail
  detail -->|"授業一覧に戻る"| list

  list -->|"編集"| edit
  detail -->|"編集"| edit
  edit -->|"詳細に戻る"| detail
  edit -->|"授業一覧に戻る"| list
  edit -->|"変更を保存"| update_proc
  update_proc -->|"400 再描画"| edit
  update_proc -.->|"302"| detail

  list -->|"削除"| del_confirm
  detail -->|"削除"| del_confirm
  del_confirm -->|"キャンセル"| detail
  del_confirm -->|"削除する"| del_proc
  del_proc -.->|"302"| list

  detail -->|"404（ID不正・不在）"| notfound
  edit -->|"404（ID不正・不在）"| notfound
  del_confirm -->|"404（ID不正・不在）"| notfound
  update_proc -->|"404（ID不正・不在）"| notfound
  del_proc -->|"404（ID不正・不在）"| notfound
  notfound -->|"授業一覧に戻る"| list
```

※ 共通ヘッダ（`views/_nav.ejs`）から 3 アプリの一覧へ常時遷移可。図の「404 画面」は各テンプレートの `!data` 分岐で描画する。未定義 URL（`404`）と予期しない例外（`500`）は `app.js` 末尾ミドルウェアが `views/error.ejs` を返す（§3.5・§4.5 共通）。

## 3. システム2：積みゲー・積読リスト（`/backlog`）

未消化のゲーム・書籍を SQLite に永続化し、一覧・種別/ステータス/キーワード絞り込み・未消化時間集計・CRUD 操作を提供する。

### 3.1. 関連ファイル

- サーバ / SQL: `app.js`, `routes/backlog.js`, `lib/db.js`, `lib/seeds.js`, `sql/backlog.sql`
- テンプレート / 静的: `views/_nav.ejs`, `views/backlog.ejs`, `views/backlog_detail.ejs`, `views/backlog_edit.ejs`, `views/backlog_delete.ejs`, `views/error.ejs`, `public/app.css`, `public/backlog_add.html`

### 3.2. データモデル（`backlog` テーブル）

| フィールド | 型（SQLite 型） | 説明 |
| --- | --- | --- |
| `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | 正の整数の一意識別子（自動採番） |
| `title` | `string`（`TEXT NOT NULL`） | タイトル（必須） |
| `type` | `string`（`TEXT NOT NULL`） | 種別（必須、`ゲーム` / `書籍`） |
| `platform` | `string`（`TEXT NOT NULL`） | 媒体・プラットフォーム（必須） |
| `yearsStacked` | `number`（`INTEGER NOT NULL DEFAULT 0`） | 積み年数（必須、`0`〜`50` の整数、未指定時 `0`） |
| `estimatedHours` | `number`（`INTEGER NOT NULL DEFAULT 10`） | 想定所要時間（必須、`1`〜`1000` の整数、未指定時 `10`） |
| `status` | `string`（`TEXT NOT NULL DEFAULT '未着手'`） | ステータス（必須、`未着手` / `進行中` / `完了` / `断念`） |
| `memo` | `string`（`TEXT NOT NULL DEFAULT ''`） | メモ（任意、既定値 `""`） |

- **一意制約**: `UNIQUE(title, type, platform)` により、同一内容の重複登録・更新は HTTP `400` となる。

### 3.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /backlog` | 一覧・絞り込み | `?type=種別&status=状態&q=キーワード` | `200`（`views/backlog.ejs`） |
| `GET /backlog/create` | 新規登録フォーム誘導 | — | `302` `/public/backlog_add.html` |
| `POST /backlog` | 新規登録 | `title`, `type`, `platform`, `yearsStacked?`, `estimatedHours?`, `status?`, `memo?` | `302` `/backlog` / `400` |
| `GET /backlog/:id` | 詳細表示 | パス `id`（正の整数） | `200`（`views/backlog_detail.ejs`） / `404` |
| `GET /backlog/edit/:id` | 編集フォーム | パス `id` | `200`（`views/backlog_edit.ejs`） / `404` |
| `POST /backlog/update/:id` | 更新 | パス `id`、フォーム（同上） | `302` `/backlog/:id` / `400`, `404` |
| `GET /backlog/delete/:id` | 削除確認 | パス `id` | `200`（`views/backlog_delete.ejs`） / `404` |
| `POST /backlog/delete/:id` | 削除実行 | パス `id` | `302` `/backlog` / `404` |

※ `/create`・`/edit/:id`・`/delete/:id` は `/:id` より前に定義する。

### 3.4. リソースごとの機能詳細

- **`GET /backlog`**: `type`・`status` 一致と `title`/`platform`/`memo` のリテラル部分一致（`escapeLike()` + `ESCAPE '\'`、`SQL.list`、`id ASC`）で取得する。画面側で件数および「未消化の想定時間」（`未着手` / `進行中` のみ合算）を表示する。
- **`GET /backlog/create` / `/public/backlog_add.html`**: 初期値（種別 `ゲーム`・積み年数 `0`・想定所要時間 `10`・ステータス `未着手`）のフォームから `POST /backlog` へ送信する。
- **`POST /backlog`**: `parseBacklogPayload()` で必須・選択肢・数値範囲（`yearsStacked`: `0`〜`50`, `estimatedHours`: `1`〜`1000`）を検証し、`SQL.insert` を実行する。成功時 `302 /backlog`、不正・重複時 `400`（`views/error.ejs`, `backUrl: "/backlog/create"`）。
- **`GET /backlog/:id`**: `parseId()`・`SQL.findById` で取得し、全 8 項目を `<dl>` で表示する（不在時 `404`）。
- **`GET /backlog/edit/:id` / `POST /backlog/update/:id`**: 既存値を表示して `SQL.update` を実行する。成功時 `302 /backlog/:id`、不正・重複時は `400` で編集画面再描画、不在時 `404`。
- **`GET /backlog/delete/:id` / `POST /backlog/delete/:id`**: ID・タイトル・種別・媒体・ステータスを確認表示し、`POST` で `SQL.deleteById` を実行する（成功時 `302 /backlog`、不在時 `404`）。

### 3.5. 画面遷移図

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

  list -->|"絞り込み / 条件クリア"| list
  list -->|"＋ 新しいアイテムを追加する"| create
  create -->|"一覧に戻る"| list
  create -->|"登録"| create_proc
  create_proc -.->|"302"| list
  create_proc -->|"400 入力不正・重複"| err400
  err400 -->|"入力画面に戻る"| create
  err400 -->|"一覧に戻る"| list

  list -->|"タイトルリンク / 詳細"| detail
  detail -->|"一覧に戻る"| list

  list -->|"編集"| edit
  detail -->|"編集"| edit
  edit -->|"詳細に戻る"| detail
  edit -->|"一覧に戻る"| list
  edit -->|"変更を保存"| update_proc
  update_proc -->|"400 再描画"| edit
  update_proc -.->|"302"| detail

  list -->|"削除"| del_confirm
  detail -->|"削除"| del_confirm
  del_confirm -->|"キャンセル"| detail
  del_confirm -->|"削除する"| del_proc
  del_proc -.->|"302"| list

  detail -->|"404（ID不正・不在）"| notfound
  edit -->|"404（ID不正・不在）"| notfound
  del_confirm -->|"404（ID不正・不在）"| notfound
  update_proc -->|"404（ID不正・不在）"| notfound
  del_proc -->|"404（ID不正・不在）"| notfound
  notfound -->|"一覧に戻る"| list
```

## 4. システム3：AIサブスク・API従量コスト監査（`/ai-audit`）

AI サブスク定額料金と API 従量理論額をモデル単価マスタ（`ai_models`）と結合して比較し、Malloy + DuckDB で多軸絞り込み・並び替え・クロス集計を行う。

### 4.1. 関連ファイル

- サーバ / SQL / Malloy: `app.js`, `routes/ai_audit.js`, `lib/db.js`, `lib/olap.js`, `lib/seeds.js`, `sql/ai_audit.sql`, `malloy/ai_audit.malloy`
- テンプレート / 静的: `views/_nav.ejs`, `views/ai_audit.ejs`, `views/ai_audit_detail.ejs`, `views/ai_audit_edit.ejs`, `views/ai_audit_delete.ejs`, `views/error.ejs`, `public/app.css`, `public/ai_audit_add.html`

### 4.2. データモデル（`ai_models` / `ai_audits` テーブル）

1. **`ai_models` テーブル（モデル単価マスタ）**:

   | フィールド | 型（SQLite 型） | 説明 |
   | --- | --- | --- |
   | `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | モデル ID（主キー） |
   | `provider` | `string`（`TEXT NOT NULL`） | プロバイダ（例: `OpenAI` / `Anthropic` / `Google`） |
   | `modelName` | `string`（`TEXT NOT NULL`） | モデル名 |
   | `grade` | `string`（`TEXT NOT NULL`） | モデル階級（`Frontier` / `Standard` / `Mini`） |
   | `inputPricePer1M` | `number`（`REAL NOT NULL`） | 入力単価（USD / 100万トークン） |
   | `outputPricePer1M` | `number`（`REAL NOT NULL`） | 出力単価（USD / 100万トークン） |

2. **`ai_audits` テーブル（サブスク契約・利用実績）**:

   | フィールド | 型（SQLite 型） | 説明 |
   | --- | --- | --- |
   | `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | 正の整数の一意識別子（自動採番） |
   | `serviceName` | `string`（`TEXT NOT NULL`） | サービス・プラン名（必須） |
   | `modelId` | `number`（`INTEGER NOT NULL`） | 利用モデル ID（必須、`ai_models.id` 参照） |
   | `billingCycle` | `string`（`TEXT NOT NULL`） | 契約周期（必須、`月額` / `年額` / `従量のみ`） |
   | `contractFeeUsd` | `number`（`REAL NOT NULL DEFAULT 0`） | 契約額 USD（`0`〜`10000` の数値、未指定時 `0`、フォーム `step="0.01"`、サーバは桁数制限なし） |
   | `inputTokensM` | `number`（`REAL NOT NULL DEFAULT 0`） | 月間入力トークン数 M（`0`〜`10000` の数値、未指定時 `0`、同上） |
   | `outputTokensM` | `number`（`REAL NOT NULL DEFAULT 0`） | 月間出力トークン数 M（`0`〜`10000` の数値、未指定時 `0`、同上） |
   | `status` | `string`（`TEXT NOT NULL DEFAULT '継続中'`） | 監査ステータス（必須、`継続中` / `要見直し` / `解約候補`、未指定時 `'継続中'`） |
   | `memo` | `string`（`TEXT NOT NULL DEFAULT ''`） | メモ（任意、既定値 `""`） |

   - **一意制約**: `UNIQUE(serviceName, modelId, billingCycle)` により重複登録・更新は HTTP `400` となる。
   - **参照整合性**: `openSqliteDb()` で `PRAGMA foreign_keys = ON` を有効化しており、`FOREIGN KEY (modelId) REFERENCES ai_models(id)` 違反時は `constraintErrorMessage()` が捕捉して HTTP `400` を返す。

3. **Malloy OLAP 計算・ビュー定義（`malloy/ai_audit.malloy`）**:
   - `join_one: ai_models with modelId` で単価マスタを結合する。
   - `monthlySubCostUsd`: `年額` は `contractFeeUsd / 12.0`、`月額` は `contractFeeUsd`、`従量のみ` は `0.0`。
   - `apiEquivalentUsd`: `inputTokensM * inputPricePer1M + outputTokensM * outputPricePer1M`。
   - `savingsUsd` / `costVerdict`: `従量のみ` は比較対象外（`savingsUsd = null`、`costVerdict = 'not_applicable'`）とし、定額契約のみ `apiEquivalentUsd - monthlySubCostUsd`（`>= 0` は `'savings'`、`< 0` は `'api_cheaper'`）を算出する。
   - `comparableCount` / `totalSavingsUsd`: `comparableCount` で定額契約（`billingCycle != '従量のみ'`）の件数を集計し、`totalSavingsUsd` は `従量のみ`（`null`）を除外して合算する（`comparableCount === 0` のときは画面上で `—` / 比較対象外表示とする）。
   - インメモリ DuckDB から `ai_audit.db` を読み取り専用 `ATTACH`（`/ai-audit` 初回アクセス時に遅延初期化）し、`detail_list` と `list_base` 派生の 5 一覧ビュー（`list_id_asc` / `list_savings_asc` / `list_savings_desc` / `list_sub_desc` / `list_api_desc`、いずれも上限 `10,000` 件、同値時は `id asc`、`savings` 系並び替えでは `null` の従量のみが末尾）を実行する。

### 4.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /ai-audit` | 一覧・サマリ・クロス集計・絞り込み・並び替え | `?provider=&grade=&billingCycle=&status=&verdict=&sort=&q=` | `200`（`views/ai_audit.ejs`） |
| `GET /ai-audit/create` | 新規登録フォーム誘導 | — | `302` `/public/ai_audit_add.html` |
| `POST /ai-audit` | 新規登録 | `serviceName`, `modelId`, `billingCycle`, `contractFeeUsd?`, `inputTokensM?`, `outputTokensM?`, `status?`, `memo?` | `302` `/ai-audit` / `400` |
| `GET /ai-audit/:id` | 詳細表示 | パス `id`（正の整数） | `200`（`views/ai_audit_detail.ejs`） / `404` |
| `GET /ai-audit/edit/:id` | 編集フォーム | パス `id` | `200`（`views/ai_audit_edit.ejs`） / `404` |
| `POST /ai-audit/update/:id` | 更新 | パス `id`、フォーム（同上） | `302` `/ai-audit/:id` / `400`, `404` |
| `GET /ai-audit/delete/:id` | 削除確認 | パス `id` | `200`（`views/ai_audit_delete.ejs`） / `404` |
| `POST /ai-audit/delete/:id` | 削除実行 | パス `id` | `302` `/ai-audit` / `404` |

※ `/create`・`/edit/:id`・`/delete/:id` は `/:id` より前に定義する。

### 4.4. リソースごとの機能詳細

- **`GET /ai-audit`**
   - サーバ: `sort` を `SORT_VIEWS` で検証（不正値は `id_asc`）し、`buildMalloyWhere()`（`escapeMalloyLiteral()` で文字列をエスケープ、検索 `q` は `strpos()` によるリテラル部分一致、損益判定 `verdict` は `savings` / `api_cheaper` / `not_applicable` に対応）で組み立てた条件を該当 `list_*` ビューへ渡してサマリ・`cross_summary`（`gradeOrder` で `Frontier` → `Standard` → `Mini`）・明細を 1 クエリで取得する。プロバイダ選択肢のみ `SQL.listProviders` で SQLite から動的取得する。
   - 画面: サマリカード、多軸絞り込み・並び替えフォーム、一覧テーブル、クロス集計テーブル、折りたたみ式プラン体系リファレンス（`views/ai_audit.ejs` に静的記述）を表示する。
- **`GET /ai-audit/create` / `/public/ai_audit_add.html`**
   - 画面: 初期値（`modelId=2`・`月額`・`20`・トークン `0`・`継続中`）の静的フォームを表示し、`POST /ai-audit` へ送信する（モデル選択肢は `ai_models` 初期マスタと手動同期）。
- **`POST /ai-audit`**: `parseAiAuditPayload()` で必須・周期・ステータス・数値範囲（`0`〜`10000`）を検証し、`SQL.insertAudit` を実行する（重複・`modelId` 不在は DB の `UNIQUE` / `FOREIGN KEY` 制約エラーとして `400` 応答）。成功時 `302 /ai-audit`、不正時 `400`（`views/error.ejs`, `backUrl: "/ai-audit/create"`）。
- **`GET /ai-audit/:id`**: `parseId()` と Malloy `detail_list` で取得し、単価・月額換算定額・API 理論額・差額を含む全項目を `<dl>` で表示する（不在時 `404`）。
- **`GET /ai-audit/edit/:id` / `POST /ai-audit/update/:id`**: `GET` は `detail_list` と `SQL.listModels` で編集フォームを描画（不在時 `404`）。`POST` は `SQL.findRawById` で存在確認（不在時 `404`）後に検証・`SQL.update` を実行し、成功時 `302 /ai-audit/:id`、不正・重複時は `400` で再描画する。
- **`GET /ai-audit/delete/:id` / `POST /ai-audit/delete/:id`**: `GET` は `detail_list` で ID・サービス名・モデル・月額換算定額・API 理論額・ステータスを確認表示（不在時 `404`）。`POST` は `SQL.deleteById` を実行する（成功時 `302 /ai-audit`、不在時 `404`）。

### 4.5. 画面遷移図

```mermaid
flowchart LR
  list["一覧・絞り込み・並び替え・クロス集計<br/>GET /ai-audit"]
  detail["詳細表示<br/>GET /ai-audit/:id"]
  create["新規登録<br/>GET /ai-audit/create"]
  create_proc(["新規登録処理<br/>POST /ai-audit"])
  edit["編集<br/>GET /ai-audit/edit/:id"]
  update_proc(["更新処理<br/>POST /ai-audit/update/:id"])
  del_confirm["削除確認<br/>GET /ai-audit/delete/:id"]
  del_proc(["削除処理<br/>POST /ai-audit/delete/:id"])
  err400["400 エラー<br/>views/error.ejs"]
  notfound["404 画面"]

  list -->|"絞り込み / 条件クリア"| list
  list -->|"＋ 新しい監査項目を追加する"| create
  create -->|"一覧に戻る"| list
  create -->|"登録"| create_proc
  create_proc -.->|"302"| list
  create_proc -->|"400 入力不正・重複"| err400
  err400 -->|"入力画面に戻る"| create
  err400 -->|"一覧に戻る"| list

  list -->|"サービス名リンク / 詳細"| detail
  detail -->|"一覧に戻る"| list

  list -->|"編集"| edit
  detail -->|"編集"| edit
  edit -->|"詳細に戻る"| detail
  edit -->|"一覧に戻る"| list
  edit -->|"変更を保存"| update_proc
  update_proc -->|"400 再描画"| edit
  update_proc -.->|"302"| detail

  list -->|"削除"| del_confirm
  detail -->|"削除"| del_confirm
  del_confirm -->|"キャンセル"| detail
  del_confirm -->|"削除する"| del_proc
  del_proc -.->|"302"| list

  detail -->|"404（ID不正・不在）"| notfound
  edit -->|"404（ID不正・不在）"| notfound
  del_confirm -->|"404（ID不正・不在）"| notfound
  update_proc -->|"404（ID不正・不在）"| notfound
  del_proc -->|"404（ID不正・不在）"| notfound
  notfound -->|"一覧に戻る"| list
```

## 5. 共通操作方針（`keiyo2` との差異と理由）

自作 3 システム同士はリソース名・HTTP メソッド・ページ遷移を統一している。授業例 `/keiyo2` から変更している箇所と理由は以下のとおりである。

| 観点 | 授業例 `/keiyo2` | 自作 3 システム（`/:resource`） | 変更した理由 |
| --- | --- | --- | --- |
| 削除操作・遷移 | `GET /keiyo2/delete/:number` で即時削除 | 確認画面（`GET /:resource/delete/:id`）を挟み、`POST /:resource/delete/:id` で削除 | リンク誤クリック等の `GET` アクセスによる誤削除を防ぎ、副作用を `POST` に統一するため。 |
| 登録後の遷移 | `POST /keiyo2` から直接 `render` | `302` リダイレクトで `GET /:resource` へ遷移（PRG） | 再読み込み時の二重送信（重複登録）を防ぐため。 |
| 更新後の遷移 | `POST /keiyo2/update/:number` 後に一覧へリダイレクト | `302` リダイレクトで詳細画面（`/:resource/:id`）へ遷移 | 保存直後に更新内容をその場で確認できるようにするため。 |

## 6. 授業で説明していない技術の概要と採用理由

### 6.1. データ永続化・OLAP 分析基盤

| 技術名 | 概要 | 採用の理由 |
| --- | --- | --- |
| `node:sqlite`（`DatabaseSync`） | Node.js 標準組み込みの同期型 SQLite モジュール | 外部パッケージ不要でファイル永続化できるため採用（3 アプリごとに `.db` ファイルを分離し独立性を確保）。 |
| SQL（`sql/*.sql` 外出し・プリペアドステートメント） | `sql/*.sql` に `-- name:` 区切りで外出ししたクエリ（`UNIQUE`・`FOREIGN KEY` 宣言・`LOWER`/`LIKE`/`DISTINCT`）を `db.prepare()` で実行 | SQL インジェクション対策、および JS コードからの SQL 分離による保守性向上のため採用。 |
| Malloy（`malloy/*.malloy`） | リレーション（`join_one`）・計算項目・ビューを宣言的に記述するセマンティッククエリ言語 | `/ai-audit` の一覧・詳細・サマリ・クロス集計を単一モデルに集約し、SQL・JS・EJS へのロジック分散を防ぐため採用。 |
| DuckDB（`@malloydata/db-duckdb`） | 列指向の組み込み型 OLAP DB（`:memory:` で使用し、SQLite を読み取り専用 `ATTACH`） | Malloy の実行基盤としてディスク二重保存を避け、プロセス内で集計を完結させるため採用（`/ai-audit` 初回アクセス時に遅延初期化）。 |

### 6.2. サーバ構成・エラー処理・運用

| 技術名 | 概要 | 採用の理由 |
| --- | --- | --- |
| CommonJS 分割・`express.Router()` | 責務別のファイル分割とルーター単位でのベース URL マウント | 3 アプリのルート定義・DB 処理・OLAP 処理・初期データを分離し、見通しと保守性を高めるため採用。 |
| Express `400` / `404` / `413` / `500` ミドルウェア | 未定義 URL 用の 3 引数 `404` ミドルウェアと、`err.status`（`4xx`）を尊重する 4 引数エラーハンドラ（`err, req, res, next`） | 不正 URL・サイズ超過に適切な `4xx` を返し、例外時のクラッシュやスタックトレース露出を防いで `views/error.ejs` で一貫したエラー応答を返すため採用。 |
| `async` / `await` | Promise ベースの非同期処理を簡潔に書く JS 構文 | Malloy / DuckDB の非同期クエリ実行と Express エラーハンドラへの例外伝播を明確にするため採用。 |
| `node:fs` | Node.js 標準のファイルシステム操作モジュール | 外部 SQL / Malloy 定義の読み込みと、DB 保存先親ディレクトリの自動作成を行うため採用。 |
| `process.env`・`SIGINT` / `SIGTERM` 捕捉 | 環境変数による設定上書きと終了シグナル時の後処理 | ポート競合回避・検証 DB 分離を容易にし、停止時に DuckDB 接続を安全に閉じるため採用。 |

### 6.3. テンプレート・UI 実装

| 技術名 | 概要 | 採用の理由 |
| --- | --- | --- |
| EJS パーシャル（`<%- include("_nav", ...)`） | 共通ヘッダ断片（`views/_nav.ejs`）の読み込み機能 | 全画面（エラー画面含む）のナビゲーションを 1 ファイルで一元管理するため採用。 |
| HTML セマンティック要素・レスポンシブ CSS | `<select>`, `<textarea>`, `<search>`, `<dl>`, `<details>`, `min`/`max`/`step`, WAI-ARIA, CSS 変数・Grid・`@media` | 入力制約・アクセシビリティ・モバイル対応の台帳風 UI をクライアント JS なしで実現するため採用。 |

[spec-user]: spec_user.md
[spec-admin]: spec_admin.md
