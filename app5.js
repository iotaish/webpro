"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { SingleConnectionRuntime } = require("@malloydata/malloy");
const { DuckDBConnection } = require("@malloydata/db-duckdb");
const express = require("express");
const app = express();

app.set('view engine', 'ejs');
app.use("/public", express.static(__dirname + "/public"));
app.use(express.urlencoded({ extended: true }));

app.get("/hello1", (req, res) => {
  const message1 = "Hello world";
  const message2 = "Bon jour";
  res.render('show', { greet1: message1, greet2: message2 });
});

app.get("/hello2", (req, res) => {
  res.render('show', { greet1: "Hello world", greet2: "Bon jour" });
});

app.get("/icon", (req, res) => {
  res.render('icon', { filename: "./public/Apple_logo_black.svg", alt: "Apple Logo" });
});

app.get("/omikuji1", (req, res) => {
  const num = Math.floor(Math.random() * 6 + 1);
  let luck = '';
  if (num == 1) luck = '大吉';
  else if (num == 2) luck = '中吉';

  res.send('今日の運勢は' + luck + 'です');
});

app.get("/omikuji2", (req, res) => {
  const num = Math.floor(Math.random() * 6 + 1);
  let luck = '';
  if (num == 1) luck = '大吉';
  else if (num == 2) luck = '中吉';

  res.render('omikuji2', { result: luck });
});

app.get("/janken", (req, res) => {
  let hand = req.query.hand;
  let win = Number(req.query.win);
  let total = Number(req.query.total);
  console.log({ hand, win, total });
  const num = Math.floor(Math.random() * 3 + 1);
  let cpu = '';
  let judgement = '';
  if (num == 1) cpu = 'グー';
  else if (num == 2) cpu = 'チョキ';
  else cpu = 'パー';
  // ここに勝敗の判定を入れる
  // 以下の数行は人間の勝ちの場合の処理なので，
  // 判定に沿ってあいこと負けの処理を追加する
  judgement = '勝ち';
  win += 1;
  total += 1;
  const display = {
    your: hand,
    cpu: cpu,
    judgement: judgement,
    win: win,
    total: total
  }
  res.render('janken', display);
});

app.get("/janken2", (req, res) => {
  let hand = req.query.hand;
  let win = Number(req.query.win) || 0;
  let draw = Number(req.query.draw) || 0;
  let total = Number(req.query.total) || 0;
  console.log({ hand, win, draw, total });
  const num = Math.floor(Math.random() * 3 + 1);
  let cpu = "";
  let judgement = "";
  if (num == 1) cpu = "グー";
  else if (num == 2) cpu = "チョキ";
  else cpu = "パー";

  if (hand === cpu) {
    judgement = "あいこ";
    draw += 1;
  } else if (
    (hand === "グー" && cpu === "チョキ") ||
    (hand === "チョキ" && cpu === "パー") ||
    (hand === "パー" && cpu === "グー")
  ) {
    judgement = "勝ち";
    win += 1;
  } else {
    judgement = "負け";
  }
  total += 1;

  const display = {
    your: hand,
    cpu: cpu,
    judgement: judgement,
    win: win,
    draw: draw,
    total: total,
  };
  res.render("janken2", display);
});

let station = [
  { id:1, code:"JE01", name:"東京駅"},
  { id:2, code:"JE07", name:"舞浜駅"},
  { id:3, code:"JE12", name:"新習志野駅"},
  { id:4, code:"JE13", name:"幕張豊砂駅"},
  { id:5, code:"JE14", name:"海浜幕張駅"},
  { id:6, code:"JE05", name:"新浦安駅"},
];

app.get("/keiyo", (req, res) => {
  // 本来ならここにDBとのやり取りが入る
  res.render('db1', { data: station });
});

app.post("/keiyo_add", (req, res) => {
  const body = req.body || {};
  let id = Number(body.id);
  let code = body.code;
  let name = body.name;
  let newdata = { id: id, code: code, name: name };
  station.push(newdata);
  res.redirect('/keiyo');
});

let station2 = [
  { id:1, code:"JE01", name:"東京駅", change:"総武本線，中央線，etc", passengers:403831, distance:0 },
  { id:2, code:"JE02", name:"八丁堀駅", change:"日比谷線", passengers:31071, distance:1.2 },
  { id:3, code:"JE05", name:"新木場駅", change:"有楽町線，りんかい線", passengers:67206, distance:7.4 },
  { id:4, code:"JE07", name:"舞浜駅", change:"舞浜リゾートライン", passengers:76156,distance:12.7 },
  { id:5, code:"JE12", name:"新習志野駅", change:"", passengers:11655, distance:28.3 },
  { id:6, code:"JE18", name:"千葉みなと駅", change:"千葉都市モノレール", passengers:16602, distance:39.0 },
  { id:7, code:null, name:"蘇我駅", change:"内房線，外房線", passengers:31328, distance:43.0 },
];

function findKeiyo2Index(raw) {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
    return -1;
  }
  const index = Number(raw);
  return Number.isInteger(index) && index >= 0 && index < station2.length ? index : -1;
}

function renderKeiyo2NotFound(res) {
  return res.status(404).render("error", {
    title: "駅が見つかりません",
    error: "指定された駅データは存在しません。",
    backUrl: null,
    listUrl: "/keiyo2"
  });
}

app.get("/keiyo2", (req, res) => {
  // 本来ならここにDBとのやり取りが入る
  res.render('keiyo2', { data: station2 });
});

app.get("/keiyo2/create", (req, res) => {
  res.redirect('/public/keiyo2_new.html');
});

app.get("/keiyo2/:number", (req, res) => {
  // 本来ならここにDBとのやり取りが入る
  const index = findKeiyo2Index(req.params.number);
  if (index === -1) {
    return renderKeiyo2NotFound(res);
  }
  const detail = station2[index];
  res.render('keiyo2_detail', { id: req.params.number, data: detail });
});

app.get("/keiyo2/delete/:number", (req, res) => {
  // 本来は削除の確認ページを表示する
  // 本来は削除する番号が存在するか厳重にチェックする
  // 本来ならここにDBとのやり取りが入る
  const index = findKeiyo2Index(req.params.number);
  if (index === -1) {
    return renderKeiyo2NotFound(res);
  }
  station2.splice(index, 1);
  res.redirect('/keiyo2');
});

