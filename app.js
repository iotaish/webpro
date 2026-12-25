"use strict";

const path = require("node:path");
const express = require("express");
const { activeNavFromUrl } = require("./lib/db");
const { closeOlap } = require("./lib/olap");
const classesRouter = require("./routes/classes");
const backlogRouter = require("./routes/backlog");
const aiAuditRouter = require("./routes/ai_audit");

const app = express();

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

app.use((err, req, res, next) => {
  console.error(err);
  const listUrl = APP_PREFIXES.find((prefix) => req.path.startsWith(prefix)) || null;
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

function shutdown() {
  server.close(() => {
    Promise.resolve(closeOlap()).finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
