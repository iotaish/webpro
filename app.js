"use strict";

const path = require("node:path");
const express = require("express");
const { olapConn } = require("./lib/olap");
const classesRouter = require("./routes/classes");
const backlogRouter = require("./routes/backlog");
const aiAuditRouter = require("./routes/ai_audit");

const app = express();

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use("/public", express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.redirect("/classes");
});

app.use("/classes", classesRouter);
app.use("/backlog", backlogRouter);
app.use("/ai-audit", aiAuditRouter);

const APP_PREFIXES = ["/classes", "/backlog", "/ai-audit"];

app.use((req, res) => {
  const listUrl = APP_PREFIXES.find((prefix) => req.path.startsWith(prefix)) || null;
  res.status(404).render("error", {
    title: "ページが見つかりません",
    error: "指定されたページは存在しません。",
    backUrl: null,
    listUrl,
    active: listUrl ? listUrl.slice(1) : ""
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const rawStatus = err?.status ?? err?.statusCode;
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 500
    ? rawStatus
    : 500;
  const listUrl = APP_PREFIXES.find((prefix) => req.path.startsWith(prefix)) || null;
  if (status >= 500) {
    console.error(err);
  }
  const [title, error] = status === 413
    ? ["送信サイズ超過", "送信されたデータが大きすぎます。"]
    : status < 500
      ? ["不正なリクエスト", "リクエストの形式が正しくありません。"]
      : ["サーバエラー", "サーバ内部でエラーが発生しました。"];
  res.status(status).render("error", {
    title,
    error,
    backUrl: null,
    listUrl,
    active: listUrl ? listUrl.slice(1) : ""
  });
});

const PORT = Number(process.env.PORT) || 8080;
const server = app.listen(PORT, () => console.log(`Example app listening on port ${PORT}!`));

function shutdown() {
  server.close(() => {
    Promise.resolve(olapConn.close()).finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