app.post("/keiyo2", (req, res) => {
  // 本来ならここにDBとのやり取りが入る
  const body = req.body || {};
  const id = station2.length + 1;
  const code = body.code;
  const name = body.name;
  const change = body.change;
  const passengers = body.passengers;
  const distance = body.distance;
  station2.push({ id: id, code: code, name: name, change: change, passengers: passengers, distance: distance });
  console.log(station2);
  res.render('keiyo2', { data: station2 });
});

app.get("/keiyo2/edit/:number", (req, res) => {
  // 本来ならここにDBとのやり取りが入る
  const index = findKeiyo2Index(req.params.number);
  if (index === -1) {
    return renderKeiyo2NotFound(res);
  }
  const detail = station2[index];
  res.render('keiyo2_edit', { id: req.params.number, data: detail });
});

app.post("/keiyo2/update/:number", (req, res) => {
  // 本来は変更する番号が存在するか，各項目が正しいか厳重にチェックする
  // 本来ならここにDBとのやり取りが入る
  const index = findKeiyo2Index(req.params.number);
  if (index === -1) {
    return renderKeiyo2NotFound(res);
  }
  const body = req.body || {};
  station2[index].code = body.code;
  station2[index].name = body.name;
  station2[index].change = body.change;
  station2[index].passengers = body.passengers;
  station2[index].distance = body.distance;
  console.log(station2);
  res.redirect('/keiyo2');
});

function openSqliteDb(envKey, defaultFilename) {
  const filePath = process.env[envKey] || path.join(__dirname, "data", defaultFilename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const exists = fs.existsSync(filePath);
  const database = new DatabaseSync(filePath);
  return { db: database, exists };
}

function loadSqlQueries(filename) {
  const raw = fs.readFileSync(path.join(__dirname, "sql", filename), "utf8");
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

function parsePositiveIntId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderBadRequest(res, error, backUrl, listUrl) {
  return res.status(400).render("error", { error, backUrl, listUrl });
}

function isUniqueConstraintError(err) {
  return Boolean(err && String(err.message).includes("UNIQUE constraint failed"));
}

const { db, exists: dbExists } = openSqliteDb("TIMETABLE_DB_PATH", "timetable.db");

const INITIAL_CLASSES = [
  {
    course: "キャリアデザイン１",
    day: "月",
    period: "1-2限",
    room: "1231",
    teacher: "",
    credits: 2,
    memo: "１２号館３階教室兼実習室１（情報工学科）"
  },
  {
    course: "データ通信",
    day: "火",
    period: "1-2限",
    room: "3212",
    teacher: "",
    credits: 2,
    memo: "３２１２演習室（情報工学科・インターネット系科目）"
  },
  {
    course: "データサイエンス",
    day: "火",
    period: "6-7限",
    room: "3212",
    teacher: "",
    credits: 2,
    memo: "３２１２演習室（情報工学科）"
  },
  {
    course: "アジャイルワーク１",
    day: "水",
    period: "5-8限",
    room: "7212",
    teacher: "",
    credits: 2,
    memo: "７２２演習室（情報工学科・プログラミング演習１）"
  },
  {
    course: "微分積分",
    day: "木",
    period: "2-3限",
    room: "8108",
    teacher: "",
    credits: 2,
    memo: "８１０８講義室（情報工学科 aクラス）"
  },
  {
    course: "Webプログラミング",
    day: "金",
    period: "3-4限",
    room: "7104",
    teacher: "須田 博之",
    credits: 2,
    memo: "７１０４演習室　新習志野（Node.js / Express による Web アプリケーション開発）"
  },
  {
    course: "教育原理",
    day: "土",
    period: "6-7限",
    room: "611",
    teacher: "",
    credits: 2,
    memo: "６１１講義室（教職科目）"
  }
];

const CLASS_SQL = loadSqlQueries("classes.sql");

function createClassesTable(database) {
  database.exec(CLASS_SQL.createTable);
}

if (!dbExists) {
  createClassesTable(db);
  const insert = db.prepare(CLASS_SQL.insert);
  for (const item of INITIAL_CLASSES) {
    insert.run(item.course, item.day, item.period, item.room, item.teacher, item.credits, item.memo);
  }
} else {
  const existingCols = new Set(
    db.prepare(CLASS_SQL.tableInfo).all().map((col) => col.name)
  );
  if (existingCols.size === 0) {
    createClassesTable(db);
  } else {
    if (!existingCols.has("teacher")) {
      db.exec(CLASS_SQL.addTeacherColumn);
    }
    if (!existingCols.has("credits")) {
      db.exec(CLASS_SQL.addCreditsColumn);
    }
    if (!existingCols.has("memo")) {
      db.exec(CLASS_SQL.addMemoColumn);
    }
    try {
      db.exec(CLASS_SQL.ensureUniqueIndex);
    } catch {}
  }
}

const ALLOWED_CLASS_DAYS = ["月", "火", "水", "木", "金", "土"];

function findClassById(rawId) {
  const id = parsePositiveIntId(rawId);
  return id ? db.prepare(CLASS_SQL.findById).get(id) : null;
}

function parseClassPayload(body) {
  const data = body || {};
  const course = typeof data.course === "string" ? data.course.trim() : "";
  const day = typeof data.day === "string" ? data.day.trim() : "";
  const period = typeof data.period === "string" ? data.period.trim() : "";
  const room = typeof data.room === "string" ? data.room.trim() : "";
  const teacher = typeof data.teacher === "string" ? data.teacher.trim() : "";
  const memo = typeof data.memo === "string" ? data.memo.trim() : "";
  const creditsRaw = data.credits === undefined || data.credits === "" ? 2 : Number(data.credits);

  if (!course || !day || !period || !room) {
    return { error: "科目名・曜日・時限・教室は必須です。" };
  }
  if (!ALLOWED_CLASS_DAYS.includes(day)) {
    return { error: "曜日は 月〜土 のいずれかを指定してください。" };
  }
  if (!Number.isInteger(creditsRaw) || creditsRaw < 1 || creditsRaw > 10) {
    return { error: "単位数は 1〜10 の整数で指定してください。" };
  }

  return {
    value: {
      course,
      day,
      period,
      room,
      teacher,
      credits: creditsRaw,
      memo
    }
  };
}

app.get("/classes", (req, res) => {
  const dayFilter = typeof req.query.day === "string" ? req.query.day.trim() : "";
  const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const keyword = rawQ.toLowerCase();
  const likePattern = `%${keyword}%`;

  const rows = db.prepare(CLASS_SQL.list).all(
    dayFilter, dayFilter,
    keyword, likePattern, likePattern, likePattern, likePattern
  );

  res.render("classes", {
    data: rows,
    days: ALLOWED_CLASS_DAYS,
    day: dayFilter,
    q: typeof req.query.q === "string" ? req.query.q.trim() : ""
  });
});

app.get("/classes/create", (req, res) => {
  res.redirect("/public/classes_add.html");
});

app.get("/classes/edit/:id", (req, res) => {
  const detail = findClassById(req.params.id);
  if (!detail) {
    return res.status(404).render("classes_edit", { data: null, id: req.params.id, days: ALLOWED_CLASS_DAYS, error: null });
  }
  res.render("classes_edit", { data: detail, days: ALLOWED_CLASS_DAYS, error: null });
});

app.get("/classes/delete/:id", (req, res) => {
  const detail = findClassById(req.params.id);
  if (!detail) {
    return res.status(404).render("classes_delete", { data: null, id: req.params.id });
  }
  res.render("classes_delete", { data: detail });
});

app.get("/classes/:id", (req, res) => {
  const detail = findClassById(req.params.id);
  if (!detail) {
    return res.status(404).render("classes_detail", { data: null, id: req.params.id, days: ALLOWED_CLASS_DAYS });
  }
  res.render("classes_detail", { data: detail, days: ALLOWED_CLASS_DAYS });
});

app.post("/classes", (req, res) => {
  const parsed = parseClassPayload(req.body);
  if (parsed.error) {
    return renderBadRequest(res, parsed.error, "/classes/create", "/classes");
  }
  const v = parsed.value;
  try {
    db.prepare(CLASS_SQL.insert).run(
      v.course, v.day, v.period, v.room, v.teacher, v.credits, v.memo
    );
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return renderBadRequest(res, "同じ科目名・曜日・時限・教室の授業がすでに登録されています。", "/classes/create", "/classes");
    }
    throw err;
  }
  res.redirect("/classes");
});

app.post("/classes/update/:id", (req, res) => {
  const target = findClassById(req.params.id);
  if (!target) {
    return res.status(404).render("classes_edit", { data: null, id: req.params.id, days: ALLOWED_CLASS_DAYS, error: null });
  }
  const parsed = parseClassPayload(req.body);
  if (parsed.error) {
    return res.status(400).render("classes_edit", {
      data: { id: target.id, ...req.body },
      days: ALLOWED_CLASS_DAYS,
      error: parsed.error
    });
  }
  const v = parsed.value;
  try {
    db.prepare(CLASS_SQL.update).run(
      v.course, v.day, v.period, v.room, v.teacher, v.credits, v.memo, target.id
    );
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return res.status(400).render("classes_edit", {
        data: { id: target.id, ...req.body },
        days: ALLOWED_CLASS_DAYS,
        error: "同じ科目名・曜日・時限・教室の授業がすでに登録されています。"
      });
    }
    throw err;
  }
  res.redirect(`/classes/${target.id}`);
});

