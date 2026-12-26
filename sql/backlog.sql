-- name: createTable
CREATE TABLE IF NOT EXISTS backlog (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  platform TEXT NOT NULL,
  yearsStacked INTEGER NOT NULL DEFAULT 0,
  estimatedHours INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT '未着手',
  memo TEXT NOT NULL DEFAULT '',
  UNIQUE(title, type, platform)
);

-- name: list
SELECT id, title, type, platform, yearsStacked, estimatedHours, status, memo
FROM backlog
WHERE (:type = '' OR type = :type)
  AND (:status = '' OR status = :status)
  AND (:q = '' OR LOWER(title) LIKE '%' || LOWER(:q) || '%' ESCAPE '\' OR LOWER(platform) LIKE '%' || LOWER(:q) || '%' ESCAPE '\' OR LOWER(memo) LIKE '%' || LOWER(:q) || '%' ESCAPE '\')
ORDER BY id ASC;

-- name: findById
SELECT id, title, type, platform, yearsStacked, estimatedHours, status, memo
FROM backlog
WHERE id = :id;

-- name: insert
INSERT INTO backlog (title, type, platform, yearsStacked, estimatedHours, status, memo)
VALUES (:title, :type, :platform, :yearsStacked, :estimatedHours, :status, :memo);

-- name: update
UPDATE backlog
SET title = :title, type = :type, platform = :platform, yearsStacked = :yearsStacked, estimatedHours = :estimatedHours, status = :status, memo = :memo
WHERE id = :id;

-- name: deleteById
DELETE FROM backlog
WHERE id = :id;
