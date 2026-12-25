"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { SingleConnectionRuntime } = require("@malloydata/malloy");
const { DuckDBConnection } = require("@malloydata/db-duckdb");
const express = require("express");
const app = express();

// ---- Setup ----
app.set('view engine', 'ejs');
app.use("/public", express.static(__dirname + "/public"));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.redirect("/classes");
});

// ---- Lecture Samples ----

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

// ---- Shared Helpers ----
function openSqliteDb(envKey, defaultFilename) {
  const filePath = process.env[envKey] || path.join(__dirname, "data", defaultFilename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const exists = fs.existsSync(filePath);
  const database = new DatabaseSync(filePath);
  return { db: database, exists, filePath };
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

function findRowById(database, sql, rawId) {
  const id = parsePositiveIntId(rawId);
  return id ? database.prepare(sql).get({ id }) || null : null;
}

function initSqliteDb({ envKey, defaultFilename, sqlFile, schemaQuery, seeds }) {
  const { db: database, exists, filePath } = openSqliteDb(envKey, defaultFilename);
  const sql = loadSqlQueries(sqlFile);
  database.exec(sql[schemaQuery]);
  if (!exists) {
    for (const { query, rows } of seeds) {
      const stmt = database.prepare(sql[query]);
      for (const row of rows) {
        stmt.run(row);
      }
    }
  }
  return { db: database, sql, filePath };
}

function asyncRoute(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (err) {
      next(err);
    }
  };
}

const APP_NAV_KEYS = new Map([
  ["/classes", "classes"],
  ["/backlog", "backlog"],
  ["/ai-audit", "ai-audit"]
]);

function activeNavFromUrl(listUrl) {
  return APP_NAV_KEYS.get(listUrl) || "";
}

function renderBadRequest(res, error, backUrl, listUrl) {
  return res.status(400).render("error", {
    error,
    backUrl,
    listUrl,
    active: activeNavFromUrl(listUrl)
  });
}

function isUniqueConstraintError(err) {
  return Boolean(err && String(err.message).includes("UNIQUE constraint failed"));
}

// 表示系は結合済みの findDetail、更新・削除の事前確認は findRaw（既定は findDetail と同じ）を使う
function registerCrudRoutes({
  basePath,
  viewPrefix,
  addHtmlUrl,
  dupError,
  findDetail,
  findRaw = findDetail,
  parsePayload,
  insert,
  update,
  deleteById,
  getEditContext
}) {
  app.get(`${basePath}/create`, (req, res) => {
    res.redirect(addHtmlUrl);
  });

  app.get(`${basePath}/edit/:id`, asyncRoute(async (req, res) => {
    const detail = await findDetail(req.params.id);
    if (!detail) {
      return res.status(404).render(`${viewPrefix}_edit`, { data: null, id: req.params.id });
    }
    res.render(`${viewPrefix}_edit`, { data: detail, ...getEditContext(), error: null });
  }));

  app.get(`${basePath}/delete/:id`, asyncRoute(async (req, res) => {
    const detail = await findDetail(req.params.id);
    if (!detail) {
      return res.status(404).render(`${viewPrefix}_delete`, { data: null, id: req.params.id });
    }
    res.render(`${viewPrefix}_delete`, { data: detail });
  }));

  app.get(`${basePath}/:id`, asyncRoute(async (req, res) => {
    const detail = await findDetail(req.params.id);
    if (!detail) {
      return res.status(404).render(`${viewPrefix}_detail`, { data: null, id: req.params.id });
    }
    res.render(`${viewPrefix}_detail`, { data: detail });
  }));

  app.post(basePath, asyncRoute(async (req, res) => {
    const parsed = parsePayload(req.body);
    let error = parsed.error || null;
    if (!error) {
      try {
        insert(parsed.value);
        return res.redirect(basePath);
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
        error = dupError;
      }
    }
    return renderBadRequest(res, error, `${basePath}/create`, basePath);
  }));

  app.post(`${basePath}/update/:id`, asyncRoute(async (req, res) => {
    const target = await findRaw(req.params.id);
    if (!target) {
      return res.status(404).render(`${viewPrefix}_edit`, { data: null, id: req.params.id });
    }
    const parsed = parsePayload(req.body);
    let error = parsed.error || null;
    if (!error) {
      try {
        update({ ...parsed.value, id: target.id });
        return res.redirect(`${basePath}/${target.id}`);
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
        error = dupError;
      }
    }
    return res.status(400).render(`${viewPrefix}_edit`, {
      data: { ...req.body, id: target.id },
      ...getEditContext(),
      error
    });
  }));

  app.post(`${basePath}/delete/:id`, asyncRoute(async (req, res) => {
    const target = await findRaw(req.params.id);
    if (!target) {
      return res.status(404).render(`${viewPrefix}_delete`, { data: null, id: req.params.id });
    }
    deleteById(target.id);
    res.redirect(basePath);
  }));
}

// 初期データ・プラン一覧はファイル末尾の getSeedData() に集約
const {
  classes: INITIAL_CLASSES,
  backlog: INITIAL_BACKLOG,
  aiModels: INITIAL_AI_MODELS,
  aiAudits: INITIAL_AI_AUDITS,
  aiPlanCatalog: AI_PLAN_CATALOG
} = getSeedData();

// ---- Classes (/classes) ----

const { db, sql: CLASS_SQL } = initSqliteDb({
  envKey: "TIMETABLE_DB_PATH",
  defaultFilename: "timetable.db",
  sqlFile: "classes.sql",
  schemaQuery: "createTable",
  seeds: [{ query: "insert", rows: INITIAL_CLASSES }]
});

const ALLOWED_CLASS_DAYS = ["月", "火", "水", "木", "金", "土"];

function parseClassPayload(body) {
  const data = body || {};
  const course = trimStr(data.course);
  const day = trimStr(data.day);
  const period = trimStr(data.period);
  const room = trimStr(data.room);
  const teacher = trimStr(data.teacher);
  const memo = trimStr(data.memo);
  const creditsRaw = parseOptionalNumber(data.credits, 2);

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
  const dayFilter = trimStr(req.query.day);
  const rawQ = trimStr(req.query.q);
  const keyword = rawQ.toLowerCase();
  const likePattern = `%${keyword}%`;

  const rows = db.prepare(CLASS_SQL.list).all({ day: dayFilter, keyword, like: likePattern });

  res.render("classes", {
    data: rows,
    days: ALLOWED_CLASS_DAYS,
    day: dayFilter,
    q: rawQ
  });
});