app.post("/classes/delete/:id", (req, res) => {
  const target = findClassById(req.params.id);
  if (!target) {
    return res.status(404).render("classes_delete", { data: null, id: req.params.id });
  }
  db.prepare(CLASS_SQL.deleteById).run(target.id);
  res.redirect("/classes");
});

const { db: backlogDb, exists: backlogDbExists } = openSqliteDb("BACKLOG_DB_PATH", "backlog.db");

function findBacklogById(rawId) {
  const id = parsePositiveIntId(rawId);
  return id ? backlogDb.prepare(BACKLOG_SQL.findById).get(id) : null;
}

const INITIAL_BACKLOG = [
  {
    title: "ゼルダの伝説 ティアーズ オブ ザ キングダム",
    type: "ゲーム",
    platform: "Switch",
    yearsStacked: 1,
    estimatedHours: 80,
    status: "進行中",
    memo: "メインストーリー中盤、空島の探索を進行中"
  },
  {
    title: "リーダブルコード",
    type: "書籍",
    platform: "技術書",
    yearsStacked: 2,
    estimatedHours: 8,
    status: "未着手",
    memo: "変数名・関数分割の設計指針を整理するために購入"
  },
  {
    title: "ELDEN RING",
    type: "ゲーム",
    platform: "PC(Steam)",
    yearsStacked: 2,
    estimatedHours: 100,
    status: "未着手",
    memo: "セール時に購入しまとまった休みに遊ぶ予定"
  },
  {
    title: "Webを支える技術",
    type: "書籍",
    platform: "技術書",
    yearsStacked: 1,
    estimatedHours: 12,
    status: "完了",
    memo: "HTTPメソッドとREST設計の基礎理解のため読了"
  },
  {
    title: "三体",
    type: "書籍",
    platform: "文庫",
    yearsStacked: 3,
    estimatedHours: 15,
    status: "断念",
    memo: "序盤の登場人物・用語の整理で止まったまま別作品へ移行"
  }
];

const BACKLOG_SQL = loadSqlQueries("backlog.sql");

function createBacklogTable(database) {
  database.exec(BACKLOG_SQL.createTable);
}

if (!backlogDbExists) {
  createBacklogTable(backlogDb);
  const insertBacklog = backlogDb.prepare(BACKLOG_SQL.insert);
  for (const item of INITIAL_BACKLOG) {
    insertBacklog.run(
      item.title,
      item.type,
      item.platform,
      item.yearsStacked,
      item.estimatedHours,
      item.status,
      item.memo
    );
  }
} else {
  const existingCols = backlogDb.prepare(BACKLOG_SQL.tableInfo).all();
  if (existingCols.length === 0) {
    createBacklogTable(backlogDb);
  } else {
    try {
      backlogDb.exec(BACKLOG_SQL.ensureUniqueIndex);
    } catch {}
  }
}

const ALLOWED_BACKLOG_TYPES = ["ゲーム", "書籍"];
const ALLOWED_BACKLOG_STATUSES = ["未着手", "進行中", "完了", "断念"];

function parseOptionalInt(raw, fallback) {
  if (raw === undefined || raw === null || raw === "") {
    return fallback;
  }
  if (typeof raw === "boolean") {
    return NaN;
  }
  return Number(raw);
}

