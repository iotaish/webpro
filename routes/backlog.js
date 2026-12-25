"use strict";

const express = require("express");
const { openSqliteDb, loadSqlQueries, parseId } = require("../lib/db");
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
  const title = String(data.title ?? "").trim();
  const type = String(data.type ?? "").trim();
  const platform = String(data.platform ?? "").trim();
  const status = String(data.status ?? "").trim() || "未着手";
  const memo = String(data.memo ?? "").trim();
  const yearsStacked = Number(String(data.yearsStacked ?? "").trim() || 0);
  const hoursText = String(data.estimatedHours ?? "").trim();
  const estimatedHours = hoursText === "" ? 10 : Number(hoursText);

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
  const type = String(req.query.type ?? "").trim();
  const status = String(req.query.status ?? "").trim();
  const q = String(req.query.q ?? "").trim();
  const keyword = q.toLowerCase();
  const data = db.prepare(SQL.list).all({
    type,
    status,
    keyword,
    like: `%${keyword}%`
  });

  res.render("backlog", {
    data,
    types: ALLOWED_TYPES,
    statuses: ALLOWED_STATUSES,
    type,
    status,
    q
  });
});

// 新規登録フォーム（※ /:id より前に定義）
router.get("/create", (req, res) => {
  res.redirect("/public/backlog_add.html");
});

// 編集フォーム
router.get("/edit/:id", (req, res) => {
  const id = parseId(req.params.id);
  const detail = id ? db.prepare(SQL.findById).get({ id }) : null;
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
  const id = parseId(req.params.id);
  const detail = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!detail) {
    return res.status(404).render("backlog_delete", { data: null, id: req.params.id });
  }
  res.render("backlog_delete", { data: detail });
});

// 詳細
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  const detail = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!detail) {
    return res.status(404).render("backlog_detail", { data: null, id: req.params.id });
  }
  res.render("backlog_detail", { data: detail });
});

// 新規登録処理
router.post("/", (req, res) => {
  let { error, value } = parseBacklogPayload(req.body);
  if (!error) {
    try {
      db.prepare(SQL.insert).run(value);
      return res.redirect("/backlog");
    } catch (err) {
      if (!err?.message?.includes("UNIQUE constraint failed")) throw err;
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
  const id = parseId(req.params.id);
  const target = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!target) {
    return res.status(404).render("backlog_edit", { data: null, id: req.params.id });
  }
  let { error, value } = parseBacklogPayload(req.body);
  if (!error) {
    try {
      db.prepare(SQL.update).run({ ...value, id });
      return res.redirect(`/backlog/${id}`);
    } catch (err) {
      if (!err?.message?.includes("UNIQUE constraint failed")) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("backlog_edit", {
    data: { ...req.body, id },
    types: ALLOWED_TYPES,
    statuses: ALLOWED_STATUSES,
    error
  });
});

// 削除処理
router.post("/delete/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (!id || db.prepare(SQL.deleteById).run({ id }).changes === 0) {
    return res.status(404).render("backlog_delete", { data: null, id: req.params.id });
  }
  res.redirect("/backlog");
});

module.exports = router;