const CLASS_DUP_ERROR = "同じ科目名・曜日・時限・教室の授業がすでに登録されています。";

registerCrudRoutes({
  basePath: "/classes",
  viewPrefix: "classes",
  addHtmlUrl: "/public/classes_add.html",
  dupError: CLASS_DUP_ERROR,
  findDetail: (id) => findRowById(db, CLASS_SQL.findById, id),
  parsePayload: parseClassPayload,
  insert: (value) => db.prepare(CLASS_SQL.insert).run(value),
  update: (value) => db.prepare(CLASS_SQL.update).run(value),
  deleteById: (id) => db.prepare(CLASS_SQL.deleteById).run({ id }),
  getEditContext: () => ({ days: ALLOWED_CLASS_DAYS })
});

// ---- Backlog (/backlog) ----

const { db: backlogDb, sql: BACKLOG_SQL } = initSqliteDb({
  envKey: "BACKLOG_DB_PATH",
  defaultFilename: "backlog.db",
  sqlFile: "backlog.sql",
  schemaQuery: "createTable",
  seeds: [{ query: "insert", rows: INITIAL_BACKLOG }]
});

const ALLOWED_BACKLOG_TYPES = ["ゲーム", "書籍"];
const ALLOWED_BACKLOG_STATUSES = ["未着手", "進行中", "完了", "断念"];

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
  const typeFilter = trimStr(req.query.type);
  const statusFilter = trimStr(req.query.status);
  const rawQ = trimStr(req.query.q);
  const keyword = rawQ.toLowerCase();
  const likePattern = `%${keyword}%`;

  const rows = backlogDb.prepare(BACKLOG_SQL.list).all({ type: typeFilter, status: statusFilter, keyword, like: likePattern });

  res.render("backlog", {
    data: rows,
    types: ALLOWED_BACKLOG_TYPES,
    statuses: ALLOWED_BACKLOG_STATUSES,
    type: typeFilter,
    status: statusFilter,
    q: rawQ
  });
});

const BACKLOG_EDIT_CTX = {
  types: ALLOWED_BACKLOG_TYPES,
  statuses: ALLOWED_BACKLOG_STATUSES
};

const BACKLOG_DUP_ERROR = "同じタイトル・種別・媒体のアイテムがすでに登録されています。";

registerCrudRoutes({
  basePath: "/backlog",
  viewPrefix: "backlog",
  addHtmlUrl: "/public/backlog_add.html",
  dupError: BACKLOG_DUP_ERROR,
  findDetail: (id) => findRowById(backlogDb, BACKLOG_SQL.findById, id),
  parsePayload: parseBacklogPayload,
  insert: (value) => backlogDb.prepare(BACKLOG_SQL.insert).run(value),
  update: (value) => backlogDb.prepare(BACKLOG_SQL.update).run(value),
  deleteById: (id) => backlogDb.prepare(BACKLOG_SQL.deleteById).run({ id }),
  getEditContext: () => BACKLOG_EDIT_CTX
});

// ---- AI Audit (/ai-audit) ----