function parseBacklogPayload(body) {
  const data = body || {};
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const type = typeof data.type === "string" ? data.type.trim() : "";
  const platform = typeof data.platform === "string" ? data.platform.trim() : "";
  const status = typeof data.status === "string" && data.status.trim() ? data.status.trim() : "未着手";
  const memo = typeof data.memo === "string" ? data.memo.trim() : "";
  const yearsStacked = parseOptionalInt(data.yearsStacked, 0);
  const estimatedHours = parseOptionalInt(data.estimatedHours, 10);

  if (!title || !type || !platform) {
    return { error: "タイトル・種別・媒体/プラットフォームは必須です。" };
  }
  if (!ALLOWED_BACKLOG_TYPES.includes(type)) {
    return { error: "種別は ゲーム / 書籍 のいずれかを指定してください。" };
  }
  if (!ALLOWED_BACKLOG_STATUSES.includes(status)) {
    return { error: "ステータスは 未着手 / 進行中 / 完了 / 断念 のいずれかを指定してください。" };
  }
  if (!Number.isInteger(yearsStacked) || yearsStacked < 0 || yearsStacked > 50) {
    return { error: "積み年数は 0〜50 の整数で指定してください。" };
  }
  if (!Number.isInteger(estimatedHours) || estimatedHours < 1 || estimatedHours > 1000) {
    return { error: "想定所要時間は 1〜1000 の整数で指定してください。" };
  }

  return {
    value: {
      title,
      type,
      platform,
      yearsStacked,
      estimatedHours,
      status,
      memo
    }
  };
}

app.get("/backlog", (req, res) => {
  const typeFilter = typeof req.query.type === "string" ? req.query.type.trim() : "";
  const statusFilter = typeof req.query.status === "string" ? req.query.status.trim() : "";
  const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const keyword = rawQ.toLowerCase();
  const likePattern = `%${keyword}%`;

  const rows = backlogDb.prepare(BACKLOG_SQL.list).all(
    typeFilter, typeFilter,
    statusFilter, statusFilter,
    keyword, likePattern, likePattern, likePattern
  );

  res.render("backlog", {
    data: rows,
    types: ALLOWED_BACKLOG_TYPES,
    statuses: ALLOWED_BACKLOG_STATUSES,
    type: typeFilter,
    status: statusFilter,
    q: typeof req.query.q === "string" ? req.query.q.trim() : ""
  });
});

app.get("/backlog/create", (req, res) => {
  res.redirect("/public/backlog_add.html");
});

app.get("/backlog/edit/:id", (req, res) => {
  const detail = findBacklogById(req.params.id);
  if (!detail) {
    return res.status(404).render("backlog_edit", {
      data: null,
      id: req.params.id,
      types: ALLOWED_BACKLOG_TYPES,
      statuses: ALLOWED_BACKLOG_STATUSES,
      error: null
    });
  }
  res.render("backlog_edit", {
    data: detail,
    types: ALLOWED_BACKLOG_TYPES,
    statuses: ALLOWED_BACKLOG_STATUSES,
    error: null
  });
});

app.get("/backlog/delete/:id", (req, res) => {
  const detail = findBacklogById(req.params.id);
  if (!detail) {
    return res.status(404).render("backlog_delete", { data: null, id: req.params.id });
  }
  res.render("backlog_delete", { data: detail });
});

app.get("/backlog/:id", (req, res) => {
  const detail = findBacklogById(req.params.id);
  if (!detail) {
    return res.status(404).render("backlog_detail", {
      data: null,
      id: req.params.id,
      types: ALLOWED_BACKLOG_TYPES,
      statuses: ALLOWED_BACKLOG_STATUSES
    });
  }
  res.render("backlog_detail", {
    data: detail,
    types: ALLOWED_BACKLOG_TYPES,
    statuses: ALLOWED_BACKLOG_STATUSES
  });
});

app.post("/backlog", (req, res) => {
  const parsed = parseBacklogPayload(req.body);
  if (parsed.error) {
    return renderBadRequest(res, parsed.error, "/backlog/create", "/backlog");
  }
  const v = parsed.value;
  try {
    backlogDb.prepare(BACKLOG_SQL.insert).run(
      v.title, v.type, v.platform, v.yearsStacked, v.estimatedHours, v.status, v.memo
    );
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return renderBadRequest(res, "同じタイトル・種別・媒体のアイテムがすでに登録されています。", "/backlog/create", "/backlog");
    }
    throw err;
  }
  res.redirect("/backlog");
});

app.post("/backlog/update/:id", (req, res) => {
  const target = findBacklogById(req.params.id);
  if (!target) {
    return res.status(404).render("backlog_edit", {
      data: null,
      id: req.params.id,
      types: ALLOWED_BACKLOG_TYPES,
      statuses: ALLOWED_BACKLOG_STATUSES,
      error: null
    });
  }
  const parsed = parseBacklogPayload(req.body);
  if (parsed.error) {
    return res.status(400).render("backlog_edit", {
      data: { id: target.id, ...req.body },
      types: ALLOWED_BACKLOG_TYPES,
      statuses: ALLOWED_BACKLOG_STATUSES,
      error: parsed.error
    });
  }
  const v = parsed.value;
  try {
    backlogDb.prepare(BACKLOG_SQL.update).run(
      v.title, v.type, v.platform, v.yearsStacked, v.estimatedHours, v.status, v.memo, target.id
    );
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return res.status(400).render("backlog_edit", {
        data: { id: target.id, ...req.body },
        types: ALLOWED_BACKLOG_TYPES,
        statuses: ALLOWED_BACKLOG_STATUSES,
        error: "同じタイトル・種別・媒体のアイテムがすでに登録されています。"
      });
    }
    throw err;
  }
  res.redirect(`/backlog/${target.id}`);
});

app.post("/backlog/delete/:id", (req, res) => {
  const target = findBacklogById(req.params.id);
  if (!target) {
    return res.status(404).render("backlog_delete", { data: null, id: req.params.id });
  }
  backlogDb.prepare(BACKLOG_SQL.deleteById).run(target.id);
  res.redirect("/backlog");
});

const { db: aiAuditDb, exists: aiAuditDbExists } = openSqliteDb("AI_AUDIT_DB_PATH", "ai_audit.db");

