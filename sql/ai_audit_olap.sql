-- name: resetTables
CREATE OR REPLACE TABLE ai_models (
  id INTEGER,
  provider VARCHAR,
  modelName VARCHAR,
  grade VARCHAR,
  inputPricePer1M DOUBLE,
  outputPricePer1M DOUBLE
);

CREATE OR REPLACE TABLE ai_audits (
  id INTEGER,
  serviceName VARCHAR,
  modelId INTEGER,
  billingCycle VARCHAR,
  contractFeeUsd DOUBLE,
  inputTokensM DOUBLE,
  outputTokensM DOUBLE,
  status VARCHAR,
  memo VARCHAR
);
