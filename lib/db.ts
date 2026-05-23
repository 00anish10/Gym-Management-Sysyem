import Database from 'better-sqlite3';
import path from 'path';

const globalForDb = globalThis as unknown as { db?: Database.Database };

function getDb() {
  if (!globalForDb.db) {
    const dbPath = path.join(process.cwd(), 'gym.db');
    globalForDb.db = new Database(dbPath, { timeout: 5000 });
    globalForDb.db.pragma('journal_mode = WAL');
    globalForDb.db.pragma('foreign_keys = ON');
  }
  return globalForDb.db;
}

const db = getDb();

export function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'member',
      weight REAL,
      height REAL,
      body_fat REAL,
      goal TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subscription_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      price REAL NOT NULL,
      description TEXT,
      features TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS member_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      plan_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      payment_method TEXT,
      khalti_transaction_id TEXT,
      auto_renew INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
    );

    CREATE TABLE IF NOT EXISTS payment_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      plan_id INTEGER NOT NULL,
      khalti_pidx TEXT UNIQUE,
      amount REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      payment_method TEXT DEFAULT 'khalti',
      verified_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
    );

    CREATE TABLE IF NOT EXISTS check_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      check_in_time TEXT DEFAULT (datetime('now')),
      check_out_time TEXT,
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      condition TEXT DEFAULT 'good',
      purchase_date TEXT,
      service_due_date TEXT,
      last_service_date TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trainers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      specialty TEXT,
      rating REAL DEFAULT 0,
      bio TEXT,
      photo_url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trainer_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trainer_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      assigned_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (trainer_id) REFERENCES trainers(id),
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT,
      severity TEXT DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      subscription_id INTEGER,
      amount REAL NOT NULL,
      payment_method TEXT,
      status TEXT DEFAULT 'completed',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (subscription_id) REFERENCES member_subscriptions(id)
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      exercise TEXT NOT NULL,
      sets INTEGER,
      reps INTEGER,
      weight REAL,
      date TEXT DEFAULT (date('now')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER UNIQUE,
      notifications_enabled INTEGER DEFAULT 1,
      two_factor_enabled INTEGER DEFAULT 0,
      biometrics_enabled INTEGER DEFAULT 0,
      cctv_enabled INTEGER DEFAULT 0,
      data_backup_enabled INTEGER DEFAULT 0,
      FOREIGN KEY (member_id) REFERENCES members(id)
    );
  `);

  // Migrations for existing databases that were created before schema updates
  const migrations = [
    `ALTER TABLE member_subscriptions ADD COLUMN payment_method TEXT`,
    `ALTER TABLE member_subscriptions ADD COLUMN khalti_transaction_id TEXT`,
    `ALTER TABLE member_subscriptions ADD COLUMN auto_renew INTEGER DEFAULT 0`,
    `ALTER TABLE members ADD COLUMN weight REAL`,
    `ALTER TABLE members ADD COLUMN height REAL`,
    `ALTER TABLE members ADD COLUMN body_fat REAL`,
    `ALTER TABLE members ADD COLUMN goal TEXT`,
    `ALTER TABLE check_ins ADD COLUMN check_out_time TEXT`,
  ];

  for (const sql of migrations) {
    try {
      db.exec(sql);
    } catch {
      // Column already exists — ignore
    }
  }
}

export default db;
