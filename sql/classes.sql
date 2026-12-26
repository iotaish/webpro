-- name: createTable
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course TEXT NOT NULL,
  day TEXT NOT NULL,
  period TEXT NOT NULL,
  room TEXT NOT NULL,
  teacher TEXT NOT NULL DEFAULT '',
  credits INTEGER NOT NULL DEFAULT 2,
  memo TEXT NOT NULL DEFAULT '',
  UNIQUE(course, day, period, room)
);

-- name: list
SELECT id, course, day, period, room, teacher, credits, memo
FROM classes
WHERE (:day = '' OR day = :day)
  AND (:q = '' OR LOWER(course) LIKE '%' || LOWER(:q) || '%' ESCAPE '\' OR LOWER(room) LIKE '%' || LOWER(:q) || '%' ESCAPE '\' OR LOWER(teacher) LIKE '%' || LOWER(:q) || '%' ESCAPE '\' OR LOWER(memo) LIKE '%' || LOWER(:q) || '%' ESCAPE '\')
ORDER BY
  CASE day WHEN '月' THEN 1 WHEN '火' THEN 2 WHEN '水' THEN 3 WHEN '木' THEN 4 WHEN '金' THEN 5 WHEN '土' THEN 6 ELSE 99 END ASC,
  CASE WHEN CAST(period AS INTEGER) > 0 THEN 0 ELSE 1 END ASC,
  CAST(period AS INTEGER) ASC,
  period ASC,
  id ASC;

-- name: findById
SELECT id, course, day, period, room, teacher, credits, memo
FROM classes
WHERE id = :id;

-- name: insert
INSERT INTO classes (course, day, period, room, teacher, credits, memo)
VALUES (:course, :day, :period, :room, :teacher, :credits, :memo);

-- name: update
UPDATE classes
SET course = :course, day = :day, period = :period, room = :room, teacher = :teacher, credits = :credits, memo = :memo
WHERE id = :id;

-- name: deleteById
DELETE FROM classes
WHERE id = :id;