const INITIAL_AI_MODELS = [
  { provider: "OpenAI", modelName: "GPT-6.2 Astra", grade: "Frontier", inputPricePer1M: 8.0, outputPricePer1M: 40.0 },
  { provider: "OpenAI", modelName: "GPT-6.2 Sol", grade: "Standard", inputPricePer1M: 2.0, outputPricePer1M: 10.0 },
  { provider: "OpenAI", modelName: "GPT-6 Luna", grade: "Mini", inputPricePer1M: 0.1, outputPricePer1M: 0.5 },
  { provider: "Anthropic", modelName: "Claude Opus 5.5", grade: "Frontier", inputPricePer1M: 4.0, outputPricePer1M: 20.0 },
  { provider: "Anthropic", modelName: "Claude Sonnet 5.5", grade: "Standard", inputPricePer1M: 2.0, outputPricePer1M: 10.0 },
  { provider: "Anthropic", modelName: "Claude Haiku 5.5", grade: "Mini", inputPricePer1M: 0.1, outputPricePer1M: 0.5 },
  { provider: "Google", modelName: "Gemini 4 Carbon", grade: "Frontier", inputPricePer1M: 4.0, outputPricePer1M: 20.0 },
  { provider: "Google", modelName: "Gemini 4 Hydrogen", grade: "Standard", inputPricePer1M: 1.5, outputPricePer1M: 7.5 },
  { provider: "Google", modelName: "Gemini 3.8 Flash", grade: "Mini", inputPricePer1M: 0.75, outputPricePer1M: 3.75 },
  { provider: "Mistral", modelName: "Mistral Large 4", grade: "Frontier", inputPricePer1M: 1.36, outputPricePer1M: 4.18 },
  { provider: "Mistral", modelName: "Codestral", grade: "Standard", inputPricePer1M: 0.3, outputPricePer1M: 0.9 },
  { provider: "Mistral", modelName: "Mistral Small 4", grade: "Mini", inputPricePer1M: 0.15, outputPricePer1M: 0.6 },
  { provider: "Amazon", modelName: "Amazon Ergo", grade: "Frontier", inputPricePer1M: 1.0, outputPricePer1M: 3.0 },
  { provider: "Amazon", modelName: "Amazon Nova 2 Pro", grade: "Standard", inputPricePer1M: 1.25, outputPricePer1M: 10.0 },
  { provider: "Amazon", modelName: "Amazon Nova 2 Lite", grade: "Mini", inputPricePer1M: 0.3, outputPricePer1M: 2.5 },
  { provider: "NVIDIA", modelName: "Nemotron 3 Ultra", grade: "Frontier", inputPricePer1M: 0.5, outputPricePer1M: 2.2 },
  { provider: "NVIDIA", modelName: "Nemotron 3.5 Lightning", grade: "Mini", inputPricePer1M: 0.05, outputPricePer1M: 0.2 },
  { provider: "Sakana AI", modelName: "Fugu Ultra v2.0", grade: "Frontier", inputPricePer1M: 5.0, outputPricePer1M: 30.0 },
  { provider: "Sakana AI", modelName: "Sakana Namazu", grade: "Standard", inputPricePer1M: 1.9, outputPricePer1M: 6.0 },
  { provider: "DeepSeek", modelName: "DeepSeek V4 Pro", grade: "Frontier", inputPricePer1M: 1.32, outputPricePer1M: 3.96 },
  { provider: "DeepSeek", modelName: "DeepSeek V4.1 Flash", grade: "Mini", inputPricePer1M: 0.15, outputPricePer1M: 0.6 },
  { provider: "Qwen", modelName: "Qwen4-Max", grade: "Frontier", inputPricePer1M: 1.5, outputPricePer1M: 4.5 },
  { provider: "Qwen", modelName: "Qwen3.8-27B", grade: "Mini", inputPricePer1M: 0.15, outputPricePer1M: 1.88 },
  { provider: "Zhipu", modelName: "GLM-5.4", grade: "Frontier", inputPricePer1M: 1.4, outputPricePer1M: 4.4 },
  { provider: "Meta", modelName: "Muse Wonder", grade: "Frontier", inputPricePer1M: 4.0, outputPricePer1M: 20.0 },
  { provider: "Meta", modelName: "Muse Spark", grade: "Standard", inputPricePer1M: 1.25, outputPricePer1M: 4.25 },
  { provider: "Meta", modelName: "Muse Ember", grade: "Mini", inputPricePer1M: 0.1, outputPricePer1M: 0.5 },
  { provider: "Meta", modelName: "Llama 4 Maverick", grade: "Standard", inputPricePer1M: 0.2, outputPricePer1M: 0.8 }
];

const INITIAL_AI_AUDITS = [
  {
    serviceName: "ChatGPT Plus",
    modelId: 2,
    billingCycle: "月額",
    contractFeeUsd: 20,
    inputTokensM: 3.5,
    outputTokensM: 1.8,
    status: "継続中",
    memo: "日常の設計相談・コードレビューで活用"
  },
  {
    serviceName: "ChatGPT Pro 100",
    modelId: 1,
    billingCycle: "月額",
    contractFeeUsd: 100,
    inputTokensM: 4.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "深い推論・調査や Codex による自律開発で活用"
  },
  {
    serviceName: "Claude Max",
    modelId: 4,
    billingCycle: "月額",
    contractFeeUsd: 100,
    inputTokensM: 6.0,
    outputTokensM: 2.2,
    status: "要見直し",
    memo: "高負荷コーディング利用、Pro へのダウングレード候補"
  },
  {
    serviceName: "Google AI Pro (年額)",
    modelId: 8,
    billingCycle: "年額",
    contractFeeUsd: 199.99,
    inputTokensM: 8.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "年額プラン $199.99 を月額 $16.67 相当で正規化"
  },
  {
    serviceName: "Mistral Vibe Pro",
    modelId: 10,
    billingCycle: "月額",
    contractFeeUsd: 14.99,
    inputTokensM: 6.0,
    outputTokensM: 2.5,
    status: "継続中",
    memo: "EU 圏発の高速チャット・コード生成環境として併用"
  },
  {
    serviceName: "Amazon Bedrock (Amazon Ergo)",
    modelId: 13,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 9.0,
    outputTokensM: 3.0,
    status: "継続中",
    memo: "AWS re:Invent 発表のオープンウェイトモデルを API 検証"
  },
  {
    serviceName: "NVIDIA NIM (Nemotron 3 Ultra)",
    modelId: 16,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 14.0,
    outputTokensM: 4.0,
    status: "継続中",
    memo: "サーバーレス推論プロバイダ経由での大規模 MoE 検証"
  },
  {
    serviceName: "Sakana API (Namazu)",
    modelId: 19,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 5.0,
    outputTokensM: 1.5,
    status: "継続中",
    memo: "日本語特化エージェント・調査タスクの従量利用"
  },
  {
    serviceName: "DeepSeek API (V4 Pro)",
    modelId: 20,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 10.0,
    outputTokensM: 3.0,
    status: "継続中",
    memo: "定額なしのオープンウェイト系 API 従量利用"
  },
  {
    serviceName: "QwenCloud Standard",
    modelId: 22,
    billingCycle: "月額",
    contractFeeUsd: 18,
    inputTokensM: 8.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "Alibaba Cloud のツール・エージェント向け定額プラン（月 80,000 クレジット）"
  },
  {
    serviceName: "GLM Coding Plan Lite",
    modelId: 24,
    billingCycle: "月額",
    contractFeeUsd: 18,
    inputTokensM: 6.0,
    outputTokensM: 2.5,
    status: "継続中",
    memo: "IDE・コーディングエージェント向け定額プラン"
  },
  {
    serviceName: "Meta Model API (Muse Spark)",
    modelId: 26,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 6.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "Meta Muse シリーズの標準 API 従量利用"
  },
  {
    serviceName: "Claude Pro",
    modelId: 5,
    billingCycle: "月額",
    contractFeeUsd: 20,
    inputTokensM: 1.5,
    outputTokensM: 0.4,
    status: "解約候補",
    memo: "利用頻度が低下しているため API 従量移行を検討"
  }
];

