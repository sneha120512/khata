import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

export async function addCustomer(db: SQLiteDatabase, name: string) {
  if (!name.trim()) throw new Error('Name is required');
  const id = Crypto.randomUUID();
  await db.runAsync(
    'INSERT INTO customers (id, name, created_at) VALUES (?, ?, ?)',
    id, name.trim(), new Date().toISOString()
  );
  return id;
}

export async function addEntry(db: SQLiteDatabase, customerId: string, paise: number) {
  if (!Number.isSafeInteger(paise) || paise === 0) throw new Error('Invalid amount');
  await db.runAsync(
    'INSERT INTO entries (id, customer_id, amount_paise, created_at) VALUES (?, ?, ?, ?)',
    Crypto.randomUUID(), customerId, paise, new Date().toISOString()
  );
}

export function listCustomers(db: SQLiteDatabase) {
  return db.getAllAsync<{ id: string; name: string; balance: number }>(
    `SELECT c.id, c.name, COALESCE(SUM(e.amount_paise), 0) AS balance
     FROM customers c LEFT JOIN entries e ON e.customer_id = c.id
     GROUP BY c.id ORDER BY balance DESC`
  );
}

export function listEntries(db: SQLiteDatabase, customerId: string) {
  return db.getAllAsync<{ id: string; amount_paise: number; created_at: string; reverses_id: string | null }>(
    'SELECT id, amount_paise, created_at, reverses_id FROM entries WHERE customer_id = ? ORDER BY created_at DESC',
    customerId
  );
}

export async function reverseEntry(db: SQLiteDatabase, entryId: string) {
  await db.runAsync(
    `INSERT INTO entries (id, customer_id, amount_paise, reverses_id, created_at)
     SELECT ?, customer_id, -amount_paise, id, ? FROM entries WHERE id = ?`,
    Crypto.randomUUID(), new Date().toISOString(), entryId
  );
}