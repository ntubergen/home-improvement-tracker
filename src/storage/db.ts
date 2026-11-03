import SQLite from 'react-native-sqlite-storage';

SQLite.enablePromise(true);

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabase({name: 'home_tracker.db', location: 'default'});
  await initSchema(_db);
  return _db;
}

async function initSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS home (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status      TEXT NOT NULL DEFAULT 'waiting_labor',
      category    TEXT NOT NULL DEFAULT '',
      images      TEXT NOT NULL DEFAULT '[]',
      notes       TEXT NOT NULL DEFAULT '[]',
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    )
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS blueprints (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      uri        TEXT NOT NULL,
      pins       TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    )
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS tasks (
      id                  TEXT PRIMARY KEY,
      title               TEXT NOT NULL,
      description         TEXT NOT NULL DEFAULT '',
      recurrence          TEXT NOT NULL,
      specific_date       TEXT,
      next_due_date       TEXT NOT NULL,
      last_completed_date TEXT,
      linked_project_id   TEXT,
      category            TEXT NOT NULL DEFAULT '',
      created_at          TEXT NOT NULL,
      updated_at          TEXT NOT NULL
    )
  `);
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const [res] = await db.executeSql('SELECT value FROM settings WHERE key = ?', [key]);
  if (res.rows.length === 0) return null;
  return res.rows.item(0).value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.executeSql(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value],
  );
}

export async function deleteSetting(key: string): Promise<void> {
  const db = await getDb();
  await db.executeSql('DELETE FROM settings WHERE key = ?', [key]);
}
