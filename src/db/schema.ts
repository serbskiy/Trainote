/**
 * Trainote Database Schema
 * SQLite tables for clients, workouts, subscriptions
 */

export const SCHEMA = `
-- Clients table
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  telegram TEXT,
  email TEXT,
  goal TEXT,
  notes TEXT,
  avatar_color TEXT,
  archived INTEGER DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1)),
  training_format TEXT NOT NULL DEFAULT 'unspecified' CHECK(training_format IN ('unspecified','online','offline')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Workouts table
CREATE TABLE IF NOT EXISTS workouts (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  duration INTEGER NOT NULL,
  type TEXT,
  notes TEXT,
  completed INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

-- Subscriptions table (абонементы)
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  name TEXT NOT NULL,
  total_sessions INTEGER NOT NULL,
  used_sessions INTEGER DEFAULT 0,
  price REAL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL,
  read INTEGER DEFAULT 0,
  related_id TEXT,
  created_at TEXT NOT NULL
);

-- Imported training history (separate from timed schedule events)
CREATE TABLE IF NOT EXISTS journal_sessions (
 id TEXT PRIMARY KEY,
 client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
 date TEXT NOT NULL,
 title TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 created_at TEXT NOT NULL,
 UNIQUE(client_id,fingerprint)
);
CREATE TABLE IF NOT EXISTS journal_exercises (
 id TEXT PRIMARY KEY,
 session_id TEXT NOT NULL REFERENCES journal_sessions(id) ON DELETE CASCADE,
 position INTEGER NOT NULL,
 raw TEXT NOT NULL,
 name TEXT NOT NULL,
 load REAL,
 sets INTEGER,
 reps INTEGER,
 ambiguous INTEGER NOT NULL DEFAULT 1,
 catalog_id TEXT,
 load_unit TEXT NOT NULL DEFAULT 'unspecified' CHECK(load_unit IN ('unspecified','kg','lb','bodyweight','assistance_kg','assistance_lb','machine'))
);
-- Optional detailed sets; legacy grouped exercises remain unchanged.
CREATE TABLE IF NOT EXISTS journal_sets (
 exercise_id TEXT NOT NULL REFERENCES journal_exercises(id) ON DELETE CASCADE,
 position INTEGER NOT NULL CHECK(typeof(position)='integer' AND position>=0 AND position<100),
 load REAL NOT NULL CHECK(load>=0),
 reps INTEGER NOT NULL CHECK(typeof(reps)='integer' AND reps>0),
 PRIMARY KEY(exercise_id,position)
);
CREATE INDEX IF NOT EXISTS idx_journal_client_date ON journal_sessions(client_id,date);
CREATE INDEX IF NOT EXISTS idx_journal_client_page ON journal_sessions(client_id,date DESC,created_at DESC,id);
CREATE INDEX IF NOT EXISTS idx_journal_exercise_session ON journal_exercises(session_id,position);

-- Independent quick-entry draft; never overwrites a client's scoped draft.
CREATE TABLE IF NOT EXISTS journal_inbox_draft (
 id TEXT PRIMARY KEY CHECK(id='inbox'),
 client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
 payload TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS journal_session_drafts (
 session_id TEXT NOT NULL REFERENCES journal_sessions(id) ON DELETE CASCADE,
 mode TEXT NOT NULL CHECK(mode IN ('edit','copy')),
 client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
 payload TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 PRIMARY KEY(session_id,mode)
);
CREATE TABLE IF NOT EXISTS journal_drafts (
 client_id TEXT PRIMARY KEY REFERENCES clients(id) ON DELETE CASCADE,
 payload TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS custom_exercises (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, muscle_group TEXT NOT NULL, aliases TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workout_templates (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL
);
-- Non-financial training blocks; legacy subscriptions are preserved separately.
CREATE TABLE IF NOT EXISTS training_blocks (
 id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
 name TEXT NOT NULL, total INTEGER NOT NULL CHECK(total>0), initial_used INTEGER NOT NULL CHECK(initial_used>=0 AND initial_used<=total),
 start_date TEXT NOT NULL, end_date TEXT, created_local TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0 CHECK(closed IN (0,1))
);
CREATE TABLE IF NOT EXISTS schedule_block_rules (
 event_id TEXT PRIMARY KEY REFERENCES schedule_events(id) ON DELETE CASCADE,
 counted INTEGER NOT NULL CHECK(counted IN (0,1))
);
CREATE TABLE IF NOT EXISTS block_debits (
 event_id TEXT NOT NULL REFERENCES schedule_events(id) ON DELETE CASCADE,
 client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
 block_id TEXT NOT NULL REFERENCES training_blocks(id) ON DELETE CASCADE,
 PRIMARY KEY(event_id,client_id)
);
CREATE INDEX IF NOT EXISTS idx_blocks_client ON training_blocks(client_id,start_date);
CREATE INDEX IF NOT EXISTS idx_debits_block ON block_debits(block_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
CREATE INDEX IF NOT EXISTS idx_workouts_client ON workouts(client_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_client ON subscriptions(client_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
`;

export type Client = {
  id: string;
  name: string;
  phone: string;
  telegram?: string | null;
  email?: string;
  goal: string;
  notes: string;
  avatarColor?: string;
  status: 'active' | 'inactive' | 'archived';
  archived: number;
  pinned?: number;
  trainingFormat?: 'unspecified' | 'online' | 'offline';
  blockInfo?: {
    total: number;
    used: number;
    remaining: number;
    expiryDate: string;
    isDebt?: boolean;
    debtAmount?: number;
  };
  lastWorkout?: string;
  nextWorkout?: string;
  createdAt: string;
  updatedAt: string;
};

export type Workout = {
  id: string;
  clientId: string;
  date: string;
  time: string;
  duration: number;
  type?: string;
  notes?: string;
  completed: number;
  createdAt: string;
  updatedAt: string;
};

export type Subscription = {
  id: string;
  clientId: string;
  name: string;
  totalSessions: number;
  usedSessions: number;
  price?: number;
  startDate: string;
  endDate?: string;
  active: number;
  createdAt: string;
  updatedAt: string;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  type: string;
  read: number;
  relatedId?: string;
  createdAt: string;
};