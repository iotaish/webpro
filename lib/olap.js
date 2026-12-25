"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { SingleConnectionRuntime } = require("@malloydata/malloy");
const { DuckDBConnection } = require("@malloydata/db-duckdb");
const { parsePositiveIntId } = require("./db");

const AI_AUDIT_MALLOY = fs.readFileSync(
  path.join(__dirname, "..", "malloy", "ai_audit.malloy"),
  "utf8"
);

const olapConn = new DuckDBConnection({ name: "duckdb", databasePath: ":memory:" });
const olapRuntime = new SingleConnectionRuntime({ connection: olapConn });
let attachedDbPath = null;
let olapModelPromise = null;

function initOlap(sqliteDbPath) {
  attachedDbPath = sqliteDbPath;
}

function escapeMalloyLiteral(value) {
  return `'${String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")}'`;
}

async function createOlapModel() {
  try {
    await olapConn.runSQL("LOAD sqlite;");
  } catch {
    await olapConn.runSQL("INSTALL sqlite; LOAD sqlite;");
  }
  const escapedPath = attachedDbPath.replace(/'/g, "''");
  await olapConn.runSQL(
    `ATTACH '${escapedPath}' AS sqlite_db (TYPE SQLITE, READ_ONLY);\n` +
    "CREATE OR REPLACE VIEW ai_models AS SELECT * FROM sqlite_db.ai_models;\n" +
    "CREATE OR REPLACE VIEW ai_audits AS SELECT * FROM sqlite_db.ai_audits;"
  );
  return olapRuntime.loadModel(AI_AUDIT_MALLOY);
}

function ensureOlapModel() {
  if (!olapModelPromise) {
    olapModelPromise = createOlapModel().catch((err) => {
      olapModelPromise = null;
      throw err;
    });
  }
  return olapModelPromise;
}

function buildMalloyWhere({
  providerFilter,
  gradeFilter,
  billingCycleFilter,
  statusFilter,
  verdictFilter,
  rawQ
}) {
  const clauses = [];
  if (providerFilter) {
    clauses.push(`ai_models.provider = ${escapeMalloyLiteral(providerFilter)}`);
  }
  if (gradeFilter) {
    clauses.push(`ai_models.grade = ${escapeMalloyLiteral(gradeFilter)}`);
  }
  if (billingCycleFilter) {
    clauses.push(`billingCycle = ${escapeMalloyLiteral(billingCycleFilter)}`);
  }
  if (statusFilter) {
    clauses.push(`status = ${escapeMalloyLiteral(statusFilter)}`);
  }
  if (verdictFilter) {
    clauses.push(`costVerdict = ${escapeMalloyLiteral(verdictFilter)}`);
  }
  if (rawQ) {
    const likePattern = escapeMalloyLiteral(`%${rawQ.toLowerCase()}%`);
    clauses.push(
      `(lower(serviceName) ~ ${likePattern} or lower(ai_models.modelName) ~ ${likePattern} or lower(ai_models.provider) ~ ${likePattern} or lower(memo) ~ ${likePattern})`
    );
  }
  return clauses.join(" and ");
}

async function runMalloyView(viewName, whereClause) {
  const model = await ensureOlapModel();
  const query = whereClause
    ? `run: ai_audits -> { where: ${whereClause} } + ${viewName}`
    : `run: ai_audits -> ${viewName}`;
  const result = await model.loadQuery(query).run({ rowLimit: 10000 });
  return result.data.toObject();
}

async function findAiAuditDetailById(rawId) {
  const id = parsePositiveIntId(rawId);
  if (!id) {
    return null;
  }
  const rows = await runMalloyView("detail_list", `id = ${id}`);
  return rows[0] || null;
}

function closeOlap() {
  return olapConn.close();
}

module.exports = {
  initOlap,
  buildMalloyWhere,
  runMalloyView,
  findAiAuditDetailById,
  closeOlap
};
