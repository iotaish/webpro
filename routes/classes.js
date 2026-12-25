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
  const course = trimStr(data.course);
  const day = trimStr(data.day);
  const period = trimStr(data.period);
  const room = trimStr(data.room);
  const teacher = trimStr(data.teacher);
  const memo = trimStr(data.memo);
  const credits = parseOptionalNumber(data.credits, 2);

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
  const dayFilter = trimStr(req.query.day);
  const rawQ = trimStr(req.query.q);
  const keyword = rawQ.toLowerCase();
  const rows = db.prepare(SQL.list).all({
    day: dayFilter,
    keyword,
    like: `%${keyword}%`
  });

  res.render("classes", {
    data: rows,
    days: ALLOWED_DAYS,
    day: dayFilter,
    q: rawQ
  });
});

// 新規登録フォーム（※ /:id より前に定義）
router.get("/create", (req, res) => {
  res.redirect("/public/classes_add.html");
});

// 編集フォーム
router.get("/edit/:id", (req, res) => {
  const detail = findRowById(db, SQL.findById, req.params.id);
  if (!detail) {
    return res.status(404).render("classes_edit", { data: null, id: req.params.id });
  }
  res.render("classes_edit", { data: detail, days: ALLOWED_DAYS, error: null });
});

// 削除確認
router.get("/delete/:id", (req, res) => {
  const detail = findRowById(db, SQL.findById, req.params.id);
  if (!detail) {
    return res.status(404).render("classes_delete", { data: null, id: req.params.id });
  }
  res.render("classes_delete", { data: detail });
});

// 詳細
router.get("/:id", (req, res) => {
  const detail = findRowById(db, SQL.findById, req.params.id);
  if (!detail) {
    return res.status(404).render("classes_detail", { data: null, id: req.params.id });
  }
  res.render("classes_detail", { data: detail });
});

// 新規登録処理
router.post("/", (req, res) => {
  const parsed = parseClassPayload(req.body);
  let error = parsed.error || null;
  if (!error) {
    try {
      db.prepare(SQL.insert).run(parsed.value);
      return res.redirect("/classes");
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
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
  const target = findRowById(db, SQL.findById, req.params.id);
  if (!target) {
    return res.status(404).render("classes_edit", { data: null, id: req.params.id });
  }
  const parsed = parseClassPayload(req.body);
  let error = parsed.error || null;
  if (!error) {
    try {
      db.prepare(SQL.update).run({ ...parsed.value, id: target.id });
      return res.redirect(`/classes/${target.id}`);
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      error = DUP_ERROR;
    }
  }
  return res.status(400).render("classes_edit", {
    data: { ...req.body, id: target.id },
    days: ALLOWED_DAYS,
    error
  });
});

// 削除処理
router.post("/delete/:id", (req, res) => {
  const target = findRowById(db, SQL.findById, req.params.id);
  if (!target) {
    return res.status(404).render("classes_delete", { data: null, id: req.params.id });
  }
  db.prepare(SQL.deleteById).run({ id: target.id });
  res.redirect("/classes");
});

module.exports = router;
