import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as SQLite from 'expo-sqlite';
import { SCHEMA } from '../src/db/schema.ts';
import { SCHEDULE_MIGRATION } from '../src/db/scheduleSchema.ts';

// Helper to initialize isolated in-memory DB with full schema and migrations
async function setupTestDb() {
  const db = await SQLite.openDatabaseAsync(':memory:');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync(SCHEMA);
  await db.execAsync(SCHEDULE_MIGRATION);
  return db;
}

test('Synthetic load testing - 100 clients, 10k workouts, 50k exercises, 250k sets', async (t) => {
  const db = await setupTestDb();

  console.log('\n--- STARTING SYNTHETIC DATA GENERATION ---');
  const startGen = Date.now();

  // 1. Seed 100 Clients
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (let i = 1; i <= 100; i++) {
      const id = `client-${String(i).padStart(3, '0')}`;
      const name = `Client ${i}`;
      const phone = `+7900123${String(i).padStart(4, '0')}`;
      await tx.runAsync(
        `INSERT INTO clients (id, name, phone, archived, created_at, updated_at) VALUES (?, ?, ?, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [id, name, phone]
      );
    }
  });

  // Verify client count
  const clientCount = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM clients');
  assert.equal(clientCount?.count, 100);

  // 2. Seed 10,000 Workouts / Journal Sessions
  // 100 clients * 100 workouts each = 10,000 workouts
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (let c = 1; c <= 100; c++) {
      const clientId = `client-${String(c).padStart(3, '0')}`;
      for (let w = 1; w <= 100; w++) {
        const id = `session-${c}-${w}`;
        const date = `2026-0${(w % 9) + 1}-${String((w % 28) + 1).padStart(2, '0')}`;
        const fingerprint = `fp-${c}-${w}`;
        await tx.runAsync(
          `INSERT INTO journal_sessions (id, client_id, date, title, fingerprint, created_at, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [id, clientId, date, `Workout ${w}`, fingerprint]
        );
        await tx.runAsync(
          `INSERT INTO workouts (id, client_id, date, time, duration, completed, created_at, updated_at) VALUES (?, ?, ?, '10:00', 60, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [`workout-${c}-${w}`, clientId, date]
        );
      }
    }
  });

  const sessionCount = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM journal_sessions');
  assert.equal(sessionCount?.count, 10000);

  // 3. Seed 50,000 Exercises (5 per workout)
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (let c = 1; c <= 100; c++) {
      for (let w = 1; w <= 100; w++) {
        const sessionId = `session-${c}-${w}`;
        for (let e = 1; e <= 5; e++) {
          const exId = `ex-${c}-${w}-${e}`;
          await tx.runAsync(
            `INSERT INTO journal_exercises (id, session_id, position, name, load_unit) VALUES (?, ?, ?, ?, 'kg')`,
            [exId, sessionId, e, `Exercise ${e}`]
          );
        }
      }
    }
  });

  const exerciseCount = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM journal_exercises');
  assert.equal(exerciseCount?.count, 50000);

  // 4. Seed 250,000 Sets (5 per exercise)
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (let c = 1; c <= 100; c++) {
      for (let w = 1; w <= 100; w++) {
        for (let e = 1; e <= 5; e++) {
          const exId = `ex-${c}-${w}-${e}`;
          for (let s = 1; s <= 5; s++) {
            await tx.runAsync(
              `INSERT INTO journal_sets (exercise_id, position, reps, load) VALUES (?, ?, ?, ?)`,
              [exId, s, 10, 50 + s * 2]
            );
          }
        }
      }
    }
  });

  const setCount = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM journal_sets');
  assert.equal(setCount?.count, 250000);

  const genDuration = Date.now() - startGen;
  console.log(`Generation completed in ${genDuration} ms`);

  // --- PERFORMANCE METRICS & BENCHMARKS ---

  // Benchmark 1: Paginated Workout Query (Target: < 10ms)
  const p1Start = Date.now();
  const page1 = await db.getAllAsync(
    `SELECT * FROM workouts WHERE client_id = ? ORDER BY date DESC, time ASC LIMIT 20 OFFSET 0`,
    ['client-001']
  );
  const p1Time = Date.now() - p1Start;
  assert.equal(page1.length, 20);
  console.log(`Benchmark 1: Page 1 query time = ${p1Time} ms`);

  // Benchmark 2: Deep Pagination (Target: < 20ms)
  const p2Start = Date.now();
  const page5 = await db.getAllAsync(
    `SELECT * FROM workouts WHERE client_id = ? ORDER BY date DESC, time ASC LIMIT 20 OFFSET 80`,
    ['client-001']
  );
  const p2Time = Date.now() - p2Start;
  assert.equal(page5.length, 20);
  console.log(`Benchmark 2: Page 5 query time = ${p2Time} ms`);

  // Benchmark 3: Analytics / Aggregation Query over 250,000 sets (Target: < 150ms)
  const aggStart = Date.now();
  const analytics = await db.getAllAsync(
    `SELECT s.client_id, COUNT(DISTINCT s.id) as session_count, COUNT(e.id) as exercise_count, SUM(st.reps * st.load) as total_volume
     FROM journal_sessions s
     JOIN journal_exercises e ON e.session_id = s.id
     JOIN journal_sets st ON st.exercise_id = e.id
     WHERE s.client_id = ?
     GROUP BY s.client_id`,
    ['client-001']
  );
  const aggTime = Date.now() - aggStart;
  assert.equal(analytics.length, 1);
  console.log(`Benchmark 3: Analytics query time = ${aggTime} ms`);

  // --- DATA INTEGRITY CHECKS ---

  // 1. Foreign key integrity check
  const fkCheck = await db.getAllAsync(`PRAGMA foreign_key_check;`);
  assert.equal(fkCheck.length, 0, 'Foreign key check failed!');
  console.log('PRAGMA foreign_key_check: PASSED (0 violations)');

  // 2. Orphan check
  const orphanExercises = await db.getAllAsync(
    `SELECT * FROM journal_exercises WHERE session_id NOT IN (SELECT id FROM journal_sessions)`
  );
  assert.equal(orphanExercises.length, 0);

  const orphanSets = await db.getAllAsync(
    `SELECT * FROM journal_sets WHERE exercise_id NOT IN (SELECT id FROM journal_exercises)`
  );
  assert.equal(orphanSets.length, 0);

  console.log('Orphan Integrity Check: PASSED');

  await db.closeAsync();
});