const AI_PLAN_CATALOG = [
  { provider: "OpenAI (ChatGPT)", plans: "Free ($0) / Go ($8) / Plus ($20) / Pro 100 ($100) / Pro 200 ($200) / Pro 500 ($500) / Business ($25)", apiNote: "API 従量課金あり" },
  { provider: "Anthropic (Claude)", plans: "Free ($0) / Pro ($20, 年額 $200) / Max ($100) / Ultra ($200) / Team ($20〜$25)", apiNote: "API 従量課金あり" },
  { provider: "Google (Google AI)", plans: "Free ($0) / Plus ($4.99〜$9.99) / Pro ($19.99, 年額 $199.99) / Ultra ($99.99・$199.99)", apiNote: "AI Studio / Vertex AI 従量あり" },
  { provider: "Mistral (Vibe)", plans: "Vibe Free ($0) / Vibe Pro ($14.99, 学生 $5.99) / Vibe Team ($24.99)", apiNote: "La Plateforme API 従量あり" },
  { provider: "Sakana AI (Fugu)", plans: "Sakana Chat Free ($0) / Fugu Standard ($20) / Pro ($100) / Max ($200)", apiNote: "Sakana API 従量あり" },
  { provider: "Zhipu (GLM)", plans: "Web Chat Free ($0) / GLM Coding Lite ($18) / Pro ($80) / Max ($168)", apiNote: "Z.ai API 従量あり" },
  { provider: "Qwen (Alibaba Cloud)", plans: "QwenWork Plus ($20)・Pro ($40) / QwenCloud Lite ($6)・Essential ($10)・Standard ($18)・Pro ($43) / Coding ($50)", apiNote: "Model Studio 従量あり" },
  { provider: "DeepSeek", plans: "Web・モバイルチャット Free ($0)（有料個人サブスクなし）", apiNote: "時間帯別ピーク/オフピーク API 従量" },
  { provider: "Amazon (Bedrock)", plans: "個人向け定額サブスクなし（AWS オンデマンド / Flex / Priority 従量）", apiNote: "Amazon Ergo / Nova 2 従量" },
  { provider: "NVIDIA", plans: "build.nvidia.com 試用枠 Free（本番 API はパートナー経由）", apiNote: "OpenRouter / DeepInfra 等で従量" },
  { provider: "Meta", plans: "Meta AI 無料チャット（個人向け定額サブスクなし）", apiNote: "Meta Model API (Muse) / オープンウェイト従量" }
];

const AI_AUDIT_SQL = loadSqlQueries("ai_audit.sql");

function createAiAuditTables(database) {
  database.exec(AI_AUDIT_SQL.createTables);
}

if (!aiAuditDbExists) {
  createAiAuditTables(aiAuditDb);
  const insertModel = aiAuditDb.prepare(AI_AUDIT_SQL.insertModel);
  for (const model of INITIAL_AI_MODELS) {
    insertModel.run(model.provider, model.modelName, model.grade, model.inputPricePer1M, model.outputPricePer1M);
  }
  const insertAudit = aiAuditDb.prepare(AI_AUDIT_SQL.insertAudit);
  for (const item of INITIAL_AI_AUDITS) {
    insertAudit.run(
      item.serviceName,
      item.modelId,
      item.billingCycle,
      item.contractFeeUsd,
      item.inputTokensM,
      item.outputTokensM,
      item.status,
      item.memo
    );
  }
} else {
  const existingModels = aiAuditDb.prepare(AI_AUDIT_SQL.modelsTableInfo).all();
  const existingAudits = aiAuditDb.prepare(AI_AUDIT_SQL.auditsTableInfo).all();
  if (existingModels.length === 0 || existingAudits.length === 0) {
    createAiAuditTables(aiAuditDb);
  } else {
    try {
      aiAuditDb.exec(AI_AUDIT_SQL.ensureUniqueIndex);
    } catch {}
  }
}

const ALLOWED_AI_GRADES = ["Frontier", "Standard", "Mini"];
const ALLOWED_AI_BILLING_CYCLES = ["月額", "年額", "従量のみ"];
const ALLOWED_AI_STATUSES = ["継続中", "要見直し", "解約候補"];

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

function listAiModels() {
  return aiAuditDb.prepare(AI_AUDIT_SQL.listModels).all();
}

function findRawAiAuditById(rawId) {
  const id = parsePositiveIntId(rawId);
  if (!id) {
    return null;
  }
  return aiAuditDb.prepare(AI_AUDIT_SQL.findRawById).get(id) || null;
}

function buildAiAuditFilter(query) {
  return {
    gradeFilter: typeof query.grade === "string" ? query.grade.trim() : "",
    statusFilter: typeof query.status === "string" ? query.status.trim() : "",
    rawQ: typeof query.q === "string" ? query.q.trim() : ""
  };
}

