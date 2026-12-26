# レポート作成タスクリスト

Webプログラミング（`keiyo2` 以外の 3 つの Web アプリケーション開発および仕様書作成）の作業管理リスト。
設計（仕様書）から実装・検証を経て、管理者・利用者向けドキュメントの仕上げと提出へ進む工程順で整理している。

- **対象仕様書**: [spec_user.md](spec_user.md)（利用者向け）/ [spec_admin.md](spec_admin.md)（管理者向け）/ [spec_dev.md](spec_dev.md)（開発者向け）
- **対象システム**:
   1. 授業・時間割管理（`/classes`）
   2. 積みゲー・積読リスト（`/backlog`）
   3. AIサブスク・API従量コスト監査（`/ai-audit`）

## タスクリスト

- [x] 1. 全体構想・開発者向け仕様（仮）の策定
   - [x] 対象とする 3 システムの決定（`/classes`, `/backlog`, `/ai-audit`） :thinking:
   - [x] 仕様書全体構成（3部構成）および共通設計方針（リソース名・遷移の統一）の策定（#18） :writing_hand:
   - [x] 各システムのデータ構造・HTTP メソッド・ページ構造・画面遷移図の設計（#20, #26, #36） :thinking:
   - [x] 第10回講義要件（REST API 外し・`keiyo2` 差異理由・SSR 遷移図の厳密化）の反映（#33, #34, #35） :writing_hand:
   - [x] 授業で説明していない技術の概要と採用理由の記載（`node:sqlite`, SQL, Malloy, DuckDB） :writing_hand:
- [x] 2. プログラム実装・動作確認（仕様に基づく開発と反復改善）
   - [x] 授業サンプルの実装・動作確認（`janken2`, `/keiyo`, `/keiyo2` CRUD：#2, #12, #13, #31） :computer:
   - [x] S1（`/classes`）実装：一覧・追加（#4〜#10）→ 絞り込み・サマリ（#22）→ SQLite 永続化（#24）→ SSR フォーム統一（#35） :computer:
   - [x] S2（`/backlog`）実装：SQLite 永続化・CRUD・絞り込み（#28）→ SSR フォーム CRUD 統一（#35） :computer:
   - [x] S3（`/ai-audit`）実装：SQLite・SSR CRUD（#37）→ Malloy + 常駐 DuckDB クロス集計・500 エラーハンドラ（#44）→ 一覧・詳細・サマリを含む全参照の Malloy ビュー統一（#57） :computer:
   - [x] 全体のリファクタリング・堅牢化：DB 保存先 `data/` 統一（#39）、未使用コード削除（#40）、SQL 外出し・共通エラー画面（#41）、複合 `UNIQUE` 制約（#42） :computer:
   - [x] 初期データの検証・刷新（実測時間割・実作品名・最新モデル単価：#48） :computer:
   - [x] `/keiyo2` 配列外アクセスおよび 500 エラー戻り先バグの修正（#49） :computer:
   - [x] プラン体系調査反映・単価 `1M` 表記削除・全アプリ UI 洗練（#50） :computer:
   - [x] 全 16 画面の `viewport` 対応・セマンティック HTML 刷新・台帳風デザインシステム適用（#53, #54, #55） :computer:
   - [x] 全 `.js` ファイル先頭 `"use strict";` 設定および各ルートの動作確認 :computer:
   - [x] `GET /` リダイレクト・共通エラー画面ヘッダ統合・ID 検証厳格化・Malloy 改行エスケープ・更新時 `id` 保護 :computer:
   - [x] `/ai-audit` の Malloy 多軸絞り込み・並び替え機能追加 :computer:
   - [x] `app5.js` を廃止し `app.js` + `routes/` + `lib/` の CommonJS モジュール構成へ分割・過去演習ルート・未使用ファイル整理 :computer:
- [x] 3. 仕様書（第1部〜第3部）の最終仕上げ
   - [x] 開発者向け仕様書（第3部）：SQL 外出し・OLAP 仕様・遷移トリガー・共通ヘッダ注記の反映（#43, #45, #47, #48, #56） :writing_hand:
   - [x] 管理者向け仕様書（第2部）：インストール・起動/停止・DB 永続化・既知の制約事項の記述（#18, #44, #47） :writing_hand:
   - [x] 利用者向け仕様書（第1部）：代表システム `/classes` の操作手順・入力制限の記述（#18） :writing_hand:
   - [x] 仕様書を役割別 4 ファイル構成（`spec.md` / `spec_user.md` / `spec_admin.md` / `spec_dev.md`）へ分割（#58） :writing_hand:
   - [x] レビュー反映：仕様書を役割別 3 ファイル構成（`spec_user.md` / `spec_admin.md` / `spec_dev.md`）へ統合し、ルート別処理詳細・FAQ・実装整合性を改善 :writing_hand:
   - [x] 利用者向け仕様書用のスクリーンショット取得・保存と画面イメージ組み込み :computer:
- [ ] 4. 最終確認・提出
   - [x] 実装（`app.js` / `routes/` / `lib/` / `malloy/` / `views/` 等）と仕様書一式の整合確認 :computer:
   - [ ] GitHub 上での Markdown / Mermaid 表示確認 :computer:
   - [ ] レポート提出（ソースコードリポジトリ URL 記載を含む） :tada:
