import { DatabaseSync } from 'node:sqlite';
import { performance } from 'perf_hooks';
import crypto from 'crypto';

function generateId() {
  return crypto.randomUUID();
}

async function runPerformanceTest() {
  const db = new DatabaseSync(':memory:');

  // Enable foreign keys
  db.exec('PRAGMA foreign_keys = ON;');

  // Schema from src/db/schema.ts
  db.exec(`
    CREATE TABLE clients (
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
    CREATE TABLE workouts (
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
    CREATE TABLE journal_sessions (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      fingerprint TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(client_id,fingerprint)
    );
    CREATE TABLE journal_exercises (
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
    CREATE TABLE journal_sets (
      exercise_id TEXT NOT NULL REFERENCES journal_exercises(id) ON DELETE CASCADE,
      position INTEGER NOT NULL CHECK(typeof(position)='integer' AND position>=0 AND position<100),
      load REAL NOT NULL CHECK(load>=0),
      reps INTEGER NOT NULL CHECK(typeof(reps)='integer' AND reps>0),
      PRIMARY KEY(exercise_id,position)
    );
    CREATE INDEX idx_workouts_client ON workouts(client_id);
    CREATE INDEX idx_workouts_date ON workouts(date);
    CREATE INDEX idx_journal_client_date ON journal_sessions(client_id,date);
    CREATE INDEX idx_journal_exercise_session ON journal_exercises(session_id,position);
  `);

  console.log('Database initialized.');

  // 1. Data Generation
  console.log('Generating synthetic data...');

  const clientIds = [];
  const insertClient = db.prepare('INSERT INTO clients (id, name, phone, goal, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  
  for (let i = 0; i < 100; i++) {
    const id = generateId();
    clientIds.push(id);
    insertClient.run(id, `Client ${i}`, `+799900000${i}`, 'Goal', 'Notes', new Date().toISOString(), new Date().toISOString());
  }

  // 10,000 workouts
  console.log('Generating 10,000 workouts...');
  db.exec('BEGIN TRANSACTION;');
  const insertWorkout = db.prepare('INSERT INTO workouts (id, client_id, date, time, duration, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 10000; i++) {
    const clientId = clientIds[Math.floor(Math.random() * clientIds.length)];
    insertWorkout.run(generateId(), clientId, '2026-11-27', '10:00', 60, new Date().toISOString(), new Date().toISOString());
  }
  db.exec('COMMIT;');

  // 50,000 journal exercises & 250,000 sets
  console.log('Generating 50,000 journal exercises & 250,000 sets...');
  db.exec('BEGIN TRANSACTION;');
  const insertSession = db.prepare('INSERT INTO journal_sessions (id, client_id, date, title, fingerprint, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const insertExercise = db.prepare('INSERT INTO journal_exercises (id, session_id, position, raw, name, load, sets, reps) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const insertSet = db.prepare('INSERT INTO journal_sets (exercise_id, position, load, reps) VALUES (?, ?, ?, ?)');

  for (let i = 0; i < 50000; i++) {
    const sessionId = generateId();
    const clientId = clientIds[Math.floor(Math.random() * clientIds.length)];
    insertSession.run(sessionId, clientId, '2026-11-27', 'Workout Session', generateId(), new Date().toISOString());

    const exerciseId = generateId();
    insertExercise.run(exerciseId, sessionId, 0, 'raw data', 'Exercise Name', 100, 5, 10);

    for (let s = 0; s < 5; s++) {
      insertSet.run(exerciseId, s, 100, 10);
    }
  }
  db.exec('COMMIT;');
  console.log('Data generation complete.');

  // 2. Performance Tests
  console.log('Running performance tests...');
  const results = [];

  const runTest = (name, query, params = []) => {
    const stmt = db.prepare(query);
    const start = performance.now();
    const res = stmt.all(...params);
    const end = performance.now();
    const duration = end - start;
    results.push({ name, duration: `${duration.toFixed(2)} ms`, rows: res.length });
    return duration;
  };

  // Query performance: workouts
  runTest('Workouts query', 'SELECT * FROM workouts WHERE client_id = ? ORDER BY date DESC LIMIT 20 OFFSET 0', [clientIds[0]]);

  // Pagination
  runTest('Pagination Page 1', 'SELECT * FROM workouts LIMIT 20 OFFSET 0');
  runTest('Pagination Page 5', 'SELECT * FROM workouts LIMIT 20 OFFSET 80');
  runTest('Pagination Page 10', 'SELECT * FROM workouts LIMIT 20 OFFSET 180');
  runTest('Pagination Last Page', 'SELECT * FROM workouts LIMIT 20 OFFSET 9980');

  // Filtering
  runTest('Filtering', 'SELECT * FROM workouts WHERE date = ? AND completed = 0', ['2026-11-27']);

  // Analytics
  runTest('Analytics', `
    SELECT 
      js.client_id, 
      COUNT(js.id) as total_sessions, 
      SUM(je.sets) as total_sets, 
      SUM(je.load * je.sets) as total_load 
    FROM journal_sessions js
    JOIN journal_exercises je ON js.id = je.session_id
    GROUP BY js.client_id
  `);

  // Foreign key check
  runTest('PRAGMA foreign_key_check', 'PRAGMA foreign_key_check;');

  // Results
  console.log('Performance Report:');
  console.table(results);

  db.close();
}

runPerformanceTest().catch(console.error);
