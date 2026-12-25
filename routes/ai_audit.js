"use strict";

const express = require("express");
const {
  openSqliteDb,
  loadSqlQueries,
  trimStr,
  parseOptionalNumber,
  parsePositiveIntId,
  findRowById,
  isUniqueConstraintError,
  renderBadRequest
} = require("../lib/db");
const {
  initOlap,
  buildMalloyWhere,
  runMalloyView,
  findAiAuditDetailById
} = require("../lib/olap");
const {
  INITIAL_AI_MODELS,
  INITIAL_AI_AUDITS,
  AI_PLAN_CATALOG
} = require("../lib/seeds");

const router = express.Router();

const { db, exists, filePath } = openSqliteDb("AI_AUDIT_DB_PATH", "ai_audit.db");
initOlap(filePath);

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

const ALLOWED_GRADES = ["Frontier", "Standard", "Mini"];
const ALLOWED_BILLING_CYCLES = ["月額", "年額", "従量のみ"];
const ALLOWED_STATUSES = ["継続中", "要見直し", "解約候補"];
const VERDICT_OPTIONS = [
  { value: "savings", label: "定額がお得（+$0以上）" },
  { value: "api_cheaper", label: "API従量が割安（-$0未満）" }
];
const ALLOWED_VERDICTS = ["savings", "api_cheaper"];
const SORT_OPTIONS = [
  { value: "id_asc", label: "ID 昇順（既定）" },
  { value: "savings_asc", label: "差額 昇順（見直し優先）" },
  { value: "savings_desc", label: "差額 降順（お得順）" },
  { value: "sub_desc", label: "月額換算定額 降順" },
  { value: "api_desc", label: "API理論額 降順" }
];
const SORT_VIEWS = {
  id_asc: "detail_list",
  savings_asc: "detail_by_savings_asc",
  savings_desc: "detail_by_savings_desc",
  sub_desc: "detail_by_sub_desc",
  api_desc: "detail_by_api_desc"
};
const DUP_ERROR = "同じサービス・利用モデル・契約周期の監査データがすでに登録されています。";

function listModels() {
  return db.prepare(SQL.listModels).all();
}

function listProviders() {
  return db.prepare(SQL.listProviders).all().map((row) => row.provider);
}

