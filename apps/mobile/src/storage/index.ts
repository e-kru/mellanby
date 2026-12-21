/**
 * Native-only encrypted health diary. Do not introduce web, Expo Go, or
 * unencrypted fallback persistence. Only this module owns the database handle.
 */
import { AppState, Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';

export type Entry = {
  id: string;
  kind: string;
  timestamp: string;
  values: Record<string, string | number | boolean>;
  note?: string;
};

export interface DataStore {
  readEntries(): Promise<Entry[]>;
  insertEntry(entry: Entry): Promise<void>;
  insertEntries(entries: readonly Entry[]): Promise<void>;
  updateEntry(entry: Entry): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  deleteAll(): Promise<void>;
}

const DB_NAME = 'mellanby-v1.db';
const KEY_NAME = 'mellanby.db.key.v1';
// Never mix authenticated and unauthenticated values under this service name.
const KEY_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainService: 'mellanby.health.database.v1',
  requireAuthentication: true,
  keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
  authenticationPrompt: 'Entsperre deine lokalen Gesundheitsdaten.',
};
const FILE_NAMES = [DB_NAME, `${DB_NAME}-journal`, `${DB_NAME}-wal`, `${DB_NAME}-shm`];
const KEY_PATTERN = /^[0-9a-f]{64}$/;
const SCHEMA_VERSION = 1;

type ErrorCode = 'unsupported' | 'biometrics' | 'authentication' | 'key_missing' |
  'encryption' | 'database' | 'locked' | 'validation' | 'delete_failed';

export class StorageError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'StorageError';
  }
}

function locked(): StorageError {
  return new StorageError('locked', 'Deine Daten sind gesperrt. Bitte entsperre die App erneut.');
}

let db: SQLite.SQLiteDatabase | null = null;
let accessible = false;
let epoch = 0;
// Serializes native operations and transitions, including writes during lock.
let queue: Promise<void> = Promise.resolve();
function serialized<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task, task);
  queue = result.then(() => undefined, () => undefined);
  return result;
}

function dbFiles(): File[] {
  return FILE_NAMES.map((name) => new File(SQLite.defaultDatabaseDirectory, name));
}

function ensureCurrent(expected: number): void {
  if (epoch !== expected) throw locked();
}

function requireConnection(expected: number): SQLite.SQLiteDatabase {
  ensureCurrent(expected);
  if (!accessible || !db) throw locked();
  return db;
}

async function closeConnection(): Promise<void> {
  if (db) {
    // Retain the handle if closing fails. Never open a second connection then.
    await db.closeAsync();
    db = null;
  }
}

function validateEntry(entry: unknown): asserts entry is Entry {
  if (!entry || typeof entry !== 'object') throw invalid();
  const e = entry as Partial<Entry>;
  if (typeof e.id !== 'string' || e.id.length < 1 || e.id.length > 200 ||
      typeof e.kind !== 'string' || e.kind.length < 1 || e.kind.length > 100 ||
      typeof e.timestamp !== 'string' || !Number.isFinite(Date.parse(e.timestamp)) ||
      e.timestamp.length > 64 || !e.values || typeof e.values !== 'object' ||
      Array.isArray(e.values) || Object.entries(e.values).length > 100 ||
      (e.note !== undefined && (typeof e.note !== 'string' || e.note.length > 20000))) {
    throw invalid();
  }
  for (const [k, v] of Object.entries(e.values)) {
    if (!k || k.length > 100 || ['__proto__', 'constructor', 'prototype'].includes(k) ||
      !((typeof v === 'string' && v.length <= 20000) || typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v)))) throw invalid();
  }
}

function invalid(): StorageError {
  return new StorageError('validation', 'Der Eintrag konnte nicht verarbeitet werden. Bitte überprüfe deine Angaben.');
}

function validateId(id: string): void {
  if (typeof id !== 'string' || id.length < 1 || id.length > 200) throw invalid();
}

