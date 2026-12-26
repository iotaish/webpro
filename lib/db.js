"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const ROOT_DIR = path.join(__dirname, "..");

function openSqliteDb(envKey, defaultFilename) {
  const filePath = process.env[envKey] || path.join(ROOT_DIR, "data", defaultFilename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const exists = fs.existsSync(filePath);
  const db = new DatabaseSync(filePath);
  db.exec("PRAGMA foreign_keys = ON;");
  return { db, exists };
}

function loadSqlQueries(filename) {
  const raw = fs.readFileSync(path.join(ROOT_DIR, "sql", filename), "utf8");
  const queries = {};
  for (const block of raw.split(/^--\s*name:\s*/m).slice(1)) {
    const [name, ...lines] = block.split(/\r?\n/);
    queries[name.trim()] = lines.join("\n").trim();
  }
  return queries;
}

function parseId(raw) {
  const id = Number(raw);
  return /^[1-9]\d*$/.test(String(raw)) && Number.isSafeInteger(id) ? id : null;
}

function escapeLike(raw) {
  return String(raw ?? "").replace(/[\\%_]/g, "\\$&");
}

module.exports = {
  openSqliteDb,
  loadSqlQueries,
  parseId,
  escapeLike
};
