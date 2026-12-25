# Webアプリケーション開発 仕様書（第3部：開発者向け仕様）

- **ソースコードリポジトリ**: https://github.com/iotaish/webpro
- **対象サーバファイル**: `app.js`
- **仕様書全体**: [仕様書トップ（目次・対象アプリ一覧）][spec-top]
- **関連文書**: [第1部：利用者向け仕様][spec-user] / [第2部：管理者向け仕様][spec-admin]

## 1. リポジトリ全体構成

```text
.
├── app.js                          # エントリポイント（Express 設定・ルーター登録・起動/停止）
├── routes/                         # アプリ別の Express ルーター（各ファイルにルートを明示記述）
│   ├── classes.js                  # /classes の CRUD・絞り込みルート
│   ├── backlog.js                  # /backlog の CRUD・絞り込みルート
│   └── ai_audit.js                 # /ai-audit の CRUD・多軸絞り込み・並び替えルート
├── lib/                            # 共通ユーティリティ・OLAP 接続・初期データ
│   ├── db.js                       # SQLite オープン・sql/*.sql 読込・入力検証ヘルパー
│   ├── olap.js                     # DuckDB ATTACH + Malloy クエリ実行
│   └── seeds.js                    # 初期データ配列・AI プラン一覧カタログ
├── package.json                    # 依存パッケージおよび起動スクリプト（npm start）
├── README.md                       # リポジトリ概要・起動手順・仕様書リンク
├── tasks.md                        # レポート作成タスクリスト
├── spec.md                         # 仕様書トップ（目次・対象アプリ一覧）
├── spec_user.md                    # 仕様書 第1部：利用者向け仕様
├── spec_admin.md                   # 仕様書 第2部：管理者向け仕様
├── spec_dev.md                     # 本仕様書（第3部：開発者向け仕様）
├── images/                         # 利用者向け仕様書用スクリーンショット（*.png）
├── data/                           # SQLite データベース保存先（*.db, Git 管理対象外）
├── sql/                            # 外部 SQL クエリ定義（-- name: 区切り）
│   └── <resource>.sql              # 各アプリ用のテーブル定義・CRUD・検索クエリ
├── malloy/                         # OLAP セマンティックモデル定義
│   └── ai_audit.malloy             # /ai-audit 用セマンティックモデル（一覧・並び替え・詳細・サマリ・クロス集計）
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

- **共通エントリポイント・内部構成**: `GET /` は `/classes` へ `302` リダイレクトする。エントリポイント `app.js` と `routes/`・`lib/` に責務分離した CommonJS モジュール構成とし、全 `.js` ファイル先頭に `"use strict";` を記載している（過去演習のサンプルルートはサーバから除去済み）。

## 2. システム1：授業・時間割管理（`/classes`）

履修授業の時間割情報（科目名・曜日・時限・教室・担当教員・単位数・メモ）を SQLite に永続化し、一覧・曜日/キーワード絞り込み・合計単位数確認・CRUD 操作を提供するシステムである。

### 2.1. 関連ファイル

- サーバ: `app.js`, `routes/classes.js`, `lib/db.js`, `lib/seeds.js`
- SQL: `sql/classes.sql`
- テンプレート: `views/classes.ejs`, `views/classes_detail.ejs`, `views/classes_edit.ejs`, `views/classes_delete.ejs`, `views/error.ejs`
- 静的ファイル: `public/app.css`, `public/classes_add.html`

### 2.2. データモデル（`ClassItem` / `classes` テーブル）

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

### 2.3. ルート仕様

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

### 2.4. リソースごとの画面構成・検索仕様

- **一覧・絞り込み（`GET /classes`）**: 上部にサマリバー（表示件数・合計単位数）、追加ボタン、絞り込みフォーム（曜日 `day`・検索欄 `q`）、一覧テーブル（ID・科目名・曜日・時限・教室・単位・操作）を配置する。曜日一致および `LOWER(course / room / teacher / memo) LIKE :like` の部分一致で絞り込み、`id` 昇順で取得する。
- **新規追加（`public/classes_add.html`）**: 初期値（曜日 `金`、単位数 `2`）および `required` 属性付きフォームを表示し、サーバ側で必須・選択肢・範囲・複合 `UNIQUE` 制約を検証する（未指定項目はサーバ側で既定値を補完）。
- **詳細・編集・削除確認**: 詳細画面では ID を含む全 8 項目を定義リスト形式（`<dl>`）で表示し、編集画面は既存値を初期入力する。削除確認画面では対象授業の ID・科目名・曜日・時限・教室を確認表示する。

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

  list -->|"絞り込みボタン / 条件クリア"| list
  list -->|"＋ 新しい授業を追加する"| create
  create -->|"授業一覧に戻る"| list
  create -->|"登録ボタン"| create_proc
  create_proc -.->|"302 最新一覧表示"| list
  create_proc -->|"400 入力不正・重複"| err400
  err400 -->|"入力画面に戻る"| create
  err400 -->|"一覧に戻る"| list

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

※ 全画面に共通ヘッダ（`views/_nav.ejs`）を配置しており、各システムの一覧画面（`/classes`・`/backlog`・`/ai-audit`）へ常時遷移できる（視認性のため本図では省略）。図中の「404 画面」は `views/error.ejs` ではなく、各テンプレート（`views/classes_detail.ejs` / `views/classes_edit.ejs` / `views/classes_delete.ejs`）の `!data` 分岐で描画する。

## 3. システム2：積みゲー・積読リスト（`/backlog`）

未消化のゲームや書籍（タイトル・種別・媒体・積み年数・想定所要時間・ステータス・メモ）を SQLite に永続化し、一覧・種別/ステータス/キーワード絞り込み・未消化時間集計・CRUD 操作を提供するシステムである。

### 3.1. 関連ファイル

- サーバ: `app.js`, `routes/backlog.js`, `lib/db.js`, `lib/seeds.js`
- SQL: `sql/backlog.sql`
- テンプレート: `views/backlog.ejs`, `views/backlog_detail.ejs`, `views/backlog_edit.ejs`, `views/backlog_delete.ejs`, `views/error.ejs`
- 静的ファイル: `public/app.css`, `public/backlog_add.html`

### 3.2. データモデル（`BacklogItem` / `backlog` テーブル）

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

### 3.3. ルート仕様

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

### 3.4. リソースごとの画面構成・集計仕様

- **一覧・絞り込み（`GET /backlog`）**: 上部にサマリバー（表示件数・未消化の想定時間合計）、追加ボタン、絞り込みフォーム（種別 `type`・ステータス `status`・検索欄 `q`）、一覧テーブル（ID・タイトル・種別・媒体・積み年数・想定時間・ステータス・操作）を配置する。「未消化の想定時間」は `未着手` または `進行中` のみ合算する。検索は種別・ステータス一致および `LOWER(title / platform / memo) LIKE :like` の部分一致で、`id` 昇順で取得する。
- **新規追加（`public/backlog_add.html`）**: 初期値（種別 `ゲーム`、積み年数 `0`、想定所要時間 `10`、ステータス `未着手`）および `required` 属性付きフォームを表示し、サーバ側で必須・選択肢・範囲・複合 `UNIQUE` 制約を検証する（未指定項目はサーバ側で既定値を補完）。
- **詳細・編集・削除確認**: 詳細画面では ID を含む全 8 項目を定義リスト形式（`<dl>`）で表示し、編集画面は既存値を初期入力する。削除確認画面では対象アイテムの ID・タイトル・種別・媒体・ステータスを確認表示する。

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

  list -->|"絞り込みボタン / 条件クリア"| list
  list -->|"＋ 新しいアイテムを追加する"| create
  create -->|"一覧に戻る"| list
  create -->|"登録ボタン"| create_proc
  create_proc -.->|"302 最新一覧表示"| list
  create_proc -->|"400 入力不正・重複"| err400
  err400 -->|"入力画面に戻る"| create
  err400 -->|"一覧に戻る"| list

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

※ 全画面に共通ヘッダ（`views/_nav.ejs`）を配置しており、各システムの一覧画面（`/classes`・`/backlog`・`/ai-audit`）へ常時遷移できる（視認性のため本図では省略）。図中の「404 画面」は `views/error.ejs` ではなく、各テンプレート（`views/backlog_detail.ejs` / `views/backlog_edit.ejs` / `views/backlog_delete.ejs`）の `!data` 分岐で描画する。

## 4. システム3：AIサブスク・API従量コスト監査（`/ai-audit`）

AI サブスクリプション定額料金と API 従量利用時の理論額をモデル単価マスタ（`ai_models`）と結合して比較し、Malloy + DuckDB による多軸絞り込み・並び替え・クロス集計と CRUD 操作を提供するシステムである。

### 4.1. 関連ファイル

- サーバ: `app.js`, `routes/ai_audit.js`, `lib/db.js`, `lib/olap.js`, `lib/seeds.js`
- SQL: `sql/ai_audit.sql`
- Malloy: `malloy/ai_audit.malloy`
- テンプレート: `views/ai_audit.ejs`, `views/ai_audit_detail.ejs`, `views/ai_audit_edit.ejs`, `views/ai_audit_delete.ejs`, `views/error.ejs`
- 静的ファイル: `public/app.css`, `public/ai_audit_add.html`

### 4.2. データモデル（`ai_models` マスタ / `ai_audits` テーブル）

1. **`ai_models` テーブル（モデル単価マスタ）**:

   | フィールド | 型（SQLite 型） | 説明 |
   | --- | --- | --- |
   | `id` | `number`（`INTEGER PRIMARY KEY AUTOINCREMENT`） | モデル ID（主キー） |
   | `provider` | `string`（`TEXT NOT NULL`） | プロバイダ（例: `OpenAI` / `Anthropic` / `Google` 等） |
   | `modelName` | `string`（`TEXT NOT NULL`） | モデル名（例: `GPT-6.2 Astra`, `Claude Sonnet 5.5` 等） |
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

   - **一意制約**: `(serviceName, modelId, billingCycle)` の複合 `UNIQUE` 制約を設定しており、存在しない `modelId` 指定や同一サービス・モデル・周期の重複登録は HTTP `400` エラーとなる。

3. **正規化・損益計算・Malloy OLAP 参照／集計仕様**:
   - **モデル結合（`join_one`）**: `malloy/ai_audit.malloy` 上で `ai_audits` と `ai_models` を `join_one: ai_models with modelId` により結合する。
   - **月額換算定額（`monthlySubCostUsd`）**: `billingCycle` が `年額` の場合は `contractFeeUsd / 12.0`、`月額` の場合は `contractFeeUsd`、`従量のみ` の場合は `0.0` として Malloy ディメンションで算出する。
   - **API 理論額（`apiEquivalentUsd`）**: `inputTokensM * ai_models.inputPricePer1M + outputTokensM * ai_models.outputPricePer1M` として Malloy ディメンションで算出する。
   - **定額 vs API 理論額の損益（`savingsUsd` / `costVerdict`）**: `apiEquivalentUsd - monthlySubCostUsd` とし、正値（0 以上）は定額プランの割安（`costVerdict = 'savings'`）、負値（0 未満）は API 従量より割高（`costVerdict = 'api_cheaper'`）であることを示す。
   - **Malloy ビューによる参照・並び替え・集計の統一**: インメモリ DuckDB から `data/ai_audit.db` を `ATTACH ... (TYPE SQLITE, READ_ONLY)` して `ai_models` / `ai_audits` ビューを貼り、共通射影 `detail_base` から派生した 5 つのソート済みビュー（`detail_list` / `detail_by_savings_asc` / `detail_by_savings_desc` / `detail_by_sub_desc` / `detail_by_api_desc`）、`summary`（件数・月額定額合計・API 理論額合計・差額合計）、`cross_summary`（プロバイダ × モデル階級クロス集計）を実行する。

### 4.3. ルート仕様

| メソッド・パス | 概要 | クエリ / リクエストボディ | レスポンス |
| --- | --- | --- | --- |
| `GET /ai-audit` | 一覧・サマリ・クロス集計・多軸絞り込み・並び替え画面 | `?provider=プロバイダ&grade=階級&billingCycle=契約周期&status=状態&verdict=損益判定&sort=並び順&q=キーワード` | HTML（`views/ai_audit.ejs`） |
| `GET /ai-audit/create` | 新規追加フォーム誘導 | — | `/public/ai_audit_add.html` へリダイレクト |
| `POST /ai-audit` | 新規監査レコード登録 | フォーム（`serviceName`, `modelId`, `billingCycle`, `contractFeeUsd?`, `inputTokensM?`, `outputTokensM?`, `status?`, `memo?`） | 成功時 `/ai-audit` へリダイレクト / 不正時 `400` |
| `GET /ai-audit/:id` | 監査レコード詳細画面 | パス `id`（正の整数） | HTML（`views/ai_audit_detail.ejs` / 不在時 `404`） |
| `GET /ai-audit/edit/:id` | 監査レコード編集画面 | パス `id` | HTML（`views/ai_audit_edit.ejs` / 不在時 `404`） |
| `POST /ai-audit/update/:id` | 監査レコード更新 | パス `id`、フォーム（同上） | 成功時 `/ai-audit/:id` へリダイレクト / `400`, `404` |
| `GET /ai-audit/delete/:id` | 監査レコード削除確認画面 | パス `id` | HTML（`views/ai_audit_delete.ejs` / 不在時 `404`） |
| `POST /ai-audit/delete/:id` | 監査レコード削除実行 | パス `id` | 成功時 `/ai-audit` へリダイレクト / 不在時 `404` |

### 4.4. リソースごとの画面構成・検索／集計仕様

- **一覧・絞り込み・並び替え・クロス集計（`GET /ai-audit`）**:
   - **画面構成**: サマリカード（表示件数・月額定額合計・API 理論額合計・差額と損益判定）、追加ボタン、絞り込み／並び替えフォーム、一覧テーブル、クロス集計テーブル、折りたたみ式プラン体系リファレンスを配置する。
   - **絞り込み条件**: `provider`（`sql/ai_audit.sql` の `listProviders` で `ai_models` から動的取得）・`grade`・`billingCycle`・`status`・`verdict`（`savings` / `api_cheaper`）・`q`（`serviceName` / `modelName` / `provider` / `memo` の部分一致）。
   - **並び替え条件**: `sort`（`id_asc` [既定] / `savings_asc` / `savings_desc` / `sub_desc` / `api_desc`。不正値は `id_asc` へフォールバック）。
   - **集計実行**: `buildMalloyWhere()` で組み立てた同一 `where` 条件を選択済み詳細ビュー・`summary`・`cross_summary` に渡し、インメモリ DuckDB 上で並列実行する（`cross_summary` は `gradeOrder` で `Frontier` → `Standard` → `Mini` 順）。
- **新規追加（`public/ai_audit_add.html`）**: 初期値（`modelId=2`, 契約周期 `月額`, 契約額 `20`, トークン数 `0`, ステータス `継続中`）および `required` 属性付きフォームを表示し、サーバ側で `ai_models` 存在チェック・数値範囲検証（`0`〜`10000`）・複合 `UNIQUE` 制約を検証する（未指定項目はサーバ側で既定値を補完）。
- **詳細・編集・削除確認**: 詳細画面は Malloy の `detail_list` ビューから取得した全項目（API 単価・月額換算定額・API 理論額・差額を含む）を定義リスト形式（`<dl>`）で表示する。編集画面は DB の `ai_models` 一覧を動的に反映し、削除確認画面では ID・サービス名・利用モデル・月額換算定額・API 理論額・ステータスを確認表示する。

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

  list -->|"絞り込みボタン / 条件クリア"| list
  list -->|"＋ 新しい監査項目を追加する"| create
  create -->|"一覧に戻る"| list
  create -->|"登録ボタン"| create_proc
  create_proc -.->|"302 最新一覧・集計表示"| list
  create_proc -->|"400 入力不正・重複"| err400
  err400 -->|"入力画面に戻る"| create
  err400 -->|"一覧に戻る"| list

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

※ 全画面に共通ヘッダ（`views/_nav.ejs`）を配置しており、各システムの一覧画面（`/classes`・`/backlog`・`/ai-audit`）へ常時遷移できる（視認性のため本図では省略）。図中の「404 画面」は `views/error.ejs` ではなく、各テンプレート（`views/ai_audit_detail.ejs` / `views/ai_audit_edit.ejs` / `views/ai_audit_delete.ejs`）の `!data` 分岐で描画する。

## 5. 共通操作方針（`keiyo2` との差異と理由）

自作 3 システム（`/classes`・`/backlog`・`/ai-audit`）同士では、リソース名・HTTP メソッド・ページ遷移をすべて統一している。URL パス構造も授業例の `/keiyo2` に揃えており、ページ遷移で変更している箇所とその理由は以下のとおりである。

| 観点 | 授業例 `/keiyo2` | 自作 3 システム（`/:resource`） | 変更した理由 |
| --- | --- | --- | --- |
| 削除操作・遷移 | `GET /keiyo2/delete/:number` で即時削除 | 削除確認画面（`GET /:resource/delete/:id`）を挟み、`POST /:resource/delete/:id` で削除 | リンク誤クリックやクローラ等の `GET` アクセスによる誤削除を防ぎ、副作用のある操作を `POST` に統一するため。 |
| 登録後の遷移 | `POST /keiyo2` から直接 `render` で一覧表示 | `302` リダイレクトで `GET /:resource` へ遷移（PRG） | ブラウザ再読み込み時のフォーム二重送信（重複登録）を防ぐため。 |
| 更新後の遷移 | `POST /keiyo2/update/:number` 後に一覧へリダイレクト | `302` リダイレクトで更新対象の詳細画面（`/:resource/:id`）へ遷移 | 保存直後に更新内容をその場で確認できるようにするため。 |

## 6. 授業で説明していない技術の概要と採用理由

| 技術名 | 概要 | 採用の理由 |
| --- | --- | --- |
| `node:sqlite`（`DatabaseSync`） | Node.js 標準組み込みの同期型 SQLite データベースモジュール | 追加の外部 npm パッケージやネイティブビルドを不要にしつつ、Node.js 標準機能だけでデータをファイル永続化（`.db`）できるため採用。 |
| SQL（`sql/*.sql` 外出し・プリペアドステートメント） | リレーショナル DB に対するクエリ言語。`sql/*.sql` に `-- name:` 区切りで外出しし、`db.prepare()` でパラメータ化して実行する | 授業ではメモリ内配列のみ扱ったが、永続化データに対する SQL インジェクション対策、および JS コードからの SQL 文字列分離による保守性向上のため採用。 |
| Malloy（`malloy/*.malloy` によるセマンティック定義・OLAP 集計） | リレーション（`join_one`）・計算ディメンション・メジャー・ビューを宣言的に記述し、バックエンド上で参照・集計を実行する OLAP／セマンティッククエリ言語 | `/ai-audit` の一覧・詳細・サマリ・クロス集計を単一モデル（`detail_base` 派生 5 ビュー / `summary` / `cross_summary` / `costVerdict`）へ統一し、SQL・JS・EJS へのロジック分散を防ぎつつ OLTP と OLAP の責務を明確に分離するため採用。 |
| DuckDB（`@malloydata/db-duckdb`） | 列指向・ベクトル化実行エンジンを備えた組み込み型 OLAP データベース（今回は `:memory:` で使用） | Malloy の実行バックエンドとして、ディスク保存を行わずに高速な多次元集計（OLAP）をプロセス内で完結させるため採用。 |
| `node:fs` | Node.js 標準のファイルシステム操作モジュール | 外出しした SQL ファイル（`sql/*.sql`）や Malloy モデル（`malloy/ai_audit.malloy`）の読み込み、および DB 保存先ディレクトリ（`data/`）の自動作成を行うため採用。 |
| `async` / `await`・`Promise.all` | 非同期処理を読みやすく記述し、複数の Promise を並列実行するための JavaScript 構文・API | `/ai-audit` において Malloy / DuckDB の選択された詳細ビュー・`summary`・`cross_summary` を並列実行し、例外を Express のエラーハンドラへ正しく伝播させるため採用。 |
| Express エラーハンドリングミドルウェア（4 引数）・HTTP `400` / `500` 応答 | `app.use((err, req, res, next) => ...)` 形式の集中例外処理と、入力不正（`400`）・内部エラー（`500`）の適切なステータスコード応答 | 予期しない例外時にサーバがクラッシュしたり生のスタックトレースが露出したりするのを防ぎ、共通エラー画面（`views/error.ejs`）を安定して返すため採用。 |
| `process.env`・`SIGINT` / `SIGTERM` シグナルハンドリング | 環境変数による実行設定（`PORT`・各 DB パス）と、終了シグナル捕捉による後処理 | ポート競合の回避や検証用 DB の分離を容易にし、停止時に DuckDB 接続を安全にクローズするため採用。 |
| EJS パーシャル機能（`<%- include("_nav", ...)`） | 共通テンプレート断片（`views/_nav.ejs`）を各画面から読み込む EJS の仕組み | 全画面（エラー画面を含む）のナビゲーションヘッダを 1 ファイルで一元管理し、リンク変更時の修正漏れを防ぐため採用。 |
| HTML フォーム／セマンティック要素・レスポンシブ CSS | `<select>`, `<textarea>`, `<button>`, `<input type="search">`, `min`/`max`/`step`, `<header>`, `<nav>`, `<main>`, `<dl>`, `<search>`, `<details>`, WAI-ARIA 属性、`<meta name="viewport">`, CSS 変数・Grid・`@media` | 決まった選択肢のみの入力強制、文書構造の意味付け・アクセシビリティ向上、およびスマートフォンから PC 幅まで崩れず閲覧できる台帳風 UI を実現するため採用。 |
| CommonJS モジュール分割（`module.exports` / `require('./...')`）・`express.Router()` | 自作ファイルを責務ごとに分割し、Express のルーター単位でベース URL にマウントする仕組み | 3 アプリのルート定義・DB 共通処理・OLAP 処理・初期データを分離し、1 ファイルあたりの見通しと保守性を高めるため採用。 |

[spec-top]: spec.md
[spec-user]: spec_user.md
[spec-admin]: spec_admin.md