async function migrate(connection: SQLite.SQLiteDatabase): Promise<void> {
  // Read schema after unlock: with a wrong key, SQLCipher must fail here before
  // creation/migration. Existing databases are NEVER reset due to an error.
  await connection.getFirstAsync('SELECT count(*) FROM sqlite_master');
  const result = await connection.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (!result || ![0, SCHEMA_VERSION].includes(result.user_version)) {
    throw new StorageError('database', 'Diese Datenbankversion wird nicht unterstützt. Die vorhandenen Daten bleiben unverändert.');
  }
  const journal = await connection.getFirstAsync<{ journal_mode: string }>('PRAGMA journal_mode = DELETE');
  if (journal?.journal_mode.toLowerCase() !== 'delete') {
    throw new StorageError('database', 'Die verschlüsselte Datenbank konnte nicht sicher konfiguriert werden.');
  }
  await connection.execAsync('PRAGMA temp_store = MEMORY; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;');
  if (result.user_version === 0) {
    const tables = await connection.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
    if (tables.length !== 0) {
      throw new StorageError('database', 'Unbekannte Datenbankstruktur. Deine Daten bleiben unverändert.');
    }
    await connection.execAsync('BEGIN IMMEDIATE TRANSACTION;');
    try {
      await connection.execAsync(`CREATE TABLE entries (
        id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        values_json TEXT NOT NULL,
        note TEXT
      );
      CREATE INDEX entries_kind_timestamp ON entries(kind, timestamp);
      PRAGMA user_version = 1;`);
      await connection.execAsync('COMMIT;');
    } catch (error) {
      await connection.execAsync('ROLLBACK;').catch(() => undefined);
      throw error;
    }
  }
  // Check known schema even when the version already matches.
  await connection.getAllAsync('SELECT id, kind, timestamp, values_json, note FROM entries LIMIT 0');
}

async function retrieveOrCreateKey(expected: number): Promise<string> {
  if (!(await SecureStore.isAvailableAsync()) || !SecureStore.canUseBiometricAuthentication()) {
    throw new StorageError('biometrics', 'Richte zuerst eine sichere biometrische Entsperrung (Fingerabdruck oder Gesichtserkennung) in den Geräteeinstellungen ein.');
  }
  ensureCurrent(expected);
  let key: string | null;
  try {
    key = await SecureStore.getItemAsync(KEY_NAME, KEY_OPTIONS);
  } catch {
    throw new StorageError('authentication', 'Entsperrung nicht abgeschlossen. Deine bisherigen Daten wurden nicht verändert.');
  }
  ensureCurrent(expected);
  const files = dbFiles();
  const databasePresent = files[0]!.exists;
  const sidecarPresent = files.slice(1).some((file) => file.exists);
  if (!databasePresent && sidecarPresent) {
    throw new StorageError('database', 'Unvollständige lokale Datenbank gefunden. Deine Dateien bleiben unverändert.');
  }
  if (databasePresent && key === null) {
    // SecureStore also returns null after biometric enrollment changes.
    // Never generate a replacement key for a database that already exists.
    throw new StorageError('key_missing', 'Der geschützte Schlüssel fehlt oder ist nicht mehr verfügbar. Deine Datenbank bleibt erhalten.');
  }
  if (!databasePresent) {
    // A reinstall on iOS may leave an orphaned device-specific Keychain item.
    // No DB or journal exists; rotate to a fresh per-database random key.
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    ensureCurrent(expected);
    const newKey = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    randomBytes.fill(0);
    try {
      await SecureStore.setItemAsync(KEY_NAME, newKey, KEY_OPTIONS);
      // On initial iOS creation the write itself may not prompt. Reading the
      // protected value makes successful authentication mandatory before use.
      key = await SecureStore.getItemAsync(KEY_NAME, KEY_OPTIONS);
      if (key !== newKey) throw new Error('Key verification failed');
    } catch {
      throw new StorageError('authentication', 'Der geschützte Schlüssel konnte nicht eingerichtet werden. Bitte versuche es erneut.');
    }
    ensureCurrent(expected);
  }
  if (!key || !KEY_PATTERN.test(key)) {
    throw new StorageError('key_missing', 'Der geschützte Schlüssel kann nicht gelesen werden. Vorhandene Daten bleiben unverändert.');
  }
  return key;
}

function makeStore(expected: number): DataStore {
  return {
    readEntries: () => readAt(expected),
    insertEntry: (entry) => insertAt(expected, entry),
    insertEntries: (entries) => insertEntriesAt(expected, entries),
    updateEntry: (entry) => updateAt(expected, entry),
    deleteEntry: (id) => deleteAt(expected, id),
    deleteAll: () => eraseAt(expected),
  };
}