const { db: aiAuditDb, sql: AI_AUDIT_SQL, filePath: aiAuditDbPath } = initSqliteDb({
  envKey: "AI_AUDIT_DB_PATH",
  defaultFilename: "ai_audit.db",
  sqlFile: "ai_audit.sql",
  schemaQuery: "createTables",
  seeds: [
    { query: "insertModel", rows: INITIAL_AI_MODELS },
    { query: "insertAudit", rows: INITIAL_AI_AUDITS }
  ]
});

const ALLOWED_AI_GRADES = ["Frontier", "Standard", "Mini"];
const ALLOWED_AI_BILLING_CYCLES = ["月額", "年額", "従量のみ"];
const ALLOWED_AI_STATUSES = ["継続中", "要見直し", "解約候補"];
const AI_VERDICT_OPTIONS = [
  { value: "savings", label: "定額がお得（+$0以上）" },
  { value: "api_cheaper", label: "API従量が割安（-$0未満）" }
];
const ALLOWED_AI_VERDICTS = AI_VERDICT_OPTIONS.map((o) => o.value);
const AI_SORT_OPTIONS = [
  { value: "id_asc", label: "ID 昇順（既定）", view: "detail_list" },
  { value: "savings_asc", label: "差額 昇順（見直し優先）", view: "detail_by_savings_asc" },
  { value: "savings_desc", label: "差額 降順（お得順）", view: "detail_by_savings_desc" },
  { value: "sub_desc", label: "月額換算定額 降順", view: "detail_by_sub_desc" },
  { value: "api_desc", label: "API理論額 降順", view: "detail_by_api_desc" }
];
const AI_SORT_VIEW_MAP = new Map(AI_SORT_OPTIONS.map((o) => [o.value, o.view]));

function listAiModels() {
  return aiAuditDb.prepare(AI_AUDIT_SQL.listModels).all();
}

