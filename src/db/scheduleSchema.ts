// Preserve the legacy workouts table. Copy its rows once, inside a transaction.
export const SCHEDULE_MIGRATION = `
CREATE TABLE IF NOT EXISTS schedule_migrations (id TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS schedule_events (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL, date TEXT NOT NULL,
 time TEXT NOT NULL, duration INTEGER NOT NULL, notes TEXT,
 status TEXT NOT NULL CHECK(status IN ('scheduled','completed','cancelled','no_show')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedule_participants (
 event_id TEXT NOT NULL REFERENCES schedule_events(id) ON DELETE CASCADE,
 client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
 PRIMARY KEY(event_id,client_id)
);
CREATE INDEX IF NOT EXISTS idx_schedule_date ON schedule_events(date,time);
CREATE INDEX IF NOT EXISTS idx_schedule_status_date ON schedule_events(status,date,time);
CREATE INDEX IF NOT EXISTS idx_schedule_participant_client ON schedule_participants(client_id,event_id);
INSERT OR IGNORE INTO schedule_events(id,title,kind,date,time,duration,notes,status,created_at,updated_at)
 SELECT id,COALESCE(NULLIF(TRIM(type),''),'Тренировка'),'personal',date,time,duration,notes,
 CASE WHEN completed=1 THEN 'completed' ELSE 'scheduled' END,created_at,updated_at
 FROM workouts WHERE NOT EXISTS(SELECT 1 FROM schedule_migrations WHERE id='events-v1');
INSERT OR IGNORE INTO schedule_participants(event_id,client_id)
 SELECT w.id,w.client_id FROM workouts w JOIN clients c ON c.id=w.client_id
 WHERE NOT EXISTS(SELECT 1 FROM schedule_migrations WHERE id='events-v1');
INSERT OR IGNORE INTO schedule_migrations(id) VALUES('events-v1');
`;