export function unlock(): Promise<DataStore> {
  const expected = epoch;
  return serialized(async () => {
    ensureCurrent(expected);
    if (accessible && db) return makeStore(expected);
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
      throw new StorageError('unsupported', 'Die verschlüsselte Speicherung ist nur in der nativen Android- und iOS-App verfügbar.');
    }
    try {
      await closeConnection();
      let key: string | null = await retrieveOrCreateKey(expected);
      ensureCurrent(expected);
      db = await SQLite.openDatabaseAsync(DB_NAME, { useNewConnection: true });
      // In plain SQLite unknown PRAGMAs are silently ignored. Verify SQLCipher
      // before applying a key, reading any health data, or changing the schema.
      const cipher = await db.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
      if (!cipher || typeof cipher.cipher_version !== 'string' || !cipher.cipher_version.trim()) {
        throw new StorageError('encryption', 'Dieser Build unterstützt keine Datenbankverschlüsselung. Es werden keine Gesundheitsdaten gespeichert.');
      }
      ensureCurrent(expected);
      // Strict 64-character hexadecimal passphrase from OS CSPRNG. It cannot
      // contain quotes or SQL. Do not log queries, keys, or native errors.
      await db.execAsync(`PRAGMA key = '${key}';`);
      key = null;
      await db.execAsync('PRAGMA cipher_memory_security = ON;');
      await migrate(db);
      ensureCurrent(expected);
      if (AppState.currentState !== 'active') throw locked();
      accessible = true;
      return makeStore(expected);
    } catch (error) {
      accessible = false;
      // Retain DB reference if closing fails, so a later retry cannot open a
      // second connection before the first has been closed.
      await closeConnection().catch(() => undefined);
      if (error instanceof StorageError) throw error;
      throw new StorageError('database', 'Die verschlüsselte Datenbank konnte nicht geöffnet werden. Vorhandene Daten wurden nicht gelöscht.');
    }
  });
}

export function lock(): Promise<void> {
  // Immediately invalidate all live stores and pending reads; native closure
  // runs after the in-flight statement finishes. No new query can start.
  accessible = false;
  epoch += 1;
  return serialized(async () => {
    try { await closeConnection(); }
    catch { throw new StorageError('database', 'Die Datenbank konnte nicht vollständig geschlossen werden. Bitte schließe die App.'); }
  });
}

function useConnection<T>(expected: number, task: (connection: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  return serialized(async () => {
    const connection = requireConnection(expected);
    try {
      const result = await task(connection);
      requireConnection(expected); // Discard results from queries in flight when locked.
      return result;
    } catch (error) {
      if (error instanceof StorageError) throw error;
      throw new StorageError('database', 'Die Datenbankoperation konnte nicht abgeschlossen werden.');
    }
  });
}

type EntryRow = { id: string; kind: string; timestamp: string; values_json: string; note: string | null };

function readAt(expected: number): Promise<Entry[]> {
  return useConnection(expected, async (connection) => {
    const rows = await connection.getAllAsync<EntryRow>(
      'SELECT id, kind, timestamp, values_json, note FROM entries ORDER BY timestamp DESC, id');
    return rows.map((row) => {
      const entry: unknown = { id: row.id, kind: row.kind, timestamp: row.timestamp,
        values: JSON.parse(row.values_json), ...(row.note === null ? {} : { note: row.note }) };
      validateEntry(entry);
      return entry;
    }).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp) || a.id.localeCompare(b.id));
  });
}

function insertAt(expected: number, entry: Entry): Promise<void> {
  return useConnection(expected, async (connection) => {
    validateEntry(entry);
    await connection.runAsync('INSERT INTO entries (id,kind,timestamp,values_json,note) VALUES (?,?,?,?,?)',
      entry.id, entry.kind, entry.timestamp, JSON.stringify(entry.values), entry.note ?? null);
  });
}

/** Atomically import validated entries. A lock request before COMMIT causes
 * rollback. An already authorized native COMMIT cannot be cancelled by JS;
 * if it succeeds, the entire batch is committed and resolves successfully.
 * No decrypted data is returned by this operation. */
