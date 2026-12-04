import {remindersChanged} from '@/utils/reminderChanges';
/**
 * Trainote Database Service
 * Wrapper around expo-sqlite with type-safe methods
 */

import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { serializedConnection } from './webConnection';
import { acquireBrowserDatabaseLease } from './browserDatabaseLease';
import { workspaceLock } from './workspace';
import { SCHEMA, type Client, type Workout, type Subscription, type Notification } from './schema';
import { normalizePhone, normalizeTelegram } from '@/utils/contacts';
import { CLIENT_DELETE_SQL } from './clientDeletion';
import { SCHEDULE_MIGRATION } from './scheduleSchema';
import { generateId } from '@/utils/id';

// Re-export types for consumers
export type { Client, Workout, Subscription, Notification };

let db: SQLite.SQLiteDatabase | null = null;
let opening: Promise<SQLite.SQLiteDatabase> | null = null;
let releaseBrowserLease: (()=>void)|null=null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  if (!opening) {
    let stage='workspace lease';
    opening = (async () => {
      if(Platform.OS==='web')releaseBrowserLease=await acquireBrowserDatabaseLease();
      stage='sqlite open';
      const raw = await SQLite.openDatabaseAsync(workspaceLock.required());
      const connection = serializedConnection(raw, Platform.OS !== 'web');
      try {
        stage='foreign keys';
        await connection.execAsync('PRAGMA foreign_keys = ON;');
        stage='schema';
        await connection.execAsync(SCHEMA);
        // Additive migration for databases created before Telegram support.
        stage='client migration';
        const columns = await connection.getAllAsync<{ name: string }>('PRAGMA table_info(clients)');
        if (!columns.some(column => column.name === 'telegram')) {
          await connection.execAsync('ALTER TABLE clients ADD COLUMN telegram TEXT');
        }
        if (!columns.some(column => column.name === 'pinned')) {
          await connection.execAsync('ALTER TABLE clients ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1))');
        }
        if (!columns.some(column => column.name === 'training_format')) {
          await connection.execAsync("ALTER TABLE clients ADD COLUMN training_format TEXT NOT NULL DEFAULT 'unspecified' CHECK(training_format IN ('unspecified','online','offline'))");
        }
        stage='schedule migration';
        await connection.withExclusiveTransactionAsync(async tx => {
          await tx.execAsync(SCHEDULE_MIGRATION);
          const journalColumns=await tx.getAllAsync<{name:string}>('PRAGMA table_info(journal_exercises)');
          if(!journalColumns.some(c=>c.name==='catalog_id'))await tx.execAsync('ALTER TABLE journal_exercises ADD COLUMN catalog_id TEXT');
          if(!journalColumns.some(c=>c.name==='load_unit'))await tx.execAsync("ALTER TABLE journal_exercises ADD COLUMN load_unit TEXT NOT NULL DEFAULT 'unspecified' CHECK(load_unit IN ('unspecified','kg','lb','bodyweight','assistance_kg','assistance_lb','machine'))");
        });
        db = connection;
        return connection;
      } catch (e) {
        try{await connection.closeAsync();}catch{/* Preserve the original failure. */}
        throw e;
      }
    })().catch(error=>{
      releaseBrowserLease?.();releaseBrowserLease=null;
      const message=error instanceof Error?error.message:String(error);
      if(Platform.OS==='web')console.warn('[Trainote SQLite] stage:',stage,'isolated:',globalThis.crossOriginIsolated,'error:',message.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,'[id]'));
      if(Platform.OS==='web'&&/sqlite3_open_v2|unable to open database|cannot create file|NoModificationAllowedError|OPFS/i.test(message))throw Error('Не удалось открыть локальное хранилище. Закройте другие вкладки Trainote и перезапустите браузер. Не очищайте данные сайта. Этап: '+stage+'. Код: '+message);
      throw error;
    }).finally(() => { opening = null; });
  }
  return opening;
};

export const closeDatabase = async (): Promise<void> => {
  if (opening) await opening;
  if (db) {
    await db.closeAsync();
    db = null;
    releaseBrowserLease?.();releaseBrowserLease=null;
  }
};