function parseAiAuditPayload(body) {
  const data = body || {};
  const serviceName = typeof data.serviceName === "string" ? data.serviceName.trim() : "";
  const modelId = parsePositiveIntId(data.modelId);
  const billingCycle = typeof data.billingCycle === "string" ? data.billingCycle.trim() : "";
  const contractFeeUsd = parseOptionalNumber(data.contractFeeUsd, 0);
  const inputTokensM = parseOptionalNumber(data.inputTokensM, 0);
  const outputTokensM = parseOptionalNumber(data.outputTokensM, 0);
  const status = typeof data.status === "string" && data.status.trim() ? data.status.trim() : "継続中";
  const memo = typeof data.memo === "string" ? data.memo.trim() : "";

  if (!serviceName || !modelId || !billingCycle) {
    return { error: "サービス・プラン名・利用モデル・契約周期は必須です。" };
  }
  const modelExists = aiAuditDb.prepare(AI_AUDIT_SQL.findModelId).get(modelId);
  if (!modelExists) {
    return { error: "指定された利用モデルが存在しません。" };
  }
  if (!ALLOWED_AI_BILLING_CYCLES.includes(billingCycle)) {
    return { error: "契約周期は 月額 / 年額 / 従量のみ のいずれかを指定してください。" };
  }
  if (!ALLOWED_AI_STATUSES.includes(status)) {
    return { error: "監査ステータスは 継続中 / 要見直し / 解約候補 のいずれかを指定してください。" };
  }
  if (!Number.isFinite(contractFeeUsd) || contractFeeUsd < 0 || contractFeeUsd > 10000) {
    return { error: "契約額は 0〜10000 の数値で指定してください。" };
  }
  if (!Number.isFinite(inputTokensM) || inputTokensM < 0 || inputTokensM > 10000) {
    return { error: "月間入力トークン数は 0〜10000 の数値で指定してください。" };
  }
  if (!Number.isFinite(outputTokensM) || outputTokensM < 0 || outputTokensM > 10000) {
    return { error: "月間出力トークン数は 0〜10000 の数値で指定してください。" };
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

const AI_AUDIT_MALLOY = fs.readFileSync(path.join(__dirname, "malloy", "ai_audit.malloy"), "utf8");
const AI_GRADE_ORDER = { Frontier: 1, Standard: 2, Mini: 3 };

let olapConn = null;
let olapRuntime = null;
let olapDirty = true;
let olapSyncAll = true;
let olapSyncPromise = null;
const pendingAuditSyncIds = new Set();

function escapeDuckLiteral(value) {
  return `'${String(value ?? "").replace(/'/g, "''")}'`;
}

function escapeMalloyLiteral(value) {
  return `'${String(value ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

function buildDuckAuditInsertSql(a) {
  return `INSERT INTO ai_audits VALUES (${Number(a.id)}, ${escapeDuckLiteral(a.serviceName)}, ${Number(a.modelId)}, ${escapeDuckLiteral(a.billingCycle)}, ${Number(a.contractFeeUsd)}, ${Number(a.inputTokensM)}, ${Number(a.outputTokensM)}, ${escapeDuckLiteral(a.status)}, ${escapeDuckLiteral(a.memo)})`;
}

async function syncAiAuditOlapNow() {
  if (!olapConn) {
    olapConn = new DuckDBConnection({ name: "duckdb", databasePath: ":memory:" });
    olapRuntime = new SingleConnectionRuntime({ connection: olapConn });
    olapSyncAll = true;
  }

  if (olapSyncAll) {
    const ids = Array.from(pendingAuditSyncIds);
    const models = listAiModels();
    const audits = aiAuditDb.prepare(AI_AUDIT_SQL.listRawAudits).all();

    await olapConn.runSQL(
      "CREATE OR REPLACE TABLE ai_models (id INTEGER, provider VARCHAR, modelName VARCHAR, grade VARCHAR, inputPricePer1M DOUBLE, outputPricePer1M DOUBLE)"
    );
    await olapConn.runSQL(
      "CREATE OR REPLACE TABLE ai_audits (id INTEGER, serviceName VARCHAR, modelId INTEGER, billingCycle VARCHAR, contractFeeUsd DOUBLE, inputTokensM DOUBLE, outputTokensM DOUBLE, status VARCHAR, memo VARCHAR)"
    );
    for (const m of models) {
      await olapConn.runSQL(
        `INSERT INTO ai_models VALUES (${Number(m.id)}, ${escapeDuckLiteral(m.provider)}, ${escapeDuckLiteral(m.modelName)}, ${escapeDuckLiteral(m.grade)}, ${Number(m.inputPricePer1M)}, ${Number(m.outputPricePer1M)})`
      );
    }
    for (const a of audits) {
      await olapConn.runSQL(buildDuckAuditInsertSql(a));
    }
    olapSyncAll = false;
    for (const id of ids) {
      pendingAuditSyncIds.delete(id);
    }
  } else if (pendingAuditSyncIds.size > 0) {
    const ids = Array.from(pendingAuditSyncIds);
    await olapConn.runSQL(`DELETE FROM ai_audits WHERE id IN (${ids.join(", ")})`);
    for (const id of ids) {
      const row = findRawAiAuditById(id);
      if (row) {
        await olapConn.runSQL(buildDuckAuditInsertSql(row));
      }
    }
    for (const id of ids) {
      pendingAuditSyncIds.delete(id);
    }
  }

  olapDirty = olapSyncAll || pendingAuditSyncIds.size > 0;
}

function scheduleAiAuditOlapSync() {
  if (olapSyncPromise) {
    return olapSyncPromise;
  }
  olapSyncPromise = (async () => {
    while (olapDirty) {
      await syncAiAuditOlapNow();
    }
  })().finally(() => {
    olapSyncPromise = null;
  });
  return olapSyncPromise;
}

function invalidateAiAuditOlapCache(changedId) {
  if (changedId) {
    pendingAuditSyncIds.add(Number(changedId));
  } else {
    olapSyncAll = true;
  }
  olapDirty = true;
  scheduleAiAuditOlapSync().catch((err) => {
    console.error("Background OLAP sync failed:", err);
  });
}

function buildMalloyWhere({ gradeFilter, statusFilter, rawQ }) {
  const clauses = [];
  if (gradeFilter) {
    clauses.push(`ai_models.grade = ${escapeMalloyLiteral(gradeFilter)}`);
  }
  if (statusFilter) {
    clauses.push(`status = ${escapeMalloyLiteral(statusFilter)}`);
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
  await scheduleAiAuditOlapSync();
  const query = whereClause
    ? `run: ai_audits -> { where: ${whereClause} } + ${viewName}`
    : `run: ai_audits -> ${viewName}`;
  const result = await olapRuntime
    .loadModel(AI_AUDIT_MALLOY)
    .loadQuery(query)
    .run({ rowLimit: 10000 });
  return result.data.toObject();
}

async function runAiAuditDashboard(filter) {
  const whereClause = buildMalloyWhere(filter);
  const [rows, summaryRows, crossRows] = await Promise.all([
    runMalloyView("detail_list", whereClause),
    runMalloyView("summary", whereClause),
    runMalloyView("cross_summary", whereClause)
  ]);
  const summary = summaryRows[0] || {
    itemCount: 0,
    totalSubUsd: 0,
    totalApiUsd: 0,
    totalSavingsUsd: 0
  };
  const crossSummary = rows.length === 0
    ? []
    : crossRows.sort((a, b) => {
        if (a.provider !== b.provider) return String(a.provider).localeCompare(String(b.provider));
        return (AI_GRADE_ORDER[a.grade] || 99) - (AI_GRADE_ORDER[b.grade] || 99);
      });
  return { rows, summary, crossSummary };
}

async function findAiAuditDetailById(rawId) {
  const id = parsePositiveIntId(rawId);
  if (!id) {
    return null;
  }
  const rows = await runMalloyView("detail_list", `id = ${id}`);
  return rows[0] || null;
}

invalidateAiAuditOlapCache();

app.get("/ai-audit", async (req, res, next) => {
  try {
    const filter = buildAiAuditFilter(req.query);
    const { rows, summary, crossSummary } = await runAiAuditDashboard(filter);

    res.render("ai_audit", {
      data: rows,
      summary,
      crossSummary,
      planCatalog: AI_PLAN_CATALOG,
      grades: ALLOWED_AI_GRADES,
      statuses: ALLOWED_AI_STATUSES,
      grade: filter.gradeFilter,
      status: filter.statusFilter,
      q: filter.rawQ
    });
  } catch (err) {
    next(err);
  }
});

app.get("/ai-audit/create", (req, res) => {
  res.redirect("/public/ai_audit_add.html");
});

app.get("/ai-audit/edit/:id", async (req, res, next) => {
  try {
    const detail = await findAiAuditDetailById(req.params.id);
    const models = listAiModels();
    if (!detail) {
      return res.status(404).render("ai_audit_edit", {
        data: null,
        id: req.params.id,
        models,
        billingCycles: ALLOWED_AI_BILLING_CYCLES,
        statuses: ALLOWED_AI_STATUSES,
        error: null
      });
    }
    res.render("ai_audit_edit", {
      data: detail,
      models,
      billingCycles: ALLOWED_AI_BILLING_CYCLES,
      statuses: ALLOWED_AI_STATUSES,
      error: null
    });
  } catch (err) {
    next(err);
  }
});

app.get("/ai-audit/delete/:id", async (req, res, next) => {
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

app.get("/ai-audit/:id", async (req, res, next) => {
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

app.post("/ai-audit", (req, res) => {
  const parsed = parseAiAuditPayload(req.body);
  if (parsed.error) {
    return renderBadRequest(res, parsed.error, "/ai-audit/create", "/ai-audit");
  }
  const v = parsed.value;
  let insertedId = null;
  try {
    const result = aiAuditDb.prepare(AI_AUDIT_SQL.insertAudit).run(
      v.serviceName, v.modelId, v.billingCycle, v.contractFeeUsd, v.inputTokensM, v.outputTokensM, v.status, v.memo
    );
    insertedId = Number(result.lastInsertRowid);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return renderBadRequest(res, "同じサービス・利用モデル・契約周期の監査データがすでに登録されています。", "/ai-audit/create", "/ai-audit");
    }
    throw err;
  }
  invalidateAiAuditOlapCache(insertedId);
  res.redirect("/ai-audit");
});

app.post("/ai-audit/update/:id", (req, res) => {
  const target = findRawAiAuditById(req.params.id);
  const models = listAiModels();
  if (!target) {
    return res.status(404).render("ai_audit_edit", {
      data: null,
      id: req.params.id,
      models,
      billingCycles: ALLOWED_AI_BILLING_CYCLES,
      statuses: ALLOWED_AI_STATUSES,
      error: null
    });
  }
  const parsed = parseAiAuditPayload(req.body);
  if (parsed.error) {
    return res.status(400).render("ai_audit_edit", {
      data: { id: target.id, ...req.body },
      models,
      billingCycles: ALLOWED_AI_BILLING_CYCLES,
      statuses: ALLOWED_AI_STATUSES,
      error: parsed.error
    });
  }
  const v = parsed.value;
  try {
    aiAuditDb.prepare(AI_AUDIT_SQL.update).run(
      v.serviceName, v.modelId, v.billingCycle, v.contractFeeUsd, v.inputTokensM, v.outputTokensM, v.status, v.memo, target.id
    );
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return res.status(400).render("ai_audit_edit", {
        data: { id: target.id, ...req.body },
        models,
        billingCycles: ALLOWED_AI_BILLING_CYCLES,
        statuses: ALLOWED_AI_STATUSES,
        error: "同じサービス・利用モデル・契約周期の監査データがすでに登録されています。"
      });
    }
    throw err;
  }
  invalidateAiAuditOlapCache(target.id);
  res.redirect(`/ai-audit/${target.id}`);
});

app.post("/ai-audit/delete/:id", (req, res) => {
  const target = findRawAiAuditById(req.params.id);
  if (!target) {
    return res.status(404).render("ai_audit_delete", { data: null, id: req.params.id });
  }
  aiAuditDb.prepare(AI_AUDIT_SQL.deleteById).run(target.id);
  invalidateAiAuditOlapCache(target.id);
  res.redirect("/ai-audit");
});

const ERROR_LIST_URLS = [
  ["/classes", "/classes"],
  ["/backlog", "/backlog"],
  ["/ai-audit", "/ai-audit"],
  ["/keiyo2", "/keiyo2"],
  ["/keiyo", "/keiyo"]
];

app.use((err, req, res, next) => {
  console.error(err);
  const matched = ERROR_LIST_URLS.find(([prefix]) => req.path.startsWith(prefix));
  const listUrl = matched ? matched[1] : null;
  res.status(500).render("error", {
    title: "サーバエラー",
    error: "サーバ内部でエラーが発生しました。",
    backUrl: null,
    listUrl
  });
});

const PORT = Number(process.env.PORT) || 8080;
const server = app.listen(PORT, () => console.log(`Example app listening on port ${PORT}!`));

function shutdownOlap() {
  server.close(() => {
    Promise.resolve(olapConn ? olapConn.close() : null).finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdownOlap);
process.on("SIGTERM", shutdownOlap);
