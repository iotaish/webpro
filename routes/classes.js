"use strict";

const express = require("express");
const { openSqliteDb, loadSqlQueries, parseId } = require("../lib/db");
const { INITIAL_CLASSES } = require("../lib/seeds");

const router = express.Router();

const { db, exists } = openSqliteDb("TIMETABLE_DB_PATH", "timetable.db");
const SQL = loadSqlQueries("classes.sql");

db.exec(SQL.createTable);
if (!exists) {
  const insert = db.prepare(SQL.insert);
  for (const item of INITIAL_CLASSES) {
    insert.run(item);
  }
}

const ALLOWED_DAYS = ["月", "火", "水", "木", "金", "土"];
const DUP_ERROR = "同じ科目名・曜日・時限・教室の授業がすでに登録されています。";

function parseClassPayload(body) {
  const data = body || {};
  const course = String(data.course ?? "").trim();
  const day = String(data.day ?? "").trim();
  const period = String(data.period ?? "").trim();
  const room = String(data.room ?? "").trim();
  const teacher = String(data.teacher ?? "").trim();
  const memo = String(data.memo ?? "").trim();
  const creditsText = String(data.credits ?? "").trim();
  const credits = creditsText === "" ? 2 : Number(creditsText);

  if (!course || !day || !period || !room) {
    return { error: "科目名・曜日・時限・教室は必須です。" };
  }
  if (!ALLOWED_DAYS.includes(day)) {
    return { error: "曜日は 月〜土 のいずれかを指定してください。" };
  }
  if (!Number.isInteger(credits) || credits < 1 || credits > 10) {
    return { error: "単位数は 1〜10 の整数で指定してください。" };
  }

  return {
    value: { course, day, period, room, teacher, credits, memo }
  };
}

// 一覧・絞り込み
router.get("/", (req, res) => {
  const day = String(req.query.day ?? "").trim();
  const q = String(req.query.q ?? "").trim();
  const keyword = q.toLowerCase();
  const data = db.prepare(SQL.list).all({
    day,
    keyword,
    like: `%${keyword}%`
  });

  res.render("classes", {
    data,
    days: ALLOWED_DAYS,
    day,
    q
  });
});

// 新規登録フォーム（※ /:id より前に定義）
router.get("/create", (req, res) => {
  res.redirect("/public/classes_add.html");
});

// 編集フォーム
router.get("/edit/:id", (req, res) => {
  const id = parseId(req.params.id);
  const detail = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!detail) {
    return res.status(404).render("classes_edit", { data: null, id: req.params.id });
  }
  res.render("classes_edit", { data: detail, days: ALLOWED_DAYS, error: null });
});

// 削除確認
router.get("/delete/:id", (req, res) => {
  const id = parseId(req.params.id);
  const detail = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!detail) {
    return res.status(404).render("classes_delete", { data: null, id: req.params.id });
  }
  res.render("classes_delete", { data: detail });
});

// 詳細
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  const detail = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!detail) {
    return res.status(404).render("classes_detail", { data: null, id: req.params.id });
  }
  res.render("classes_detail", { data: detail });
});

// 新規登録処理
router.post("/", (req, res) => {
  let { error, value } = parseClassPayload(req.body);
  if (!error) {
    try {
      db.prepare(SQL.insert).run(value);
      return res.redirect("/classes");
    } catch (err) {
      if (!err?.message?.includes("UNIQUE constraint failed")) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("error", {
    error,
    backUrl: "/classes/create",
    listUrl: "/classes",
    active: "classes"
  });
});

// 更新処理
router.post("/update/:id", (req, res) => {
  const id = parseId(req.params.id);
  const target = id ? db.prepare(SQL.findById).get({ id }) : null;
  if (!target) {
    return res.status(404).render("classes_edit", { data: null, id: req.params.id });
  }
  let { error, value } = parseClassPayload(req.body);
  if (!error) {
    try {
      db.prepare(SQL.update).run({ ...value, id });
      return res.redirect(`/classes/${id}`);
    } catch (err) {
      if (!err?.message?.includes("UNIQUE constraint failed")) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("classes_edit", {
    data: { ...req.body, id },
    days: ALLOWED_DAYS,
    error
  });
});

// 削除処理
router.post("/delete/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (!id || db.prepare(SQL.deleteById).run({ id }).changes === 0) {
    return res.status(404).render("classes_delete", { data: null, id: req.params.id });
  }
  res.redirect("/classes");
});

module.exports = router;
