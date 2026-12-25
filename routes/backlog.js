"use strict";

const express = require("express");
const {
  openSqliteDb,
  loadSqlQueries,
  trimStr,
  parseOptionalNumber,
  findRowById,
  isUniqueConstraintError
} = require("../lib/db");
const { INITIAL_BACKLOG } = require("../lib/seeds");

const router = express.Router();

const { db, exists } = openSqliteDb("BACKLOG_DB_PATH", "backlog.db");
const SQL = loadSqlQueries("backlog.sql");

db.exec(SQL.createTable);
if (!exists) {
  const insert = db.prepare(SQL.insert);
  for (const item of INITIAL_BACKLOG) {
    insert.run(item);
  }
}

const ALLOWED_TYPES = ["ゲーム", "書籍"];
const ALLOWED_STATUSES = ["未着手", "進行中", "完了", "断念"];
const DUP_ERROR = "同じタイトル・種別・媒体のアイテムがすでに登録されています。";

function parseBacklogPayload(body) {
  const data = body || {};
  const title = trimStr(data.title);
  const type = trimStr(data.type);
  const platform = trimStr(data.platform);
  const status = trimStr(data.status) || "未着手";
  const memo = trimStr(data.memo);
  const yearsStacked = parseOptionalNumber(data.yearsStacked, 0);
  const estimatedHours = parseOptionalNumber(data.estimatedHours, 10);

  if (!title || !type || !platform) {
    return { error: "タイトル・種別・媒体/プラットフォームは必須です。" };
  }
  if (!ALLOWED_TYPES.includes(type)) {
    return { error: "種別は ゲーム / 書籍 のいずれかを指定してください。" };
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    return { error: "ステータスは 未着手 / 進行中 / 完了 / 断念 のいずれかを指定してください。" };
  }
  if (!Number.isInteger(yearsStacked) || yearsStacked < 0 || yearsStacked > 50) {
    return { error: "積み年数は 0〜50 の整数で指定してください。" };
  }
  if (!Number.isInteger(estimatedHours) || estimatedHours < 1 || estimatedHours > 1000) {
    return { error: "想定所要時間は 1〜1000 の整数で指定してください。" };
  }

  return {
    value: { title, type, platform, yearsStacked, estimatedHours, status, memo }
  };
}

// 一覧・絞り込み
router.get("/", (req, res) => {
  const typeFilter = trimStr(req.query.type);
  const statusFilter = trimStr(req.query.status);
  const rawQ = trimStr(req.query.q);
  const keyword = rawQ.toLowerCase();
  const rows = db.prepare(SQL.list).all({
    type: typeFilter,
    status: statusFilter,
    keyword,
    like: `%${keyword}%`
  });

  res.render("backlog", {
    data: rows,
    types: ALLOWED_TYPES,
    statuses: ALLOWED_STATUSES,
    type: typeFilter,
    status: statusFilter,
    q: rawQ
  });
});

// 新規登録フォーム（※ /:id より前に定義）
router.get("/create", (req, res) => {
  res.redirect("/public/backlog_add.html");
});

// 編集フォーム
router.get("/edit/:id", (req, res) => {
  const detail = findRowById(db, SQL.findById, req.params.id);
  if (!detail) {
    return res.status(404).render("backlog_edit", { data: null, id: req.params.id });
  }
  res.render("backlog_edit", {
    data: detail,
    types: ALLOWED_TYPES,
    statuses: ALLOWED_STATUSES,
    error: null
  });
});

// 削除確認
router.get("/delete/:id", (req, res) => {
  const detail = findRowById(db, SQL.findById, req.params.id);
  if (!detail) {
    return res.status(404).render("backlog_delete", { data: null, id: req.params.id });
  }
  res.render("backlog_delete", { data: detail });
});

// 詳細
router.get("/:id", (req, res) => {
  const detail = findRowById(db, SQL.findById, req.params.id);
  if (!detail) {
    return res.status(404).render("backlog_detail", { data: null, id: req.params.id });
  }
  res.render("backlog_detail", { data: detail });
});

// 新規登録処理
router.post("/", (req, res) => {
  const parsed = parseBacklogPayload(req.body);
  let error = parsed.error || null;
  if (!error) {
    try {
      db.prepare(SQL.insert).run(parsed.value);
      return res.redirect("/backlog");
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("error", {
    error,
    backUrl: "/backlog/create",
    listUrl: "/backlog",
    active: "backlog"
  });
});

// 更新処理
router.post("/update/:id", (req, res) => {
  const target = findRowById(db, SQL.findById, req.params.id);
  if (!target) {
    return res.status(404).render("backlog_edit", { data: null, id: req.params.id });
  }
  const parsed = parseBacklogPayload(req.body);
  let error = parsed.error || null;
  if (!error) {
    try {
      db.prepare(SQL.update).run({ ...parsed.value, id: target.id });
      return res.redirect(`/backlog/${target.id}`);
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("backlog_edit", {
    data: { ...req.body, id: target.id },
    types: ALLOWED_TYPES,
    statuses: ALLOWED_STATUSES,
    error
  });
});

// 削除処理
router.post("/delete/:id", (req, res) => {
  const target = findRowById(db, SQL.findById, req.params.id);
  if (!target) {
    return res.status(404).render("backlog_delete", { data: null, id: req.params.id });
  }
  db.prepare(SQL.deleteById).run({ id: target.id });
  res.redirect("/backlog");
});

module.exports = router;
