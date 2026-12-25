-- name: createTables
CREATE TABLE IF NOT EXISTS ai_models (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL,
  modelName TEXT NOT NULL,
  grade TEXT NOT NULL,
  inputPricePer1M REAL NOT NULL,
  outputPricePer1M REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_audits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  serviceName TEXT NOT NULL,
  modelId INTEGER NOT NULL,
  billingCycle TEXT NOT NULL,
  contractFeeUsd REAL NOT NULL DEFAULT 0,
  inputTokensM REAL NOT NULL DEFAULT 0,
  outputTokensM REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT '継続中',
  memo TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (modelId) REFERENCES ai_models(id),
  UNIQUE(serviceName, modelId, billingCycle)
);

-- name: insertModel
INSERT INTO ai_models (provider, modelName, grade, inputPricePer1M, outputPricePer1M)
VALUES (:provider, :modelName, :grade, :inputPricePer1M, :outputPricePer1M);

-- name: insertAudit
INSERT INTO ai_audits (serviceName, modelId, billingCycle, contractFeeUsd, inputTokensM, outputTokensM, status, memo)
VALUES (:serviceName, :modelId, :billingCycle, :contractFeeUsd, :inputTokensM, :outputTokensM, :status, :memo);

-- name: listModels
SELECT id, provider, modelName, grade, inputPricePer1M, outputPricePer1M
FROM ai_models
ORDER BY id ASC;

-- name: listProviders
SELECT DISTINCT provider
FROM ai_models
ORDER BY provider ASC;

-- name: findModelId
SELECT id
FROM ai_models
WHERE id = :id;

-- name: findRawById
SELECT
  id,
  serviceName,
  modelId,
  billingCycle,
  contractFeeUsd,
  inputTokensM,
  outputTokensM,
  status,
  memo
FROM ai_audits
WHERE id = :id;

-- name: update
UPDATE ai_audits
SET serviceName = :serviceName, modelId = :modelId, billingCycle = :billingCycle, contractFeeUsd = :contractFeeUsd, inputTokensM = :inputTokensM, outputTokensM = :outputTokensM, status = :status, memo = :memo
WHERE id = :id;

-- name: deleteById
DELETE FROM ai_audits
WHERE id = :id;
