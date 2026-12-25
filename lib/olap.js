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
let olapModelPromise = null;

function escapeMalloyLiteral(value) {
  return `'${String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")}'`;
}

async function loadOlapModel() {
  try {
    await olapConn.runSQL("LOAD sqlite;");
  } catch {
    await olapConn.runSQL("INSTALL sqlite; LOAD sqlite;");
  }
  const dbPath = process.env.AI_AUDIT_DB_PATH || path.join(__dirname, "..", "data", "ai_audit.db");
  const escapedPath = dbPath.replace(/'/g, "''");
  await olapConn.runSQL(
    `ATTACH '${escapedPath}' AS sqlite_db (TYPE SQLITE, READ_ONLY);\n` +
    "CREATE OR REPLACE VIEW ai_models AS SELECT * FROM sqlite_db.ai_models;\n" +
    "CREATE OR REPLACE VIEW ai_audits AS SELECT * FROM sqlite_db.ai_audits;"
  );
  return olapRuntime.loadModel(AI_AUDIT_MALLOY);
}

function buildMalloyWhere({ provider, grade, billingCycle, status, verdict, q }) {
  const clauses = [];
  if (provider) {
    clauses.push(`ai_models.provider = ${escapeMalloyLiteral(provider)}`);
  }
  if (grade) {
    clauses.push(`ai_models.grade = ${escapeMalloyLiteral(grade)}`);
  }
  if (billingCycle) {
    clauses.push(`billingCycle = ${escapeMalloyLiteral(billingCycle)}`);
  }
  if (status) {
    clauses.push(`status = ${escapeMalloyLiteral(status)}`);
  }
  if (verdict) {
    clauses.push(`costVerdict = ${escapeMalloyLiteral(verdict)}`);
  }
  if (q) {
    const likePattern = escapeMalloyLiteral(`%${q.toLowerCase()}%`);
    clauses.push(
      `(lower(serviceName) ~ ${likePattern} or lower(ai_models.modelName) ~ ${likePattern} or lower(ai_models.provider) ~ ${likePattern} or lower(memo) ~ ${likePattern})`
    );
  }
  return clauses.join(" and ");
}

async function runMalloyView(viewName, whereClause) {
  if (!olapModelPromise) {
    olapModelPromise = loadOlapModel().catch((err) => {
      olapModelPromise = null;
      throw err;
    });
  }
  const model = await olapModelPromise;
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

module.exports = {
  olapConn,
  buildMalloyWhere,
  runMalloyView,
  findAiAuditDetailById
};
