# レポート作成タスクリスト

Webプログラミング（`keiyo2` 以外の 3 つの Web アプリケーション開発および仕様書作成）のレポート作成に向けた作業管理リスト。

- **対象仕様書**: [spec.md](spec.md)
- **対象システム**:
   1. 授業・時間割管理（`/classes`）
   2. 積みゲー・積読リスト（`/backlog`）
   3. AIサブスク・API従量コスト監査（`/ai-audit`）

## タスクリスト

- [x] 全体構想・実装の整理
   - [x] 対象とする 3 システムの決定（`/classes`, `/backlog`, `/ai-audit`） :thinking:
   - [x] データ構造・SQLite スキーマ（`sql/*.sql`）および Malloy モデル（`malloy/ai_audit.malloy`）の設計・実装 :computer:
   - [x] サーバ（`app5.js`）・テンプレート（`views/*.ejs`）・静的ファイル（`public/*`）の実装・`"use strict";` 対応 :computer:
   - [x] GitHub リポジトリ（`origin/main`）へのソースコード登録 :computer:
- [x] 開発者向けドキュメントの作業（第3部）
   - [x] 対象とするシステムの決定 :thinking:
   - [x] データ構造の決定（`classes`, `backlog`, `ai_models`, `ai_audits`） :thinking:
   - [x] ページ構造・ページ遷移の検討（統一 CRUD 遷移・確認画面・エラー応答） :thinking:
   - [x] HTTPメソッドとリソース名の決定（`keiyo2` との差異理由を含む） :thinking:
   - [x] ドキュメントの構成の検討 :thinking:
   - [x] 概要およびリポジトリ全体構成の記述 :writing_hand:
   - [x] HTTPメソッドとリソース名一覧の記述 :writing_hand:
   - [x] データ構造の記述 :writing_hand:
   - [x] ページ遷移図の作成（Mermaid） :writing_hand:
   - [x] ページ構造・遷移トリガー（クリック箇所やフォーム送信）と遷移後表示内容の明記 :writing_hand:
   - [x] リソースごとの機能の詳細の追記・精査 :writing_hand:
   - [x] 授業で説明していない技術の概要と採用理由の記載 :writing_hand:
- [x] 管理者向けドキュメントの作業（第2部）
   - [x] インストールから起動までの手順確認（`npm install`, `npm start`） :computer:
   - [x] インストール方法の記述 :writing_hand:
   - [x] 起動方法・停止方法の記述 :writing_hand:
   - [x] 起動できない場合・エラー時の対処（`EADDRINUSE`、400 / 404 / 500） :writing_hand:
   - [x] 分かっている不具合・制約事項の整理と追記 :writing_hand:
- [ ] 利用者向けドキュメントの作業（第1部）
   - [x] 構成の検討（代表システム `/classes` を中心に記載） :thinking:
   - [x] 概要・利用前の準備 :writing_hand:
   - [x] 使用できる機能（一覧表示・絞り込み・詳細・追加・編集・削除） :writing_hand:
   - [ ] スクリーンショットの取得・保存と整理 :computer:
   - [ ] 起動画面・一覧・詳細・追加・削除・編集の画面イメージの組み込み :writing_hand:
- [ ] 最終確認・提出
   - [x] 実装（`app5.js` 等）と `spec.md` の最終整合確認 :computer:
   - [ ] GitHub 上での Markdown / Mermaid 表示確認 :computer:
   - [ ] レポート提出（ソースコードリポジトリ URL 記載を含む） :tada:
