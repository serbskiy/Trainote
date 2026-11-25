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
 ambiguous INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_journal_client_date ON journal_sessions(client_id,date);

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