function parseAiAuditPayload(body) {
  const data = body || {};
  const serviceName = trimStr(data.serviceName);
  const modelId = parsePositiveIntId(data.modelId);
  const billingCycle = trimStr(data.billingCycle);
  const contractFeeUsd = parseOptionalNumber(data.contractFeeUsd, 0);
  const inputTokensM = parseOptionalNumber(data.inputTokensM, 0);
  const outputTokensM = parseOptionalNumber(data.outputTokensM, 0);
  const status = trimStr(data.status) || "継続中";
  const memo = trimStr(data.memo);

  if (!serviceName || !modelId || !billingCycle) {
    return { error: "サービス・プラン名・利用モデル・契約周期は必須です。" };
  }
  const modelExists = db.prepare(SQL.findModelId).get({ id: modelId });
  if (!modelExists) {
    return { error: "指定された利用モデルが存在しません。" };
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

function parseAiAuditQuery(query, providers) {
  const providerFilter = trimStr(query.provider);
  const gradeFilter = trimStr(query.grade);
  const billingCycleFilter = trimStr(query.billingCycle);
  const statusFilter = trimStr(query.status);
  const verdictFilter = trimStr(query.verdict);
  const rawSort = trimStr(query.sort);
  const sort = Object.hasOwn(SORT_VIEWS, rawSort) ? rawSort : "id_asc";
  const detailView = SORT_VIEWS[sort];
  const rawQ = trimStr(query.q);
  const invalidFilter =
    (providerFilter && !providers.includes(providerFilter)) ||
    (gradeFilter && !ALLOWED_GRADES.includes(gradeFilter)) ||
    (billingCycleFilter && !ALLOWED_BILLING_CYCLES.includes(billingCycleFilter)) ||
    (statusFilter && !ALLOWED_STATUSES.includes(statusFilter)) ||
    (verdictFilter && !ALLOWED_VERDICTS.includes(verdictFilter));

  return {
    providerFilter,
    gradeFilter,
    billingCycleFilter,
    statusFilter,
    verdictFilter,
    sort,
    detailView,
    rawQ,
    invalidFilter
  };
}

// 一覧・多軸絞り込み・並び替え・クロス集計
router.get("/", async (req, res, next) => {
  try {
    const providers = listProviders();
    const filters = parseAiAuditQuery(req.query, providers);
    let rows = [];
    let summary = { itemCount: 0, totalSubUsd: 0, totalApiUsd: 0, totalSavingsUsd: 0 };
    let crossSummary = [];

    if (!filters.invalidFilter) {
      const whereClause = buildMalloyWhere(filters);
      const [detailRows, summaryRows, crossRows] = await Promise.all([
        runMalloyView(filters.detailView, whereClause),
        runMalloyView("summary", whereClause),
        runMalloyView("cross_summary", whereClause)
      ]);
      rows = detailRows;
      summary = summaryRows[0] || summary;
      crossSummary = crossRows;
    }

    res.render("ai_audit", {
      data: rows,
      summary,
      crossSummary,
      planCatalog: AI_PLAN_CATALOG,
      providers,
      grades: ALLOWED_GRADES,
      billingCycles: ALLOWED_BILLING_CYCLES,
      statuses: ALLOWED_STATUSES,
      verdicts: VERDICT_OPTIONS,
      sortOptions: SORT_OPTIONS,
      provider: filters.providerFilter,
      grade: filters.gradeFilter,
      billingCycle: filters.billingCycleFilter,
      status: filters.statusFilter,
      verdict: filters.verdictFilter,
      sort: filters.sort,
      q: filters.rawQ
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
    const detail = await findAiAuditDetailById(req.params.id);
    if (!detail) {
      return res.status(404).render("ai_audit_edit", { data: null, id: req.params.id });
    }
    res.render("ai_audit_edit", {
      data: detail,
      models: listModels(),
      billingCycles: ALLOWED_BILLING_CYCLES,
      statuses: ALLOWED_STATUSES,
      error: null
    });
  } catch (err) {
    next(err);
  }
});

// 削除確認
router.get("/delete/:id", async (req, res, next) => {
  try {
    const detail = await findAiAuditDetailById(req.params.id);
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
    const detail = await findAiAuditDetailById(req.params.id);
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
  const parsed = parseAiAuditPayload(req.body);
  let error = parsed.error || null;
  if (!error) {
    try {
      db.prepare(SQL.insertAudit).run(parsed.value);
      return res.redirect("/ai-audit");
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      error = DUP_ERROR;
    }
  }
  return renderBadRequest(res, error, "/ai-audit/create", "/ai-audit");
});

// 更新処理
router.post("/update/:id", (req, res) => {
  const target = findRowById(db, SQL.findRawById, req.params.id);
  if (!target) {
    return res.status(404).render("ai_audit_edit", { data: null, id: req.params.id });
  }
  const parsed = parseAiAuditPayload(req.body);
  let error = parsed.error || null;
  if (!error) {
    try {
      db.prepare(SQL.update).run({ ...parsed.value, id: target.id });
      return res.redirect(`/ai-audit/${target.id}`);
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("ai_audit_edit", {
    data: { ...req.body, id: target.id },
    models: listModels(),
    billingCycles: ALLOWED_BILLING_CYCLES,
    statuses: ALLOWED_STATUSES,
    error
  });
});

// 削除処理
router.post("/delete/:id", (req, res) => {
  const target = findRowById(db, SQL.findRawById, req.params.id);
  if (!target) {
    return res.status(404).render("ai_audit_delete", { data: null, id: req.params.id });
  }
  db.prepare(SQL.deleteById).run({ id: target.id });
  res.redirect("/ai-audit");
});

module.exports = router;
