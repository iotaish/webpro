"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const ROOT_DIR = path.join(__dirname, "..");

const APP_NAV_KEYS = {
  "/classes": "classes",
  "/backlog": "backlog",
  "/ai-audit": "ai-audit"
};

function openSqliteDb(envKey, defaultFilename) {
  const filePath = process.env[envKey] || path.join(ROOT_DIR, "data", defaultFilename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const exists = fs.existsSync(filePath);
  const db = new DatabaseSync(filePath);
  return { db, exists, filePath };
}

function loadSqlQueries(filename) {
  const raw = fs.readFileSync(path.join(ROOT_DIR, "sql", filename), "utf8");
  const queries = {};
  let currentName = null;
  let buffer = [];
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^--\s*name:\s*(\w+)\s*$/);
    if (match) {
      if (currentName) {
        queries[currentName] = buffer.join("\n").trim();
      }
      currentName = match[1];
      buffer = [];
    } else if (currentName) {
      buffer.push(line);
    }
  }
  if (currentName) {
    queries[currentName] = buffer.join("\n").trim();
  }
  return queries;
}

function trimStr(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseOptionalNumber(raw, fallback) {
  if (raw === undefined || raw === null) {
    return fallback;
  }
  if (typeof raw === "boolean") {
    return NaN;
  }
  if (typeof raw === "string" && raw.trim() === "") {
    return fallback;
  }
  return Number(raw);
}

function parsePositiveIntId(raw) {
  if (typeof raw === "string") {
    if (!/^[1-9]\d*$/.test(raw)) {
      return null;
    }
    const id = Number(raw);
    return Number.isSafeInteger(id) ? id : null;
  }
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  return null;
}

function findRowById(db, sql, rawId) {
  const id = parsePositiveIntId(rawId);
  if (!id) {
    return null;
  }
  return db.prepare(sql).get({ id }) || null;
}

function isUniqueConstraintError(err) {
  return Boolean(err && String(err.message).includes("UNIQUE constraint failed"));
}

function activeNavFromUrl(listUrl) {
  return APP_NAV_KEYS[listUrl] || "";
}

function renderBadRequest(res, error, backUrl, listUrl) {
  return res.status(400).render("error", {
    error,
    backUrl,
    listUrl,
    active: activeNavFromUrl(listUrl)
  });
}

module.exports = {
  openSqliteDb,
  loadSqlQueries,
  trimStr,
  parseOptionalNumber,
  parsePositiveIntId,
  findRowById,
  isUniqueConstraintError,
  activeNavFromUrl,
  renderBadRequest
};