// Helper to convert row to camelCase
const toCamelCase = <T extends Record<string, any>>(row: T): T => {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(row)) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    result[camelKey] = value;
  }
  return result as T;
};

// Helper to convert camelCase to snake_case for SQL
const toSnakeCase = (obj: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    result[snakeKey] = value;
  }
  return result;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _toSnakeCase = toSnakeCase;

// ========== Clients ==========

async function assertPhoneAvailable(database: SQLite.SQLiteDatabase, phone: string | null | undefined, ownId?: string) {
  const normalized = normalizePhone(phone);
  if (!normalized) return;
  const rows = await database.getAllAsync<{ id: string; name: string; phone: string | null }>('SELECT id, name, phone FROM clients WHERE phone IS NOT NULL');
  const duplicate = rows.find(row => row.id !== ownId && normalizePhone(row.phone) === normalized);
  if (duplicate) throw new Error(`Этот номер уже указан у подопечного «${duplicate.name}».`);
}


export const createClient = async (client: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>): Promise<Client> => {
  const database = await getDatabase();
  const id = generateId();
  const now = new Date().toISOString();

  const telegram = normalizeTelegram(client.telegram);
  await database.withExclusiveTransactionAsync(async tx => {
    await assertPhoneAvailable(tx, client.phone);
    await tx.runAsync(
      `INSERT INTO clients (id, name, phone, telegram, email, goal, notes, avatar_color, archived, training_format, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, client.name, client.phone ?? null, telegram || null, client.email ?? null, client.goal ?? null,
       client.notes ?? null, client.avatarColor ?? null, client.archived ?? 0, client.trainingFormat ?? 'unspecified', now, now]
    );
  });
  return { ...client, trainingFormat: client.trainingFormat ?? 'unspecified', telegram: telegram || null, id, createdAt: now, updatedAt: now };
};

export const getClients = async (includeArchived = false): Promise<Client[]> => {
  const database = await getDatabase();
  const query = includeArchived
    ? 'SELECT * FROM clients ORDER BY created_at DESC'
    : 'SELECT * FROM clients WHERE archived = 0 ORDER BY created_at DESC';

  const rows = await database.getAllAsync(query);
  return rows.map((row: any) => toCamelCase(row)) as Client[];
};

export const getClientById = async (id: string): Promise<Client | null> => {
  const database = await getDatabase();
  const row = await database.getFirstAsync('SELECT * FROM clients WHERE id = ?', [id]);
  return row ? toCamelCase(row) as Client : null;
};

export const updateClient = async (id: string, updates: Partial<Omit<Client, 'id' | 'createdAt'>>): Promise<Client | null> => {
  const database = await getDatabase();
  const now = new Date().toISOString();

  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (['name','phone','telegram','email','goal','notes','avatarColor','archived','pinned','trainingFormat'].includes(key)) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      fields.push(`${snakeKey} = ?`);
      values.push(key === 'telegram' ? normalizeTelegram(typeof value === 'string' ? value : null) || null : value ?? null);
    }
  }

  if (fields.length === 0) return getClientById(id);

  fields.push('updated_at = ?');
  values.push(now);
  values.push(id);

  await database.withExclusiveTransactionAsync(async tx => {
    if (updates.phone !== undefined) {
      const original = await tx.getFirstAsync<{ phone: string | null }>('SELECT phone FROM clients WHERE id = ?', [id]);
      if (normalizePhone(original?.phone) !== normalizePhone(updates.phone)) {
        await assertPhoneAvailable(tx, updates.phone, id);
      }
    }
    await tx.runAsync(`UPDATE clients SET ${fields.join(', ')} WHERE id = ?`, values);
  });

  return getClientById(id);
};

export const archiveClient = async (id: string, archived = true): Promise<Client | null> => {
  return updateClient(id, { archived: archived ? 1 : 0 });
};

export const deleteClient = async (id: string): Promise<boolean> => {
  const database = await getDatabase();
  let deleted = false;
  await database.withExclusiveTransactionAsync(async tx => {
    const client = await tx.getFirstAsync<{id: string}>('SELECT id FROM clients WHERE id = ?', [id]);
    if (!client) return;
    await tx.runAsync('DELETE FROM journal_inbox_draft WHERE client_id=?',[id]);
    await tx.runAsync('DELETE FROM journal_drafts WHERE client_id=?',[id]);
    await tx.runAsync('DELETE FROM journal_session_drafts WHERE client_id=? OR session_id IN (SELECT id FROM journal_sessions WHERE client_id=?)',[id,id]);
    // Explicitly remove invalid single-client events and preserve shared events.
    for (const sql of CLIENT_DELETE_SQL) {
      const result = await tx.runAsync(sql, sql.includes('<> ?') ? [id, id] : [id]);
      if (sql === CLIENT_DELETE_SQL[CLIENT_DELETE_SQL.length - 1]) deleted = result.changes > 0;
    }
    // In case this connection does not enforce cascades, remove orphan links.
    await tx.runAsync('DELETE FROM schedule_participants WHERE NOT EXISTS (SELECT 1 FROM schedule_events e WHERE e.id = schedule_participants.event_id)');
    await tx.runAsync('DELETE FROM block_debits WHERE NOT EXISTS (SELECT 1 FROM schedule_events e WHERE e.id=block_debits.event_id)');
    await tx.runAsync('DELETE FROM schedule_block_rules WHERE NOT EXISTS (SELECT 1 FROM schedule_events e WHERE e.id=schedule_block_rules.event_id)');
  });
  if(deleted)remindersChanged();
  return deleted;
};

// ========== Workouts ==========

export const createWorkout = async (workout: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>): Promise<Workout> => {
  const database = await getDatabase();
  const id = generateId();
  const now = new Date().toISOString();

  await database.runAsync(
    `INSERT INTO workouts (id, client_id, date, time, duration, type, notes, completed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, workout.clientId, workout.date, workout.time, workout.duration,
     workout.type ?? null, workout.notes ?? null, workout.completed ?? 0, now, now]
  );

  return { ...workout, id, createdAt: now, updatedAt: now };
};

export const getWorkoutsByDate = async (date: string): Promise<Workout[]> => {
  const database = await getDatabase();
  const rows = await database.getAllAsync(
    'SELECT * FROM workouts WHERE date = ? ORDER BY time ASC',
    [date]
  );
  return rows.map((row: any) => toCamelCase(row)) as Workout[];
};

export const getWorkoutsByClient = async (clientId: string): Promise<Workout[]> => {
  const database = await getDatabase();
  const rows = await database.getAllAsync(
    'SELECT * FROM workouts WHERE client_id = ? ORDER BY date DESC, time ASC',
    [clientId]
  );
  return rows.map((row: any) => toCamelCase(row)) as Workout[];
};

// ========== Subscriptions ==========

export const createSubscription = async (sub: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<Subscription> => {
  const database = await getDatabase();
  const id = generateId();
  const now = new Date().toISOString();

  await database.runAsync(
    `INSERT INTO subscriptions (id, client_id, name, total_sessions, used_sessions, price, start_date, end_date, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, sub.clientId, sub.name, sub.totalSessions, sub.usedSessions,
     sub.price ?? null, sub.startDate, sub.endDate ?? null, sub.active ?? 1, now, now]
  );

  return { ...sub, id, createdAt: now, updatedAt: now };
};

export const getSubscriptionsByClient = async (clientId: string): Promise<Subscription[]> => {
  const database = await getDatabase();
  const rows = await database.getAllAsync(
    'SELECT * FROM subscriptions WHERE client_id = ? ORDER BY start_date DESC',
    [clientId]
  );
  return rows.map((row: any) => toCamelCase(row)) as Subscription[];
};

// ========== Notifications ==========

export const getNotifications = async (unreadOnly = false): Promise<Notification[]> => {
  const database = await getDatabase();
  const query = unreadOnly
    ? 'SELECT * FROM notifications WHERE read = 0 ORDER BY created_at DESC'
    : 'SELECT * FROM notifications ORDER BY created_at DESC';

  const rows = await database.getAllAsync(query);
  return rows.map((row: any) => toCamelCase(row)) as Notification[];
};

export const markNotificationRead = async (id: string): Promise<void> => {
  const database = await getDatabase();
  await database.runAsync('UPDATE notifications SET read = 1 WHERE id = ?', [id]);
};

// ========== Seeding ==========

export const seedDemoData = async (): Promise<void> => {
  const database = await getDatabase();

  // Check if already seeded
  const countResult = await database.getFirstAsync('SELECT COUNT(*) as count FROM clients');
  if (countResult && (countResult as any).count > 0) return;

  const now = new Date().toISOString();
  const today = new Date().toISOString().split('T')[0];

  // Demo clients
  const clients: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>[] = [
    {
      name: 'Анна Петрова',
      phone: '+7 (999) 123-45-67',
      email: 'anna@example.com',
      goal: 'Похудение 5 кг',
      notes: 'Предпочитает силовые тренировки',
      avatarColor: '#5A8A8A',
      archived: 0,
      status: 'active',
    },
    {
      name: 'Михаил Волков',
      phone: '+7 (999) 234-56-78',
      email: 'mikhail@example.com',
      goal: 'Набор массы',
      notes: 'Есть травма плеча, избегать пресса',
      avatarColor: '#C4A35A',
      archived: 0,
      status: 'active',
    },
    {
      name: 'Елена Соколова',
      phone: '+7 (999) 345-67-89',
      email: 'elena@example.com',
      goal: 'Подготовка к марафону',
      notes: 'Бег 3 раза в неделю',
      avatarColor: '#B86A6A',
      archived: 0,
      status: 'active',
    },
    {
      name: 'Дмитрий Козлов',
      phone: '+7 (999) 456-78-90',
      email: 'dmitry@example.com',
      goal: 'Общее укрепление',
      notes: 'Новичок, нужна базовая программа',
      avatarColor: '#6A9C6A',
      archived: 0,
      status: 'active',
    },
    {
      name: 'Ольга Морозова',
      phone: '+7 (999) 567-89-01',
      email: 'olga@example.com',
      goal: 'Йога и гибкость',
      notes: 'Занятия только вечером',
      avatarColor: '#A8C8C8',
      archived: 0,
      status: 'active',
    },
  ];

  const createdClients: Client[] = [];
  for (const client of clients) {
    const created = await createClient(client);
    createdClients.push(created);
  }

  // Demo workouts for today
  if (createdClients.length >= 4) {
    const todayWorkouts = [
      { clientId: createdClients[0].id, date: today, time: '09:00', duration: 60, type: 'Силовая', notes: 'Ноги + ядро', completed: 0 },
      { clientId: createdClients[1].id, date: today, time: '11:30', duration: 45, type: 'Функционал', notes: 'Верх тела', completed: 0 },
      { clientId: createdClients[2].id, date: today, time: '16:00', duration: 90, type: 'Бег', notes: 'Длинный бег 15км', completed: 0 },
      { clientId: createdClients[3].id, date: today, time: '19:00', duration: 60, type: 'Базовый', notes: 'Full body', completed: 0 },
    ];

    for (const workout of todayWorkouts) {
      await createWorkout(workout);
    }
  }

  // Demo subscriptions
  for (const client of createdClients.slice(0, 3)) {
    await createSubscription({
      clientId: client.id,
      name: 'Абонемент 12 занятий',
      totalSessions: 12,
      usedSessions: Math.floor(Math.random() * 5) + 1,
      price: 12000,
      startDate: today,
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      active: 1,
    });
  }

  // Demo notifications
  await database.runAsync(
    `INSERT INTO notifications (id, title, body, type, read, related_id, created_at) VALUES
    (?, ?, ?, ?, ?, ?, ?),
    (?, ?, ?, ?, ?, ?, ?),
    (?, ?, ?, ?, ?, ?, ?)`,
    [
      generateId(), 'Новая запись', 'Анна Петрова записалась на 09:00 завтра', 'booking', 0, null, now,
      generateId(), 'Напоминание', 'У Михаила Волкова заканчивается абонемент', 'subscription', 0, null, now,
      generateId(), 'Отмена', 'Елена Соколова отменила тренировку на 16:00', 'cancellation', 1, null, now,
    ]
  );
};