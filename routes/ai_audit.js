"use strict";

const express = require("express");
const { openSqliteDb, loadSqlQueries, parseId } = require("../lib/db");
const { buildMalloyWhere, runMalloyView } = require("../lib/olap");
const { INITIAL_AI_MODELS, INITIAL_AI_AUDITS } = require("../lib/seeds");

const router = express.Router();

const { db, exists } = openSqliteDb("AI_AUDIT_DB_PATH", "ai_audit.db");

const SQL = loadSqlQueries("ai_audit.sql");
db.exec(SQL.createTables);
if (!exists) {
  const insertModel = db.prepare(SQL.insertModel);
  for (const model of INITIAL_AI_MODELS) {
    insertModel.run(model);
  }
  const insertAudit = db.prepare(SQL.insertAudit);
  for (const item of INITIAL_AI_AUDITS) {
    insertAudit.run(item);
  }
}

const ALLOWED_BILLING_CYCLES = ["月額", "年額", "従量のみ"];
const ALLOWED_STATUSES = ["継続中", "要見直し", "解約候補"];
const SORT_VIEWS = {
  id_asc: "list_id_asc",
  savings_asc: "list_savings_asc",
  savings_desc: "list_savings_desc",
  sub_desc: "list_sub_desc",
  api_desc: "list_api_desc"
};
const DUP_ERROR = "同じサービス・利用モデル・契約周期の監査データがすでに登録されています。";
const MODEL_ERROR = "指定された利用モデルが存在しません。";

function constraintErrorMessage(err) {
  const msg = err?.message || "";
  if (msg.includes("UNIQUE constraint failed")) return DUP_ERROR;
  if (msg.includes("FOREIGN KEY constraint failed")) return MODEL_ERROR;
  return null;
}

function parseAiAuditPayload(body) {
  const data = body || {};
  const serviceName = String(data.serviceName ?? "").trim();
  const modelId = parseId(data.modelId);
  const billingCycle = String(data.billingCycle ?? "").trim();
  const contractFeeUsd = Number(String(data.contractFeeUsd ?? "").trim() || 0);
  const inputTokensM = Number(String(data.inputTokensM ?? "").trim() || 0);
  const outputTokensM = Number(String(data.outputTokensM ?? "").trim() || 0);
  const status = String(data.status ?? "").trim() || "継続中";
  const memo = String(data.memo ?? "").trim();

  if (!serviceName || !modelId || !billingCycle) {
    return { error: "サービス・プラン名・利用モデル・契約周期は必須です。" };
  }
  if (!ALLOWED_BILLING_CYCLES.includes(billingCycle)) {
    return { error: "契約周期は 月額 / 年額 / 従量のみ のいずれかを指定してください。" };
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    return { error: "監査ステータスは 継続中 / 要見直し / 解約候補 のいずれかを指定してください。" };
  }
  for (const [val, label] of [
    [contractFeeUsd, "契約額"],
    [inputTokensM, "月間入力トークン数"],
    [outputTokensM, "月間出力トークン数"]
  ]) {
    if (!Number.isFinite(val) || val < 0 || val > 10000) {
      return { error: `${label}は 0〜10000 の数値で指定してください。` };
    }
  }

  return {
    value: {
      serviceName,
      modelId,
      billingCycle,
      contractFeeUsd,
      inputTokensM,
      outputTokensM,
      status,
      memo
    }
  };
}

// 一覧・多軸絞り込み・並び替え・クロス集計
router.get("/", async (req, res, next) => {
  try {
    const rawSort = String(req.query.sort ?? "").trim();
    const sort = Object.hasOwn(SORT_VIEWS, rawSort) ? rawSort : "id_asc";
    const result = (await runMalloyView(SORT_VIEWS[sort], buildMalloyWhere(req.query)))[0] || {};

    res.render("ai_audit", {
      data: result.data || [],
      summary: result,
      crossSummary: result.crossSummary || [],
      providers: db.prepare(SQL.listProviders).all().map((row) => row.provider),
      query: req.query,
      sort
    });
  } catch (err) {
    next(err);
  }
});

// 新規登録フォーム（※ /:id より前に定義）
router.get("/create", (req, res) => {
  res.redirect("/public/ai_audit_add.html");
});

// 編集フォーム
router.get("/edit/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const detail = id ? (await runMalloyView("detail_list", `id = ${id}`))[0] : null;
    if (!detail) {
      return res.status(404).render("ai_audit_edit", { data: null, id: req.params.id });
    }
    res.render("ai_audit_edit", {
      data: detail,
      models: db.prepare(SQL.listModels).all(),
      error: null
    });
  } catch (err) {
    next(err);
  }
});

// 削除確認
router.get("/delete/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const detail = id ? (await runMalloyView("detail_list", `id = ${id}`))[0] : null;
    if (!detail) {
      return res.status(404).render("ai_audit_delete", { data: null, id: req.params.id });
    }
    res.render("ai_audit_delete", { data: detail });
  } catch (err) {
    next(err);
  }
});

// 詳細
router.get("/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const detail = id ? (await runMalloyView("detail_list", `id = ${id}`))[0] : null;
    if (!detail) {
      return res.status(404).render("ai_audit_detail", { data: null, id: req.params.id });
    }
    res.render("ai_audit_detail", { data: detail });
  } catch (err) {
    next(err);
  }
});

// 新規登録処理
router.post("/", (req, res) => {
  let { error, value } = parseAiAuditPayload(req.body);
  if (!error) {
    try {
      db.prepare(SQL.insertAudit).run(value);
      return res.redirect("/ai-audit");
    } catch (err) {
      const constraintError = constraintErrorMessage(err);
      if (!constraintError) throw err;
      error = constraintError;
    }
  }
  return res.status(400).render("error", {
    error,
    backUrl: "/ai-audit/create",
    listUrl: "/ai-audit",
    active: "ai-audit"
  });
});

// 更新処理
router.post("/update/:id", (req, res) => {
  const id = parseId(req.params.id);
  const target = id ? db.prepare(SQL.findRawById).get({ id }) : null;
  if (!target) {
    return res.status(404).render("ai_audit_edit", { data: null, id: req.params.id });
  }
  let { error, value } = parseAiAuditPayload(req.body);
  if (!error) {
    try {
      db.prepare(SQL.update).run({ ...value, id });
      return res.redirect(`/ai-audit/${id}`);
    } catch (err) {
      const constraintError = constraintErrorMessage(err);
      if (!constraintError) throw err;
      error = constraintError;
    }
  }
  return res.status(400).render("ai_audit_edit", {
    data: { ...req.body, id },
    models: db.prepare(SQL.listModels).all(),
    error
  });
});

// 削除処理
router.post("/delete/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (!id || db.prepare(SQL.deleteById).run({ id }).changes === 0) {
    return res.status(404).render("ai_audit_delete", { data: null, id: req.params.id });
  }
  res.redirect("/ai-audit");
});

module.exports = router;
