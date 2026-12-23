CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bank_questions (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS exam_questions (
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  question_id TEXT,
  payload TEXT NOT NULL,
  PRIMARY KEY (exam_id, position)
);
CREATE TABLE IF NOT EXISTS study_rooms (
  code TEXT PRIMARY KEY,
  payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS room_participants (
  room_code TEXT NOT NULL REFERENCES study_rooms(code) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (room_code, participant_key)
);
CREATE TABLE IF NOT EXISTS room_messages (
  room_code TEXT NOT NULL REFERENCES study_rooms(code) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (room_code, position)
);
CREATE TABLE IF NOT EXISTS room_answers (
  room_code TEXT NOT NULL REFERENCES study_rooms(code) ON DELETE CASCADE,
  question_index INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (room_code, question_index)
);