function insertEntriesAt(expected: number, entries: readonly Entry[]): Promise<void> {
  return serialized(async () => {
    const connection = requireConnection(expected);
    if (!Array.isArray(entries) || entries.length > 10000) throw invalid();
    const ids = new Set<string>();
    // Snapshot and validate every row before BEGIN; caller mutation cannot
    // alter inputs during an asynchronous transaction.
    const rows = entries.map((entry) => {
      validateEntry(entry);
      if (ids.has(entry.id)) throw invalid();
      ids.add(entry.id);
      return [entry.id, entry.kind, entry.timestamp, JSON.stringify(entry.values), entry.note ?? null] as const;
    });
    if (rows.length === 0) return;
    let begun = false;
    try {
      await connection.execAsync('BEGIN IMMEDIATE TRANSACTION;');
      begun = true;
      for (const row of rows) {
        requireConnection(expected);
        await connection.runAsync('INSERT INTO entries (id,kind,timestamp,values_json,note) VALUES (?,?,?,?,?)', ...row);
      }
      requireConnection(expected);
      await connection.execAsync('COMMIT;');
      begun = false;
    } catch (error) {
      if (begun) {
        try { await connection.execAsync('ROLLBACK;'); }
        catch {
          accessible = false;
          epoch += 1;
          await closeConnection().catch(() => undefined);
          throw new StorageError('database', 'Der Import konnte nicht sicher abgeschlossen werden. Bitte entsperre die App erneut.');
        }
      }
      if (error instanceof StorageError) throw error;
      throw new StorageError('database', 'Der Import konnte nicht abgeschlossen werden. Es wurden keine Teile des Imports gespeichert.');
    }
  });
}

function updateAt(expected: number, entry: Entry): Promise<void> {
  return useConnection(expected, async (connection) => {
    validateEntry(entry);
    const result = await connection.runAsync('UPDATE entries SET kind=?,timestamp=?,values_json=?,note=? WHERE id=?',
      entry.kind, entry.timestamp, JSON.stringify(entry.values), entry.note ?? null, entry.id);
    if (result.changes !== 1) throw invalid();
  });
}

function deleteAt(expected: number, id: string): Promise<void> {
  return useConnection(expected, async (connection) => {
    validateId(id);
    await connection.runAsync('DELETE FROM entries WHERE id=?', id);
  });
}

function eraseAt(expected: number): Promise<void> {
  // Require unlocked state and an explicit caller confirmation. No "forgot
  // key" fallback may trigger deletion. Immediately invalidate the session.
  try { requireConnection(expected); }
  catch (error) { return Promise.reject(error); }
  accessible = false;
  epoch += 1;
  return serialized(async () => {
    try {
      await closeConnection();
      // Crypto-erasure first: remove the only persisted encryption key even if
      // physical removal then fails. SecureStore/FS errors are never hidden.
      await SecureStore.deleteItemAsync(KEY_NAME, KEY_OPTIONS);
      const files = dbFiles();
      if (files[0]!.exists) await SQLite.deleteDatabaseAsync(DB_NAME);
      for (const file of files) if (file.exists) file.delete();
      if (dbFiles().some((file) => file.exists)) throw new Error('Database file still present');
    } catch {
      throw new StorageError('delete_failed', 'Nicht alle lokalen Dateien konnten sicher gelöscht werden. Die App bleibt gesperrt.');
    }
  });
}

// Convenience exports for the current unlocked session; use the returned
// DataStore in React where stale handles must remain invalid after re-unlock.
export const readEntries = (): Promise<Entry[]> => readAt(epoch);
export const insertEntry = (entry: Entry): Promise<void> => insertAt(epoch, entry);
export const insertEntries = (entries: readonly Entry[]): Promise<void> => insertEntriesAt(epoch, entries);
export const updateEntry = (entry: Entry): Promise<void> => updateAt(epoch, entry);
export const deleteEntry = (id: string): Promise<void> => deleteAt(epoch, id);
export const deleteAll = (): Promise<void> => eraseAt(epoch);

// Additional defense in depth: the UI still must lock its own view/clear
// decrypted React state and implement an inactivity timer. Do not invalidate
// the initial biometric prompt, which may transiently make iOS inactive.
AppState.addEventListener('change', state => {
  if (accessible && state !== 'active') void lock().catch(() => undefined);
});