function listAiProviders() {
  return aiAuditDb.prepare(AI_AUDIT_SQL.listProviders).all().map((row) => row.provider);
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
  const modelExists = aiAuditDb.prepare(AI_AUDIT_SQL.findModelId).get({ id: modelId });
  if (!modelExists) {
    return { error: "指定された利用モデルが存在しません。" };
  }
  if (!ALLOWED_AI_BILLING_CYCLES.includes(billingCycle)) {
    return { error: "契約周期は 月額 / 年額 / 従量のみ のいずれかを指定してください。" };
  }
  if (!ALLOWED_AI_STATUSES.includes(status)) {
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

const AI_AUDIT_MALLOY = fs.readFileSync(path.join(__dirname, "malloy", "ai_audit.malloy"), "utf8");
const olapConn = new DuckDBConnection({ name: "duckdb", databasePath: ":memory:" });
const olapRuntime = new SingleConnectionRuntime({ connection: olapConn });
let olapModelPromise = null;

function escapeMalloyLiteral(value) {
  return `'${String(value ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\r/g, "\\r").replace(/\n/g, "\\n")}'`;
}

async function createOlapModel() {
  try {
    await olapConn.runSQL("LOAD sqlite;");
  } catch {
    await olapConn.runSQL("INSTALL sqlite; LOAD sqlite;");
  }
  const escapedPath = aiAuditDbPath.replace(/'/g, "''");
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

function parseAiAuditQuery(query, providers) {
  const providerFilter = trimStr(query.provider);
  const gradeFilter = trimStr(query.grade);
  const billingCycleFilter = trimStr(query.billingCycle);
  const statusFilter = trimStr(query.status);
  const verdictFilter = trimStr(query.verdict);
  const rawSort = trimStr(query.sort);
  const sort = AI_SORT_VIEW_MAP.has(rawSort) ? rawSort : "id_asc";
  const detailView = AI_SORT_VIEW_MAP.get(sort);
  const rawQ = trimStr(query.q);
  const invalidFilter =
    (providerFilter && !providers.includes(providerFilter)) ||
    (gradeFilter && !ALLOWED_AI_GRADES.includes(gradeFilter)) ||
    (billingCycleFilter && !ALLOWED_AI_BILLING_CYCLES.includes(billingCycleFilter)) ||
    (statusFilter && !ALLOWED_AI_STATUSES.includes(statusFilter)) ||
    (verdictFilter && !ALLOWED_AI_VERDICTS.includes(verdictFilter));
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

app.get("/ai-audit", asyncRoute(async (req, res) => {
  const providers = listAiProviders();
  const filters = parseAiAuditQuery(req.query, providers);
  let rows = [];
  let summary = {
    itemCount: 0,
    totalSubUsd: 0,
    totalApiUsd: 0,
    totalSavingsUsd: 0
  };
  let crossSummary = [];
  if (!filters.invalidFilter) {
    const whereClause = buildMalloyWhere(filters);
    let summaryRows;
    [rows, summaryRows, crossSummary] = await Promise.all([
      runMalloyView(filters.detailView, whereClause),
      runMalloyView("summary", whereClause),
      runMalloyView("cross_summary", whereClause)
    ]);
    summary = summaryRows[0] || summary;
  }

  res.render("ai_audit", {
    data: rows,
    summary,
    crossSummary,
    planCatalog: AI_PLAN_CATALOG,
    providers,
    grades: ALLOWED_AI_GRADES,
    billingCycles: ALLOWED_AI_BILLING_CYCLES,
    statuses: ALLOWED_AI_STATUSES,
    verdicts: AI_VERDICT_OPTIONS,
    sortOptions: AI_SORT_OPTIONS,
    provider: filters.providerFilter,
    grade: filters.gradeFilter,
    billingCycle: filters.billingCycleFilter,
    status: filters.statusFilter,
    verdict: filters.verdictFilter,
    sort: filters.sort,
    q: filters.rawQ
  });
}));

const AI_AUDIT_DUP_ERROR = "同じサービス・利用モデル・契約周期の監査データがすでに登録されています。";

registerCrudRoutes({
  basePath: "/ai-audit",
  viewPrefix: "ai_audit",
  addHtmlUrl: "/public/ai_audit_add.html",
  dupError: AI_AUDIT_DUP_ERROR,
  findDetail: findAiAuditDetailById,
  findRaw: (id) => findRowById(aiAuditDb, AI_AUDIT_SQL.findRawById, id),
  parsePayload: parseAiAuditPayload,
  insert: (value) => aiAuditDb.prepare(AI_AUDIT_SQL.insertAudit).run(value),
  update: (value) => aiAuditDb.prepare(AI_AUDIT_SQL.update).run(value),
  deleteById: (id) => aiAuditDb.prepare(AI_AUDIT_SQL.deleteById).run({ id }),
  getEditContext: () => ({
    models: listAiModels(),
    billingCycles: ALLOWED_AI_BILLING_CYCLES,
    statuses: ALLOWED_AI_STATUSES
  })
});

// ---- Error & Shutdown ----

const ERROR_LIST_PREFIXES = ["/classes", "/backlog", "/ai-audit", "/keiyo2", "/keiyo"];

app.use((err, req, res, next) => {
  console.error(err);
  const listUrl = ERROR_LIST_PREFIXES.find((prefix) => req.path.startsWith(prefix)) || null;
  res.status(500).render("error", {
    title: "サーバエラー",
    error: "サーバ内部でエラーが発生しました。",
    backUrl: null,
    listUrl,
    active: activeNavFromUrl(listUrl)
  });
});

const PORT = Number(process.env.PORT) || 8080;
const server = app.listen(PORT, () => console.log(`Example app listening on port ${PORT}!`));

function shutdownOlap() {
  server.close(() => {
    Promise.resolve(olapConn.close()).finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdownOlap);
process.on("SIGTERM", shutdownOlap);

// ---- Seed Data ----

function getSeedData() {
  return {
    classes: [
      {
        course: "キャリアデザイン１",
        day: "月",
        period: "1-2限",
        room: "1231",
        teacher: "",
        credits: 2,
        memo: "09:00-11:00 / １２号館３階教室兼実習室１（情工）"
      },
      {
        course: "データ通信",
        day: "火",
        period: "1-2限",
        room: "3212",
        teacher: "",
        credits: 2,
        memo: "09:00-11:00 / ３２１２演習室（情工 ※情報3年_インターネット）"
      },
      {
        course: "データサイエンス",
        day: "火",
        period: "6-7限",
        room: "3212",
        teacher: "",
        credits: 2,
        memo: "14:00-16:00 / ３２１２演習室（情工）"
      },
      {
        course: "アジャイルワーク１",
        day: "水",
        period: "5-8限",
        room: "7212, 7301",
        teacher: "",
        credits: 2,
        memo: "13:00-17:00 / ７２２演習室・７３１講義室（情工 ※情報_プログラミング演習１）"
      },
      {
        course: "微分積分",
        day: "木",
        period: "2-3限",
        room: "8108",
        teacher: "",
        credits: 2,
        memo: "10:00-12:00 / ８１０８講義室（情工_aクラス）"
      },
      {
        course: "Webプログラミング",
        day: "金",
        period: "3-4限",
        room: "7104",
        teacher: "須田 宇宙",
        credits: 2,
        memo: "11:00-13:00 / ７１０４演習室　新習志野（情工）"
      },
      {
        course: "教育原理",
        day: "土",
        period: "6-7限",
        room: "611",
        teacher: "",
        credits: 2,
        memo: "14:00-16:00 / ６１１講義室"
      }
    ],
    backlog: [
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
    ],
    aiModels: [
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
    ],
    aiAudits: [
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
    ],
    aiPlanCatalog: [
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
    ]
  };
}
